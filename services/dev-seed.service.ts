import { OrganizationType, UserRole } from "@prisma/client";

import { prisma } from "@/lib/prisma";

const DEMO_ORGANIZATION_NAME = "Demo Organization";

/** OWNER is the organization administrator role in this schema. */
const DEV_ADMIN_ROLE = UserRole.OWNER;

export function isDevelopmentSeedEnabled(): boolean {
  return (
    process.env.NODE_ENV === "development" ||
    process.env.ENABLE_DEV_SEED === "true"
  );
}

export async function ensureDemoOrganization() {
  const existing = await prisma.organization.findFirst({
    where: { name: DEMO_ORGANIZATION_NAME },
  });

  if (existing) {
    return existing;
  }

  return prisma.organization.create({
    data: {
      name: DEMO_ORGANIZATION_NAME,
      type: OrganizationType.RESTAURANT,
      email: "demo@demo-invento.local",
      address: "Demo Street 1, Zagreb",
      phone: "+385 1 000 0000",
      defaultLocale: "en",
      defaultCurrency: "USD",
    },
  });
}

/**
 * Idempotent development bootstrap:
 * - ensures Demo Organization exists
 * - ensures the Clerk user has a profile linked to Demo Organization with admin (OWNER) role
 */
export async function ensureDevelopmentUserProfile(clerkUserId: string) {
  const organization = await ensureDemoOrganization();

  return prisma.userProfile.upsert({
    where: {
      userId_organizationId: {
        userId: clerkUserId,
        organizationId: organization.id,
      },
    },
    create: {
      userId: clerkUserId,
      organizationId: organization.id,
      role: DEV_ADMIN_ROLE,
      locale: "en",
    },
    update: {
      role: DEV_ADMIN_ROLE,
      locale: "en",
    },
  });
}

/**
 * Full development seed — organization, demo dataset, and current user profile.
 * Safe to run multiple times.
 */
export async function runDevelopmentSeed(clerkUserId: string) {
  const organization = await ensureDemoOrganization();
  const profile = await ensureDevelopmentUserProfile(clerkUserId);
  return { organization, profile };
}
