import {
  Prisma,
  StockTransferStatus,
  TransactionType,
} from "@prisma/client";

import {
  createLedgerTransaction,
  generateDocumentNumber,
} from "@/lib/inventory/create-transaction";
import { prisma } from "@/lib/prisma";
import { parsePage, parseSortOrder } from "@/types/products";
import {
  parseStockTransferSortField,
  serializeStockTransfer,
  type SerializedStockTransfer,
  type StockTransferFormItem,
  type StockTransferStats,
  type StockTransferWithRelations,
} from "@/types/stock-transfers";

const DEFAULT_PAGE_SIZE = 10;

const transferInclude = {
  items: {
    include: {
      product: {
        select: {
          id: true,
          name: true,
          sku: true,
          barcode: true,
          unit: true,
          currentStock: true,
          purchasePrice: true,
          locationId: true,
        },
      },
    },
    orderBy: { createdAt: "asc" as const },
  },
  sourceLocation: { select: { id: true, name: true } },
  destinationLocation: { select: { id: true, name: true } },
  _count: { select: { items: true } },
};

function toNumber(value: Prisma.Decimal | number): number {
  return Number(value);
}

export async function getStockTransferStats(
  organizationId: string,
): Promise<StockTransferStats> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const [pendingTransfers, sentToday, receivedToday] = await Promise.all([
    prisma.stockTransfer.count({
      where: {
        organizationId,
        status: { in: [StockTransferStatus.DRAFT, StockTransferStatus.SENT] },
      },
    }),
    prisma.stockTransfer.count({
      where: {
        organizationId,
        status: StockTransferStatus.SENT,
        sentAt: { gte: startOfDay, lte: endOfDay },
      },
    }),
    prisma.stockTransfer.count({
      where: {
        organizationId,
        status: StockTransferStatus.RECEIVED,
        receivedAt: { gte: startOfDay, lte: endOfDay },
      },
    }),
  ]);

  return { pendingTransfers, sentToday, receivedToday };
}

export async function getStockTransfers(params: {
  organizationId: string;
  page?: number;
  pageSize?: number;
  search?: string;
  status?: StockTransferStatus;
  sort?: ReturnType<typeof parseStockTransferSortField>;
  order?: ReturnType<typeof parseSortOrder>;
}) {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE;
  const sort = params.sort ?? "createdAt";
  const order = params.order ?? "desc";
  const search = params.search?.trim();

  const where: Prisma.StockTransferWhereInput = {
    organizationId: params.organizationId,
    ...(params.status ? { status: params.status } : {}),
    ...(search
      ? {
          OR: [
            { transferNumber: { contains: search, mode: "insensitive" } },
            { notes: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, transfers] = await Promise.all([
    prisma.stockTransfer.count({ where }),
    prisma.stockTransfer.findMany({
      where,
      include: transferInclude,
      orderBy: { [sort]: order },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    transfers: transfers.map((t) =>
      serializeStockTransfer(t as StockTransferWithRelations),
    ),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getStockTransferById(
  organizationId: string,
  transferId: string,
): Promise<SerializedStockTransfer | null> {
  const transfer = await prisma.stockTransfer.findFirst({
    where: { id: transferId, organizationId },
    include: transferInclude,
  });
  return transfer
    ? serializeStockTransfer(transfer as StockTransferWithRelations, true)
    : null;
}

export async function getStockTransferFormOptions(organizationId: string) {
  const [locations, products] = await Promise.all([
    prisma.storageLocation.findMany({
      where: { organizationId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.product.findMany({
      where: { organizationId },
      select: {
        id: true,
        name: true,
        sku: true,
        barcode: true,
        unit: true,
        currentStock: true,
        purchasePrice: true,
        locationId: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  return {
    locations,
    products: products.map((p) => ({
      ...p,
      currentStock: Number(p.currentStock),
      purchasePrice: Number(p.purchasePrice),
    })),
  };
}

export interface CreateStockTransferInput {
  organizationId: string;
  userId: string;
  sourceLocationId: string;
  destinationLocationId: string;
  notes?: string;
  status: "DRAFT" | "SENT" | "RECEIVED";
  items: StockTransferFormItem[];
}

export async function createStockTransfer(input: CreateStockTransferInput) {
  if (input.items.length === 0) throw new Error("No items");
  if (input.sourceLocationId === input.destinationLocationId) {
    throw new Error("Source and destination must differ");
  }

  for (const item of input.items) {
    const product = await prisma.product.findFirst({
      where: { id: item.productId, organizationId: input.organizationId },
    });
    if (!product) throw new Error(`Invalid product: ${item.productId}`);
    if (product.locationId !== input.sourceLocationId) {
      throw new Error(`${product.name} is not at source warehouse`);
    }
    if (toNumber(product.currentStock) < item.quantity) {
      throw new Error(`Insufficient stock for ${product.name}`);
    }
  }

  const status =
    input.status === "RECEIVED"
      ? StockTransferStatus.RECEIVED
      : input.status === "SENT"
        ? StockTransferStatus.SENT
        : StockTransferStatus.DRAFT;

  return prisma.$transaction(async (tx) => {
    const transferNumber = await generateDocumentNumber(
      tx,
      "stockTransfer",
      input.organizationId,
      "TR",
    );

    const transfer = await tx.stockTransfer.create({
      data: {
        organizationId: input.organizationId,
        transferNumber,
        sourceLocationId: input.sourceLocationId,
        destinationLocationId: input.destinationLocationId,
        status,
        notes: input.notes ?? null,
        sentAt: status !== StockTransferStatus.DRAFT ? new Date() : null,
        receivedAt: status === StockTransferStatus.RECEIVED ? new Date() : null,
        createdBy: input.userId,
        items: {
          create: input.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unit: item.unit,
            costPrice: item.costPrice,
          })),
        },
      },
      include: { items: true },
    });

    if (status === StockTransferStatus.RECEIVED) {
      await applyTransferReceipt(tx, transfer, input.userId);
    }

    return { id: transfer.id, transferNumber: transfer.transferNumber };
  });
}

async function applyTransferReceipt(
  tx: Prisma.TransactionClient,
  transfer: {
    id: string;
    transferNumber: string;
    sourceLocationId: string;
    destinationLocationId: string;
    items: Array<{ productId: string; quantity: Prisma.Decimal }>;
  },
  userId: string,
) {
  for (const item of transfer.items) {
    const qty = toNumber(item.quantity);

    await createLedgerTransaction(tx, {
      productId: item.productId,
      userId,
      type: TransactionType.OUT,
      quantity: qty,
      locationId: transfer.sourceLocationId,
      affectsStock: false,
      stockDelta: 0,
      stockTransferId: transfer.id,
      referenceNumber: transfer.transferNumber,
      note: `Transfer ${transfer.transferNumber} — sent from source`,
    });

    await tx.product.update({
      where: { id: item.productId },
      data: { locationId: transfer.destinationLocationId },
    });

    await createLedgerTransaction(tx, {
      productId: item.productId,
      userId,
      type: TransactionType.IN,
      quantity: qty,
      locationId: transfer.destinationLocationId,
      affectsStock: false,
      stockDelta: 0,
      stockTransferId: transfer.id,
      referenceNumber: transfer.transferNumber,
      note: `Transfer ${transfer.transferNumber} — received at destination`,
    });
  }
}

export async function sendStockTransfer(
  organizationId: string,
  transferId: string,
) {
  const transfer = await prisma.stockTransfer.findFirst({
    where: { id: transferId, organizationId },
  });
  if (!transfer) throw new Error("Transfer not found");
  if (transfer.status !== StockTransferStatus.DRAFT) return;

  await prisma.stockTransfer.update({
    where: { id: transferId },
    data: { status: StockTransferStatus.SENT, sentAt: new Date() },
  });
}

export async function receiveStockTransfer(
  organizationId: string,
  userId: string,
  transferId: string,
) {
  const transfer = await prisma.stockTransfer.findFirst({
    where: { id: transferId, organizationId },
    include: { items: true },
  });
  if (!transfer) throw new Error("Transfer not found");
  if (transfer.status === StockTransferStatus.RECEIVED) return;
  if (transfer.status === StockTransferStatus.CANCELLED) {
    throw new Error("Cannot receive cancelled transfer");
  }

  await prisma.$transaction(async (tx) => {
    await applyTransferReceipt(tx, transfer, userId);
    await tx.stockTransfer.update({
      where: { id: transferId },
      data: { status: StockTransferStatus.RECEIVED, receivedAt: new Date() },
    });
  });
}

export async function cancelStockTransfer(
  organizationId: string,
  transferId: string,
) {
  const transfer = await prisma.stockTransfer.findFirst({
    where: { id: transferId, organizationId },
    select: { status: true },
  });
  if (!transfer) throw new Error("Transfer not found");
  if (transfer.status === StockTransferStatus.RECEIVED) {
    throw new Error("Cannot cancel received transfer");
  }
  await prisma.stockTransfer.update({
    where: { id: transferId },
    data: { status: StockTransferStatus.CANCELLED },
  });
}

export async function deleteStockTransfer(
  organizationId: string,
  transferId: string,
) {
  const transfer = await prisma.stockTransfer.findFirst({
    where: { id: transferId, organizationId },
    select: { status: true },
  });
  if (!transfer) throw new Error("Transfer not found");
  if (transfer.status !== StockTransferStatus.DRAFT) {
    throw new Error("Only draft transfers can be deleted");
  }
  await prisma.stockTransfer.delete({ where: { id: transferId } });
}

export function parseStockTransferSearchParams(searchParams: {
  page?: string;
  q?: string;
  status?: string;
  sort?: string;
  order?: string;
}) {
  return {
    page: parsePage(searchParams.page),
    search: searchParams.q?.trim() ?? "",
    status: searchParams.status as StockTransferStatus | undefined,
    sort: parseStockTransferSortField(searchParams.sort),
    order: parseSortOrder(searchParams.order),
  };
}

export async function exportAllStockTransfers(organizationId: string) {
  const transfers = await prisma.stockTransfer.findMany({
    where: { organizationId },
    include: transferInclude,
    orderBy: { createdAt: "desc" },
  });
  return transfers.map((t) =>
    serializeStockTransfer(t as StockTransferWithRelations, true),
  );
}
