import { prisma } from "@/lib/prisma";

export async function listTaxRates(organizationId: string) {
  return prisma.taxRate.findMany({
    where: { organizationId },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
  });
}

export async function createTaxRate(
  organizationId: string,
  data: { name: string; rate: number; isDefault?: boolean },
) {
  if (data.isDefault) {
    await prisma.taxRate.updateMany({
      where: { organizationId },
      data: { isDefault: false },
    });
  }

  return prisma.taxRate.create({
    data: {
      organizationId,
      name: data.name.trim(),
      rate: data.rate,
      isDefault: data.isDefault ?? false,
    },
  });
}

export async function updateTaxRate(
  organizationId: string,
  taxRateId: string,
  data: { name: string; rate: number; isDefault?: boolean },
) {
  const existing = await prisma.taxRate.findFirst({
    where: { id: taxRateId, organizationId },
  });
  if (!existing) throw new Error("Tax rate not found");

  if (data.isDefault) {
    await prisma.taxRate.updateMany({
      where: { organizationId },
      data: { isDefault: false },
    });
  }

  return prisma.taxRate.update({
    where: { id: taxRateId },
    data: {
      name: data.name.trim(),
      rate: data.rate,
      isDefault: data.isDefault ?? existing.isDefault,
    },
  });
}

export async function deleteTaxRate(organizationId: string, taxRateId: string) {
  const existing = await prisma.taxRate.findFirst({
    where: { id: taxRateId, organizationId },
  });
  if (!existing) throw new Error("Tax rate not found");
  if (existing.isDefault) {
    throw new Error("Cannot delete the default tax rate");
  }
  await prisma.taxRate.delete({ where: { id: taxRateId } });
}
