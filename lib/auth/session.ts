import { auth } from "@clerk/nextjs/server";

import { prisma } from "@/lib/prisma";
import {
  isDevelopmentSeedEnabled,
  runDevelopmentSeed,
} from "@/services/dev-seed.service";
import type { UserProfile } from "@prisma/client";

export class AuthError extends Error {
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "AuthError";
  }
}

export class OrganizationAccessError extends Error {
  constructor(message = "Organization access denied") {
    super(message);
    this.name = "OrganizationAccessError";
  }
}

export async function getCurrentUserProfile(): Promise<UserProfile | null> {
  const { userId } = await auth();

  if (!userId) {
    return null;
  }

  return prisma.userProfile.findFirst({
    where: { userId },
    orderBy: { createdAt: "asc" },
  });
}

export async function requireUserProfile(): Promise<UserProfile> {
  const { userId } = await auth();

  if (!userId) {
    throw new AuthError();
  }

  let profile = await prisma.userProfile.findFirst({
    where: { userId },
    orderBy: { createdAt: "asc" },
  });

  if (!profile && isDevelopmentSeedEnabled()) {
    await runDevelopmentSeed(userId);
    profile = await prisma.userProfile.findFirst({
      where: { userId },
      orderBy: { createdAt: "asc" },
    });
  }

  if (!profile) {
    throw new OrganizationAccessError();
  }

  return profile;
}

export async function requireOrganizationId(): Promise<string> {
  const profile = await requireUserProfile();
  return profile.organizationId;
}

export async function requireUserId(): Promise<string> {
  const { userId } = await auth();
  if (!userId) {
    throw new AuthError();
  }
  return userId;
}

export async function requireOwnerProfile(): Promise<UserProfile> {
  const profile = await requireUserProfile();
  if (profile.role !== "OWNER") {
    throw new AuthError("Owner access required");
  }
  return profile;
}
