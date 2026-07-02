import { auth, clerkClient } from "@clerk/nextjs/server";
import type { UserProfile } from "@prisma/client";

import { requireUserProfile } from "@/lib/auth/session";

export type AuditUserContext = UserProfile & { userName: string };

export async function getAuditUserContext(): Promise<AuditUserContext> {
  const profile = await requireUserProfile();
  let userName = profile.userId;

  try {
    const { userId } = await auth();
    if (userId) {
      const client = await clerkClient();
      const user = await client.users.getUser(userId);
      userName =
        user.fullName ||
        user.primaryEmailAddress?.emailAddress ||
        user.username ||
        userName;
    }
  } catch {
    // fall back to userId
  }

  return { ...profile, userName };
}
