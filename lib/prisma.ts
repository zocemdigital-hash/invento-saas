import { PrismaClient } from "@prisma/client";

import {
  assertPrismaDelegates,
  PRISMA_CLIENT_VERSION,
} from "@/lib/prisma/delegates";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaClientVersion: string | undefined;
};

function createPrismaClient(): PrismaClient {
  const client = new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["error", "warn"]
        : ["error"],
  });

  assertPrismaDelegates(client);

  return client;
}

function getPrismaClient(): PrismaClient {
  const cached = globalForPrisma.prisma;
  const versionMatches =
    globalForPrisma.prismaClientVersion === PRISMA_CLIENT_VERSION;

  if (cached && versionMatches) {
    return cached;
  }

  if (cached) {
    void cached.$disconnect();
    globalForPrisma.prisma = undefined;
    globalForPrisma.prismaClientVersion = undefined;
  }

  const client = createPrismaClient();

  globalForPrisma.prisma = client;
  globalForPrisma.prismaClientVersion = PRISMA_CLIENT_VERSION;

  return client;
}

export const prisma = getPrismaClient();
