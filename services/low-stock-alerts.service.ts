import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import {
  getStockLevel,
  isBelowMinimum,
  suggestedReorderQuantity,
} from "@/lib/stock-status";
import { buildProductImagePlaceholder } from "@/types/product-import";
import type {
  LowStockAlertFilters,
  LowStockAlertItem,
  LowStockAlertStats,
} from "@/types/low-stock-alerts";
import { createPurchaseOrder } from "@/services/purchase-orders.service";
import { parsePage } from "@/types/products";

const DEFAULT_PAGE_SIZE = 10;

function toNumber(value: Prisma.Decimal | number | null | undefined): number {
  if (value == null) return 0;
  return typeof value === "number" ? value : Number(value.toString());
}

export async function getLowStockAlertsEnabled(
  organizationId: string,
): Promise<boolean> {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { lowStockAlertsEnabled: true },
  });
  return org?.lowStockAlertsEnabled ?? true;
}

export async function updateLowStockAlertsEnabled(
  organizationId: string,
  enabled: boolean,
): Promise<void> {
  await prisma.organization.update({
    where: { id: organizationId },
    data: { lowStockAlertsEnabled: enabled },
  });
}

export async function syncProductWarehouseSetting(
  organizationId: string,
  productId: string,
  locationId: string,
  data: {
    minimumStock: number;
    reorderQuantity: number;
    preferredSupplierId?: string | null;
  },
): Promise<void> {
  await prisma.productWarehouseSetting.upsert({
    where: {
      productId_locationId: { productId, locationId },
    },
    create: {
      organizationId,
      productId,
      locationId,
      minimumStock: data.minimumStock,
      reorderQuantity: data.reorderQuantity,
      preferredSupplierId: data.preferredSupplierId ?? null,
    },
    update: {
      minimumStock: data.minimumStock,
      reorderQuantity: data.reorderQuantity,
      preferredSupplierId: data.preferredSupplierId ?? null,
    },
  });
}

type ProductRow = {
  id: string;
  name: string;
  sku: string | null;
  imageUrl: string | null;
  imageThumbnailUrl: string | null;
  unit: string;
  currentStock: Prisma.Decimal;
  minimumStock: Prisma.Decimal;
  reorderQuantity: Prisma.Decimal;
  preferredSupplierId: string | null;
  purchasePrice: Prisma.Decimal;
  vatRate: Prisma.Decimal | null;
  locationId: string;
  categoryId: string;
  supplierId: string | null;
  location: { id: string; name: string };
  category: { id: string; name: string };
  supplier: { id: string; companyName: string } | null;
  preferredSupplier: { id: string; companyName: string } | null;
  warehouseSettings: Array<{
    locationId: string;
    minimumStock: Prisma.Decimal;
    reorderQuantity: Prisma.Decimal;
    preferredSupplierId: string | null;
    preferredSupplier: { id: string; companyName: string } | null;
  }>;
};

function mapProductToAlert(
  product: ProductRow,
  locationId?: string,
): LowStockAlertItem | null {
  const setting = product.warehouseSettings.find(
    (s) => s.locationId === (locationId ?? product.locationId),
  );
  const minimumStock = toNumber(setting?.minimumStock ?? product.minimumStock);
  const currentStock = toNumber(product.currentStock);
  const reorderQty = toNumber(setting?.reorderQuantity ?? product.reorderQuantity);
  const preferredSupplierId =
    setting?.preferredSupplierId ??
    product.preferredSupplierId ??
    product.supplierId;
  const preferredSupplierName =
    setting?.preferredSupplier?.companyName ??
    product.preferredSupplier?.companyName ??
    product.supplier?.companyName ??
    null;

  if (!isBelowMinimum(currentStock, minimumStock)) return null;

  return {
    id: product.id,
    name: product.name,
    sku: product.sku,
    imageUrl: product.imageUrl,
    imageThumbnailUrl:
      product.imageThumbnailUrl ??
      product.imageUrl ??
      buildProductImagePlaceholder(product.name),
    unit: product.unit,
    currentStock,
    minimumStock,
    reorderQuantity: reorderQty,
    suggestedReorderQuantity: suggestedReorderQuantity(
      currentStock,
      minimumStock,
      reorderQty,
    ),
    stockLevel: getStockLevel(currentStock, minimumStock),
    locationId: product.locationId,
    locationName: product.location.name,
    categoryId: product.categoryId,
    categoryName: product.category.name,
    supplierId: product.supplierId,
    supplierName: product.supplier?.companyName ?? null,
    preferredSupplierId,
    preferredSupplierName,
    purchasePrice: toNumber(product.purchasePrice),
    vatRate: product.vatRate ? toNumber(product.vatRate) : 0,
  };
}

async function fetchAlertProducts(
  organizationId: string,
  filters: LowStockAlertFilters,
): Promise<ProductRow[]> {
  const where: Prisma.ProductWhereInput = {
    organizationId,
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
    ...(filters.locationId ? { locationId: filters.locationId } : {}),
    ...(filters.supplierId
      ? {
          OR: [
            { supplierId: filters.supplierId },
            { preferredSupplierId: filters.supplierId },
            {
              warehouseSettings: {
                some: { preferredSupplierId: filters.supplierId },
              },
            },
          ],
        }
      : {}),
    ...(filters.search
      ? {
          OR: [
            { name: { contains: filters.search, mode: "insensitive" } },
            { sku: { contains: filters.search, mode: "insensitive" } },
            { barcode: { contains: filters.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  return prisma.product.findMany({
    where,
    select: {
      id: true,
      name: true,
      sku: true,
      imageUrl: true,
      imageThumbnailUrl: true,
      unit: true,
      currentStock: true,
      minimumStock: true,
      reorderQuantity: true,
      preferredSupplierId: true,
      purchasePrice: true,
      vatRate: true,
      locationId: true,
      categoryId: true,
      supplierId: true,
      location: { select: { id: true, name: true } },
      category: { select: { id: true, name: true } },
      supplier: { select: { id: true, companyName: true } },
      preferredSupplier: { select: { id: true, companyName: true } },
      warehouseSettings: {
        where: filters.locationId ? { locationId: filters.locationId } : undefined,
        select: {
          locationId: true,
          minimumStock: true,
          reorderQuantity: true,
          preferredSupplierId: true,
          preferredSupplier: { select: { id: true, companyName: true } },
        },
      },
    },
    orderBy: [{ currentStock: "asc" }, { name: "asc" }],
  });
}

export async function getLowStockAlerts(
  organizationId: string,
  filters: LowStockAlertFilters = {},
): Promise<{
  alerts: LowStockAlertItem[];
  total: number;
  page: number;
  totalPages: number;
  stats: LowStockAlertStats;
}> {
  const enabled = await getLowStockAlertsEnabled(organizationId);
  if (!enabled) {
    return {
      alerts: [],
      total: 0,
      page: 1,
      totalPages: 0,
      stats: { totalAlerts: 0, criticalCount: 0, lowCount: 0 },
    };
  }

  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? DEFAULT_PAGE_SIZE;
  const products = await fetchAlertProducts(organizationId, filters);

  const allAlerts = products
    .map((p) => mapProductToAlert(p, filters.locationId))
    .filter((a): a is LowStockAlertItem => a != null);

  const stats: LowStockAlertStats = {
    totalAlerts: allAlerts.length,
    criticalCount: allAlerts.filter((a) => a.stockLevel === "critical").length,
    lowCount: allAlerts.filter((a) => a.stockLevel === "low").length,
  };

  const total = allAlerts.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;
  const alerts = allAlerts.slice(start, start + pageSize);

  return { alerts, total, page, totalPages, stats };
}

export async function getLowStockAlertCount(
  organizationId: string,
): Promise<number> {
  const enabled = await getLowStockAlertsEnabled(organizationId);
  if (!enabled) return 0;

  const products = await fetchAlertProducts(organizationId, {});
  return products.filter((p) =>
    isBelowMinimum(
      toNumber(p.currentStock),
      toNumber(
        p.warehouseSettings.find((s) => s.locationId === p.locationId)
          ?.minimumStock ?? p.minimumStock,
      ),
    ),
  ).length;
}

export async function getTopLowStockProducts(
  organizationId: string,
  limit = 10,
): Promise<LowStockAlertItem[]> {
  const { alerts } = await getLowStockAlerts(organizationId, {
    page: 1,
    pageSize: limit,
  });
  return alerts;
}

export async function getLowStockFormOptions(organizationId: string) {
  const [locations, categories, suppliers] = await Promise.all([
    prisma.storageLocation.findMany({
      where: { organizationId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.category.findMany({
      where: { organizationId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.supplier.findMany({
      where: { organizationId, deletedAt: null, isActive: true },
      select: { id: true, companyName: true },
      orderBy: { companyName: "asc" },
    }),
  ]);
  return { locations, categories, suppliers };
}

export async function createPurchaseOrderFromAlert(
  organizationId: string,
  userId: string,
  productId: string,
): Promise<{ id: string; orderNumber: string }> {
  const product = await prisma.product.findFirst({
    where: { id: productId, organizationId },
    select: {
      id: true,
      name: true,
      unit: true,
      locationId: true,
      supplierId: true,
      preferredSupplierId: true,
      minimumStock: true,
      currentStock: true,
      reorderQuantity: true,
      purchasePrice: true,
      vatRate: true,
    },
  });

  if (!product) throw new Error("Product not found");

  const setting = await prisma.productWarehouseSetting.findUnique({
    where: {
      productId_locationId: {
        productId: product.id,
        locationId: product.locationId,
      },
    },
  });

  const minimumStock = toNumber(setting?.minimumStock ?? product.minimumStock);
  const currentStock = toNumber(product.currentStock);
  const reorderQty = toNumber(setting?.reorderQuantity ?? product.reorderQuantity);
  const supplierId =
    setting?.preferredSupplierId ??
    product.preferredSupplierId ??
    product.supplierId;

  if (!supplierId) {
    throw new Error("No supplier configured for this product");
  }

  const quantity = suggestedReorderQuantity(
    currentStock,
    minimumStock,
    reorderQty,
  );

  return createPurchaseOrder({
    organizationId,
    userId,
    supplierId,
    locationId: product.locationId,
    status: "DRAFT",
    notes: `Auto-created from low stock alert for ${product.name}`,
    items: [
      {
        productId: product.id,
        quantityOrdered: quantity,
        unit: product.unit,
        purchasePrice: toNumber(product.purchasePrice),
        vatRate: product.vatRate ? toNumber(product.vatRate) : 0,
        discount: 0,
      },
    ],
  });
}

export async function exportAllLowStockAlerts(
  organizationId: string,
  filters: LowStockAlertFilters,
): Promise<LowStockAlertItem[]> {
  const products = await fetchAlertProducts(organizationId, filters);
  return products
    .map((p) => mapProductToAlert(p, filters.locationId))
    .filter((a): a is LowStockAlertItem => a != null);
}

export function parseLowStockSearchParams(searchParams: {
  page?: string;
  q?: string;
  location?: string;
  category?: string;
  supplier?: string;
}): LowStockAlertFilters {
  return {
    page: parsePage(searchParams.page),
    search: searchParams.q?.trim() || undefined,
    locationId: searchParams.location || undefined,
    categoryId: searchParams.category || undefined,
    supplierId: searchParams.supplier || undefined,
  };
}
