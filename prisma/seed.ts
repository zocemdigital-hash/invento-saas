import { OrganizationType } from "@prisma/client";

import { prisma } from "../lib/prisma";
import { ensureDemoDataIfNeeded, hasDemoData } from "../services/demo-data.service";

const DEMO_ORGANIZATION_NAME = "Demo Organization";
const DEMO_SEED_USER = "system-seed";
const DEMO_SEED_USER_NAME = "System Seed";

async function ensureDemoOrganization() {
  const existing = await prisma.organization.findFirst({
    where: { name: DEMO_ORGANIZATION_NAME },
  });

  if (existing) return existing;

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

async function main() {
  console.log("Seeding demo organization...");

  const organization = await ensureDemoOrganization();
  const result = await ensureDemoDataIfNeeded({
    organizationId: organization.id,
    userId: DEMO_SEED_USER,
    userName: DEMO_SEED_USER_NAME,
  });

  if (result.loaded) {
    console.log(`Demo data loaded: ${result.productsCreated} products.`);
  } else if (await hasDemoData(organization.id)) {
    console.log("Demo data already present — skipping load.");
  } else {
    console.log("Demo data not loaded (organization has custom inventory).");
  }

  console.log(`Organization ready: ${organization.name} (${organization.id})`);
  console.log(
    "User profiles are created automatically for logged-in Clerk users in development.",
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
