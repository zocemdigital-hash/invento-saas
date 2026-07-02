import { prisma } from "@/lib/prisma";

export async function listUnits(organizationId: string) {
  return prisma.unit.findMany({
    where: { organizationId },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
  });
}

export async function createUnit(
  organizationId: string,
  data: { name: string; abbreviation: string; isDefault?: boolean },
) {
  if (data.isDefault) {
    await prisma.unit.updateMany({
      where: { organizationId },
      data: { isDefault: false },
    });
  }

  return prisma.unit.create({
    data: {
      organizationId,
      name: data.name.trim(),
      abbreviation: data.abbreviation.trim(),
      isDefault: data.isDefault ?? false,
    },
  });
}

export async function updateUnit(
  organizationId: string,
  unitId: string,
  data: { name: string; abbreviation: string; isDefault?: boolean },
) {
  const existing = await prisma.unit.findFirst({
    where: { id: unitId, organizationId },
  });
  if (!existing) throw new Error("Unit not found");

  if (data.isDefault) {
    await prisma.unit.updateMany({
      where: { organizationId },
      data: { isDefault: false },
    });
  }

  return prisma.unit.update({
    where: { id: unitId },
    data: {
      name: data.name.trim(),
      abbreviation: data.abbreviation.trim(),
      isDefault: data.isDefault ?? existing.isDefault,
    },
  });
}

export async function deleteUnit(organizationId: string, unitId: string) {
  const existing = await prisma.unit.findFirst({
    where: { id: unitId, organizationId },
  });
  if (!existing) throw new Error("Unit not found");
  if (existing.isDefault) {
    throw new Error("Cannot delete the default unit");
  }
  await prisma.unit.delete({ where: { id: unitId } });
}
