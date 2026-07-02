import { GoodsReceiptStatus, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import {
  DEFAULT_SUPPLIER_PAGE_SIZE,
  parsePage,
  parseSortOrder,
  parseSupplierSortField,
  serializeSupplier,
  type SerializedSupplier,
  type SupplierListItem,
  type SupplierProfileStats,
  type SupplierSortField,
  type SortOrder,
  type SupplierWithStats,
} from "@/types/suppliers";

export const activeSupplierFilter: Prisma.SupplierWhereInput = {
  deletedAt: null,
};

export interface GetSuppliersParams {
  organizationId: string;
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean;
  country?: string;
  currency?: string;
  sort?: SupplierSortField;
  order?: SortOrder;
  includeInactive?: boolean;
}

export interface PaginatedSuppliers {
  suppliers: SupplierListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

function buildWhere(params: GetSuppliersParams): Prisma.SupplierWhereInput {
  const search = params.search?.trim();

  return {
    organizationId: params.organizationId,
    deletedAt: null,
    ...(params.isActive !== undefined ? { isActive: params.isActive } : {}),
    ...(params.country ? { country: { equals: params.country, mode: "insensitive" } } : {}),
    ...(params.currency ? { currency: params.currency.toUpperCase() } : {}),
    ...(search
      ? {
          OR: [
            { companyName: { contains: search, mode: "insensitive" } },
            { contactName: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { vatNumber: { contains: search, mode: "insensitive" } },
            { city: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };
}

export async function getSuppliers(
  params: GetSuppliersParams,
): Promise<PaginatedSuppliers> {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? DEFAULT_SUPPLIER_PAGE_SIZE;
  const sort = params.sort ?? "companyName";
  const order = params.order ?? "asc";
  const where = buildWhere(params);

  const [total, suppliers] = await Promise.all([
    prisma.supplier.count({ where }),
    prisma.supplier.findMany({
      where,
      include: { _count: { select: { products: true } } },
      orderBy: { [sort]: order },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    suppliers: suppliers.map((s) => ({
      ...serializeSupplier(s),
      productCount: s._count.products,
    })),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getSupplierById(
  organizationId: string,
  supplierId: string,
): Promise<SerializedSupplier | null> {
  const supplier = await prisma.supplier.findFirst({
    where: { id: supplierId, organizationId, deletedAt: null },
    include: { _count: { select: { products: true } } },
  });

  return supplier ? serializeSupplier(supplier) : null;
}

export async function getSupplierProfile(
  organizationId: string,
  supplierId: string,
): Promise<(SupplierWithStats & { receipts: Array<{
  id: string;
  receiptNumber: string;
  grandTotal: number;
  deliveryDate: string | null;
  status: string;
  createdAt: string;
}> }) | null> {
  const supplier = await prisma.supplier.findFirst({
    where: { id: supplierId, organizationId, deletedAt: null },
    include: { _count: { select: { products: true } } },
  });

  if (!supplier) return null;

  const [purchaseAgg, itemValueAgg, lastReceipt, receipts] = await Promise.all([
    prisma.goodsReceipt.aggregate({
      where: {
        supplierId,
        organizationId,
        status: GoodsReceiptStatus.COMPLETED,
      },
      _sum: { grandTotal: true },
      _count: true,
    }),
    prisma.goodsReceiptItem.aggregate({
      where: {
        goodsReceipt: {
          supplierId,
          organizationId,
          status: GoodsReceiptStatus.COMPLETED,
        },
      },
      _sum: { lineTotal: true },
    }),
    prisma.goodsReceipt.findFirst({
      where: {
        supplierId,
        organizationId,
        status: GoodsReceiptStatus.COMPLETED,
      },
      orderBy: { deliveryDate: "desc" },
      select: { deliveryDate: true, createdAt: true },
    }),
    prisma.goodsReceipt.findMany({
      where: { supplierId, organizationId },
      select: {
        id: true,
        receiptNumber: true,
        grandTotal: true,
        deliveryDate: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const stats: SupplierProfileStats = {
    productCount: supplier._count.products,
    totalPurchases: Number(purchaseAgg._sum.grandTotal ?? 0),
    totalInventoryValue: Number(itemValueAgg._sum.lineTotal ?? 0),
    lastPurchaseDate:
      lastReceipt?.deliveryDate?.toISOString().slice(0, 10) ??
      lastReceipt?.createdAt.toISOString().slice(0, 10) ??
      null,
    receiptCount: purchaseAgg._count,
  };

  return {
    ...serializeSupplier(supplier),
    ...stats,
    receipts: receipts.map((r) => ({
      id: r.id,
      receiptNumber: r.receiptNumber,
      grandTotal: Number(r.grandTotal),
      deliveryDate: r.deliveryDate?.toISOString().slice(0, 10) ?? null,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function getSupplierProducts(
  organizationId: string,
  supplierId: string,
  limit = 10,
) {
  return prisma.product.findMany({
    where: { organizationId, supplierId },
    select: {
      id: true,
      name: true,
      sku: true,
      currentStock: true,
      unit: true,
      purchasePrice: true,
    },
    orderBy: { name: "asc" },
    take: limit,
  });
}

export async function getSupplierFilterOptions(organizationId: string) {
  const [countries, currencies] = await Promise.all([
    prisma.supplier.findMany({
      where: { organizationId, deletedAt: null, country: { not: null } },
      select: { country: true },
      distinct: ["country"],
      orderBy: { country: "asc" },
    }),
    prisma.supplier.findMany({
      where: { organizationId, deletedAt: null },
      select: { currency: true },
      distinct: ["currency"],
      orderBy: { currency: "asc" },
    }),
  ]);

  return {
    countries: countries
      .map((c) => c.country)
      .filter((c): c is string => Boolean(c)),
    currencies: currencies.map((c) => c.currency),
  };
}

export async function getActiveSuppliersForSelect(organizationId: string) {
  return prisma.supplier.findMany({
    where: { organizationId, deletedAt: null, isActive: true },
    select: {
      id: true,
      companyName: true,
      logoThumbnailUrl: true,
      logoUrl: true,
    },
    orderBy: { companyName: "asc" },
  });
}

export async function createSupplierRecord(
  organizationId: string,
  data: Omit<Prisma.SupplierUncheckedCreateInput, "organizationId">,
) {
  return prisma.supplier.create({
    data: {
      ...data,
      organizationId,
    },
  });
}

export async function updateSupplierRecord(
  organizationId: string,
  supplierId: string,
  data: Prisma.SupplierUpdateInput,
) {
  const existing = await prisma.supplier.findFirst({
    where: { id: supplierId, organizationId, deletedAt: null },
  });
  if (!existing) return null;

  return prisma.supplier.update({
    where: { id: supplierId },
    data,
  });
}

export async function softDeleteSupplier(
  organizationId: string,
  supplierId: string,
): Promise<boolean> {
  const existing = await prisma.supplier.findFirst({
    where: { id: supplierId, organizationId, deletedAt: null },
  });
  if (!existing) return false;

  await prisma.supplier.update({
    where: { id: supplierId },
    data: { deletedAt: new Date(), isActive: false },
  });
  return true;
}

export function parseSuppliersSearchParams(searchParams: {
  page?: string;
  q?: string;
  status?: string;
  country?: string;
  currency?: string;
  sort?: string;
  order?: string;
}) {
  let isActive: boolean | undefined;
  if (searchParams.status === "active") isActive = true;
  if (searchParams.status === "inactive") isActive = false;

  return {
    page: parsePage(searchParams.page),
    search: searchParams.q?.trim() ?? "",
    isActive,
    country: searchParams.country?.trim() || undefined,
    currency: searchParams.currency?.trim() || undefined,
    sort: parseSupplierSortField(searchParams.sort),
    order: parseSortOrder(searchParams.order),
  };
}
