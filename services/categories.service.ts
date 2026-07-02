import { prisma } from "@/lib/prisma";

export async function listCategories(organizationId: string) {
  return prisma.category.findMany({
    where: { organizationId },
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });
}

export async function createCategory(
  organizationId: string,
  data: { name: string; description?: string },
) {
  return prisma.category.create({
    data: {
      organizationId,
      name: data.name.trim(),
      description: data.description?.trim() || null,
    },
  });
}

export async function updateCategory(
  organizationId: string,
  categoryId: string,
  data: { name: string; description?: string },
) {
  const existing = await prisma.category.findFirst({
    where: { id: categoryId, organizationId },
  });
  if (!existing) throw new Error("Category not found");

  return prisma.category.update({
    where: { id: categoryId },
    data: {
      name: data.name.trim(),
      description: data.description?.trim() || null,
    },
  });
}

export async function deleteCategory(organizationId: string, categoryId: string) {
  const existing = await prisma.category.findFirst({
    where: { id: categoryId, organizationId },
    include: { _count: { select: { products: true } } },
  });
  if (!existing) throw new Error("Category not found");
  if (existing._count.products > 0) {
    throw new Error("Cannot delete category with assigned products");
  }
  await prisma.category.delete({ where: { id: categoryId } });
}
