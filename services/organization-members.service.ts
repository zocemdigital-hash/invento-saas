import { clerkClient } from "@clerk/nextjs/server";

import { prisma } from "@/lib/prisma";

export type OrganizationMember = {
  id: string;
  userId: string;
  role: string;
  displayName: string;
  email: string | null;
  joinedAt: Date;
};

export async function listOrganizationMembers(
  organizationId: string,
): Promise<OrganizationMember[]> {
  const profiles = await prisma.userProfile.findMany({
    where: { organizationId },
    orderBy: { createdAt: "asc" },
  });

  const client = await clerkClient();
  const members: OrganizationMember[] = [];

  for (const profile of profiles) {
    let displayName = profile.userId;
    let email: string | null = null;

    try {
      const user = await client.users.getUser(profile.userId);
      displayName =
        user.fullName ||
        user.primaryEmailAddress?.emailAddress ||
        user.username ||
        displayName;
      email = user.primaryEmailAddress?.emailAddress ?? null;
    } catch {
      // Clerk user may have been removed
    }

    members.push({
      id: profile.id,
      userId: profile.userId,
      role: profile.role,
      displayName,
      email,
      joinedAt: profile.createdAt,
    });
  }

  return members;
}
