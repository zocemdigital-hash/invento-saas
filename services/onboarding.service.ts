import { prisma } from "@/lib/prisma";

export async function needsOnboarding(organizationId: string): Promise<boolean> {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { onboardingCompletedAt: true },
  });

  if (org?.onboardingCompletedAt) {
    return false;
  }

  const [productCount, supplierCount, locationCount] = await Promise.all([
    prisma.product.count({ where: { organizationId } }),
    prisma.supplier.count({ where: { organizationId, deletedAt: null } }),
    prisma.storageLocation.count({ where: { organizationId } }),
  ]);

  if (productCount > 0 || supplierCount > 0 || locationCount > 0) {
    await prisma.organization.update({
      where: { id: organizationId },
      data: { onboardingCompletedAt: new Date() },
    });
    return false;
  }

  return true;
}

export async function completeOnboardingEmpty(
  organizationId: string,
): Promise<void> {
  await prisma.organization.update({
    where: { id: organizationId },
    data: { onboardingCompletedAt: new Date() },
  });
}

export async function markOnboardingComplete(
  organizationId: string,
): Promise<void> {
  await prisma.organization.update({
    where: { id: organizationId },
    data: { onboardingCompletedAt: new Date() },
  });
}
