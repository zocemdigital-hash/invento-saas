import { prisma } from "@/lib/prisma";

export async function listWarehouses(organizationId: string) {
  return prisma.storageLocation.findMany({
    where: { organizationId },
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });
}

export async function createWarehouse(
  organizationId: string,
  data: { name: string; description?: string },
) {
  return prisma.storageLocation.create({
    data: {
      organizationId,
      name: data.name.trim(),
      description: data.description?.trim() || null,
    },
  });
}

export async function updateWarehouse(
  organizationId: string,
  warehouseId: string,
  data: { name: string; description?: string },
) {
  const existing = await prisma.storageLocation.findFirst({
    where: { id: warehouseId, organizationId },
  });
  if (!existing) throw new Error("Warehouse not found");

  return prisma.storageLocation.update({
    where: { id: warehouseId },
    data: {
      name: data.name.trim(),
      description: data.description?.trim() || null,
    },
  });
}

export async function deleteWarehouse(organizationId: string, warehouseId: string) {
  const existing = await prisma.storageLocation.findFirst({
    where: { id: warehouseId, organizationId },
    include: { _count: { select: { products: true } } },
  });
  if (!existing) throw new Error("Warehouse not found");
  if (existing._count.products > 0) {
    throw new Error("Cannot delete warehouse with assigned products");
  }
  await prisma.storageLocation.delete({ where: { id: warehouseId } });
}
