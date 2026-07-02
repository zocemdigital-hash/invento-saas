import {
  GoodsIssueStatus,
  Prisma,
  TransactionType,
} from "@prisma/client";

import { prisma } from "@/lib/prisma";
import {
  calculateIssueGrandTotal,
  calculateIssueLineTotal,
  parseGoodsIssueSortField,
  serializeGoodsIssue,
  type DepartmentConsumption,
  type GoodsIssueFormItem,
  type GoodsIssueStats,
  type GoodsIssueWithRelations,
  type SerializedGoodsIssue,
} from "@/types/goods-issues";
import { parsePage, parseSortOrder } from "@/types/products";

export interface GetGoodsIssuesParams {
  organizationId: string;
  page?: number;
  pageSize?: number;
  search?: string;
  status?: GoodsIssueStatus;
  department?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: ReturnType<typeof parseGoodsIssueSortField>;
  order?: ReturnType<typeof parseSortOrder>;
}

export interface PaginatedGoodsIssues {
  issues: SerializedGoodsIssue[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CreateGoodsIssueInput {
  organizationId: string;
  userId: string;
  department: import("@prisma/client").GoodsIssueDepartment;
  employeeName: string;
  issueDate: string;
  notes?: string;
  status: "DRAFT" | "COMPLETED";
  items: GoodsIssueFormItem[];
}

const DEFAULT_PAGE_SIZE = 10;

const issueInclude = {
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
          minimumStock: true,
        },
      },
    },
    orderBy: { createdAt: "asc" as const },
  },
  _count: { select: { items: true } },
};

function parseDate(value?: string): Date | null {
  if (!value?.trim()) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function toNumber(value: Prisma.Decimal | number): number {
  return Number(value);
}

async function generateIssueNumber(organizationId: string): Promise<string> {
  const today = new Date();
  const prefix = `GI-${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, "0")}${String(today.getDate()).padStart(2, "0")}`;

  const count = await prisma.goodsIssue.count({
    where: {
      organizationId,
      issueNumber: { startsWith: prefix },
    },
  });

  return `${prefix}-${String(count + 1).padStart(4, "0")}`;
}

export async function getOrganizationAllowNegativeStock(
  organizationId: string,
): Promise<boolean> {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { allowNegativeStock: true },
  });
  return org?.allowNegativeStock ?? false;
}

export async function updateOrganizationAllowNegativeStock(
  organizationId: string,
  allowNegativeStock: boolean,
): Promise<void> {
  await prisma.organization.update({
    where: { id: organizationId },
    data: { allowNegativeStock },
  });
}

export async function getGoodsIssueStats(
  organizationId: string,
): Promise<GoodsIssueStats> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const [todaysIssues, pendingIssues, todayItems, todayValue] =
    await Promise.all([
      prisma.goodsIssue.count({
        where: {
          organizationId,
          status: GoodsIssueStatus.COMPLETED,
          createdAt: { gte: startOfDay, lte: endOfDay },
        },
      }),
      prisma.goodsIssue.count({
        where: {
          organizationId,
          status: { in: [GoodsIssueStatus.DRAFT, GoodsIssueStatus.PENDING] },
        },
      }),
      prisma.goodsIssueItem.aggregate({
        where: {
          goodsIssue: {
            organizationId,
            status: GoodsIssueStatus.COMPLETED,
            createdAt: { gte: startOfDay, lte: endOfDay },
          },
        },
        _sum: { quantity: true },
      }),
      prisma.goodsIssue.aggregate({
        where: {
          organizationId,
          status: GoodsIssueStatus.COMPLETED,
          createdAt: { gte: startOfDay, lte: endOfDay },
        },
        _sum: { grandTotal: true },
      }),
    ]);

  return {
    todaysIssues,
    totalValueToday: Number(todayValue._sum.grandTotal ?? 0),
    pendingIssues,
    productsIssuedToday: Number(todayItems._sum.quantity ?? 0),
  };
}

export async function getDepartmentConsumptionStats(
  organizationId: string,
  days = 30,
): Promise<DepartmentConsumption[]> {
  const from = new Date();
  from.setDate(from.getDate() - days);
  from.setHours(0, 0, 0, 0);

  const issues = await prisma.goodsIssue.findMany({
    where: {
      organizationId,
      status: GoodsIssueStatus.COMPLETED,
      issueDate: { gte: from },
    },
    select: {
      department: true,
      grandTotal: true,
      _count: { select: { items: true } },
    },
  });

  const map = new Map<
    string,
    { totalValue: number; itemCount: number }
  >();

  for (const issue of issues) {
    const existing = map.get(issue.department) ?? {
      totalValue: 0,
      itemCount: 0,
    };
    existing.totalValue += toNumber(issue.grandTotal);
    existing.itemCount += issue._count.items;
    map.set(issue.department, existing);
  }

  return Array.from(map.entries()).map(([department, data]) => ({
    department: department as DepartmentConsumption["department"],
    totalValue: Math.round(data.totalValue * 100) / 100,
    itemCount: data.itemCount,
  }));
}

export async function getGoodsIssues(
  params: GetGoodsIssuesParams,
): Promise<PaginatedGoodsIssues> {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE;
  const sort = params.sort ?? "createdAt";
  const order = params.order ?? "desc";
  const search = params.search?.trim();

  const where: Prisma.GoodsIssueWhereInput = {
    organizationId: params.organizationId,
    ...(params.status ? { status: params.status } : {}),
    ...(params.department
      ? {
          department:
            params.department as import("@prisma/client").GoodsIssueDepartment,
        }
      : {}),
    ...(params.dateFrom || params.dateTo
      ? {
          issueDate: {
            ...(params.dateFrom ? { gte: parseDate(params.dateFrom)! } : {}),
            ...(params.dateTo ? { lte: parseDate(params.dateTo)! } : {}),
          },
        }
      : {}),
    ...(search
      ? {
          OR: [
            { issueNumber: { contains: search, mode: "insensitive" } },
            { employeeName: { contains: search, mode: "insensitive" } },
            { notes: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, issues] = await Promise.all([
    prisma.goodsIssue.count({ where }),
    prisma.goodsIssue.findMany({
      where,
      include: issueInclude,
      orderBy: { [sort]: order },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    issues: issues.map((i) =>
      serializeGoodsIssue(i as GoodsIssueWithRelations),
    ),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getGoodsIssueById(
  organizationId: string,
  issueId: string,
): Promise<SerializedGoodsIssue | null> {
  const issue = await prisma.goodsIssue.findFirst({
    where: { id: issueId, organizationId },
    include: issueInclude,
  });

  return issue
    ? serializeGoodsIssue(issue as GoodsIssueWithRelations, true)
    : null;
}

export async function getGoodsIssueFormOptions(organizationId: string) {
  const [products, allowNegativeStock] = await Promise.all([
    prisma.product.findMany({
      where: { organizationId },
      select: {
        id: true,
        name: true,
        sku: true,
        barcode: true,
        unit: true,
        purchasePrice: true,
        currentStock: true,
        minimumStock: true,
      },
      orderBy: { name: "asc" },
    }),
    getOrganizationAllowNegativeStock(organizationId),
  ]);

  return {
    products: products.map((p) => ({
      ...p,
      purchasePrice: Number(p.purchasePrice),
      currentStock: Number(p.currentStock),
      minimumStock: Number(p.minimumStock),
    })),
    allowNegativeStock,
  };
}

export async function validateIssueStock(
  organizationId: string,
  items: GoodsIssueFormItem[],
): Promise<{ valid: boolean; errors: Record<number, string> }> {
  const allowNegative = await getOrganizationAllowNegativeStock(organizationId);
  const errors: Record<number, string> = {};

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const product = await prisma.product.findFirst({
      where: { id: item.productId, organizationId },
      select: { currentStock: true },
    });
    if (!product) {
      errors[i] = "invalidProduct";
      continue;
    }
    const stock = toNumber(product.currentStock);
    if (!allowNegative && item.quantity > stock) {
      errors[i] = "quantityExceedsStock";
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export async function createGoodsIssue(
  input: CreateGoodsIssueInput,
): Promise<{ id: string; issueNumber: string }> {
  if (input.items.length === 0) throw new Error("No items");

  const allowNegative = await getOrganizationAllowNegativeStock(
    input.organizationId,
  );

  const productStocks = new Map<string, number>();
  for (const item of input.items) {
    const product = await prisma.product.findFirst({
      where: { id: item.productId, organizationId: input.organizationId },
    });
    if (!product) throw new Error(`Invalid product: ${item.productId}`);
    const stock = toNumber(product.currentStock);
    productStocks.set(item.productId, stock);
    if (!allowNegative && item.quantity > stock) {
      throw new Error(`Insufficient stock for ${product.name}`);
    }
  }

  const grandTotal = calculateIssueGrandTotal(input.items);
  const issueNumber = await generateIssueNumber(input.organizationId);
  const status =
    input.status === "COMPLETED"
      ? GoodsIssueStatus.COMPLETED
      : GoodsIssueStatus.DRAFT;
  const issueDate = parseDate(input.issueDate) ?? new Date();

  return prisma.$transaction(async (tx) => {
    const issue = await tx.goodsIssue.create({
      data: {
        organizationId: input.organizationId,
        issueNumber,
        department: input.department,
        employeeName: input.employeeName.trim(),
        issueDate,
        notes: input.notes ?? null,
        status,
        grandTotal,
        createdBy: input.userId,
        items: {
          create: input.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unit: item.unit,
            costPrice: item.costPrice,
            lineTotal: calculateIssueLineTotal(item.quantity, item.costPrice),
            stockBefore: productStocks.get(item.productId) ?? 0,
          })),
        },
      },
    });

    if (status === GoodsIssueStatus.COMPLETED) {
      for (const item of input.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          select: { locationId: true },
        });
        const updated = await tx.product.update({
          where: { id: item.productId },
          data: { currentStock: { decrement: item.quantity } },
          select: { currentStock: true },
        });

        await tx.inventoryTransaction.create({
          data: {
            productId: item.productId,
            userId: input.userId,
            locationId: product?.locationId ?? null,
            goodsIssueId: issue.id,
            quantity: item.quantity,
            quantityOut: item.quantity,
            balanceAfter: updated.currentStock,
            referenceNumber: issueNumber,
            type: TransactionType.OUT,
            note: `Goods issue ${issueNumber}`,
          },
        });
      }
    }

    return { id: issue.id, issueNumber: issue.issueNumber };
  });
}

export async function completeGoodsIssue(
  organizationId: string,
  userId: string,
  issueId: string,
): Promise<void> {
  const allowNegative = await getOrganizationAllowNegativeStock(organizationId);

  const issue = await prisma.goodsIssue.findFirst({
    where: { id: issueId, organizationId },
    include: { items: true },
  });

  if (!issue) throw new Error("Issue not found");
  if (issue.status === GoodsIssueStatus.COMPLETED) return;
  if (issue.status === GoodsIssueStatus.CANCELLED) {
    throw new Error("Cannot complete cancelled issue");
  }

  for (const item of issue.items) {
    const product = await prisma.product.findUnique({
      where: { id: item.productId },
      select: { currentStock: true, name: true },
    });
    if (
      !allowNegative &&
      product &&
      toNumber(product.currentStock) < toNumber(item.quantity)
    ) {
      throw new Error(`Insufficient stock for ${product.name}`);
    }
  }

  await prisma.$transaction(async (tx) => {
    for (const item of issue.items) {
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        select: { locationId: true },
      });
      const updated = await tx.product.update({
        where: { id: item.productId },
        data: { currentStock: { decrement: item.quantity } },
        select: { currentStock: true },
      });

      await tx.inventoryTransaction.create({
        data: {
          productId: item.productId,
          userId,
          locationId: product?.locationId ?? null,
          goodsIssueId: issue.id,
          quantity: item.quantity,
          quantityOut: item.quantity,
          balanceAfter: updated.currentStock,
          referenceNumber: issue.issueNumber,
          type: TransactionType.OUT,
          note: `Goods issue ${issue.issueNumber}`,
        },
      });
    }

    await tx.goodsIssue.update({
      where: { id: issueId },
      data: { status: GoodsIssueStatus.COMPLETED },
    });
  });
}

export async function deleteGoodsIssue(
  organizationId: string,
  issueId: string,
): Promise<void> {
  const issue = await prisma.goodsIssue.findFirst({
    where: { id: issueId, organizationId },
    select: { id: true, status: true },
  });

  if (!issue) throw new Error("Issue not found");
  if (issue.status === GoodsIssueStatus.COMPLETED) {
    throw new Error("Cannot delete completed issue");
  }

  await prisma.goodsIssue.delete({ where: { id: issueId } });
}

export async function exportAllIssues(organizationId: string) {
  const issues = await prisma.goodsIssue.findMany({
    where: { organizationId },
    include: issueInclude,
    orderBy: { createdAt: "desc" },
  });

  return issues.map((i) => serializeGoodsIssue(i as GoodsIssueWithRelations));
}

export function parseGoodsIssueSearchParams(searchParams: {
  page?: string;
  q?: string;
  status?: string;
  department?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: string;
  order?: string;
}) {
  return {
    page: parsePage(searchParams.page),
    search: searchParams.q?.trim() ?? "",
    status: searchParams.status as GoodsIssueStatus | undefined,
    department: searchParams.department?.trim() || undefined,
    dateFrom: searchParams.dateFrom?.trim() || undefined,
    dateTo: searchParams.dateTo?.trim() || undefined,
    sort: parseGoodsIssueSortField(searchParams.sort),
    order: parseSortOrder(searchParams.order),
  };
}
