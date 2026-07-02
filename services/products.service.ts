import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import {
  DEFAULT_PAGE_SIZE,
  parsePage,
  parseProductSortField,
  parseSortOrder,
  serializeProduct,
  type ProductSortField,
  type SerializedProduct,
  type SortOrder,
} from "@/types/products";

export interface GetProductsParams {
  organizationId: string;
  page?: number;
  pageSize?: number;
  search?: string;
  categoryId?: string;
  supplierId?: string;
  sort?: ProductSortField;
  order?: SortOrder;
}

export interface PaginatedProducts {
  products: SerializedProduct[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function getProducts(
  params: GetProductsParams,
): Promise<PaginatedProducts> {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE;
  const search = params.search?.trim();
  const sort = params.sort ?? "name";
  const order = params.order ?? "asc";

  const where: Prisma.ProductWhereInput = {
    organizationId: params.organizationId,
    ...(params.categoryId ? { categoryId: params.categoryId } : {}),
    ...(params.supplierId ? { supplierId: params.supplierId } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { sku: { contains: search, mode: "insensitive" } },
            { barcode: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: {
        category: { select: { id: true, name: true } },
        supplier: {
          select: {
            id: true,
            companyName: true,
            logoUrl: true,
            logoThumbnailUrl: true,
          },
        },
        location: { select: { id: true, name: true } },
      },
      orderBy: { [sort]: order },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    products: products.map(serializeProduct),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getProductById(
  organizationId: string,
  productId: string,
): Promise<SerializedProduct | null> {
  const product = await prisma.product.findFirst({
    where: { id: productId, organizationId },
    include: {
      category: { select: { id: true, name: true } },
      supplier: {
        select: {
          id: true,
          companyName: true,
          logoUrl: true,
          logoThumbnailUrl: true,
        },
      },
      location: { select: { id: true, name: true } },
    },
  });

  return product ? serializeProduct(product) : null;
}

export async function getProductFormOptions(organizationId: string) {
  const [categories, suppliers, locations] = await Promise.all([
    prisma.category.findMany({
      where: { organizationId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.supplier.findMany({
      where: { organizationId, deletedAt: null, isActive: true },
      select: {
        id: true,
        companyName: true,
        logoUrl: true,
        logoThumbnailUrl: true,
      },
      orderBy: { companyName: "asc" },
    }),
    prisma.storageLocation.findMany({
      where: { organizationId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return { categories, suppliers, locations };
}

export async function verifyOrganizationRelations(
  organizationId: string,
  ids: {
    categoryId: string;
    supplierId: string;
    locationId: string;
  },
): Promise<boolean> {
  const [category, location, supplier] = await Promise.all([
    prisma.category.findFirst({
      where: { id: ids.categoryId, organizationId },
      select: { id: true },
    }),
    prisma.storageLocation.findFirst({
      where: { id: ids.locationId, organizationId },
      select: { id: true },
    }),
    prisma.supplier.findFirst({
      where: { id: ids.supplierId, organizationId, deletedAt: null, isActive: true },
      select: { id: true },
    }),
  ]);

  if (!category || !location || !supplier) {
    return false;
  }

  return true;
}

export function parseProductsSearchParams(searchParams: {
  page?: string;
  q?: string;
  category?: string;
  supplier?: string;
  sort?: string;
  order?: string;
}) {
  return {
    page: parsePage(searchParams.page),
    search: searchParams.q?.trim() ?? "",
    categoryId: searchParams.category?.trim() || undefined,
    supplierId: searchParams.supplier?.trim() || undefined,
    sort: parseProductSortField(searchParams.sort),
    order: parseSortOrder(searchParams.order),
  };
}
