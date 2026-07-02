"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

import { AuthError } from "@/lib/auth/session";
import {
  isDevelopmentSeedEnabled,
  runDevelopmentSeed,
} from "@/services/dev-seed.service";

export async function seedDevelopmentDataAction() {
  if (!isDevelopmentSeedEnabled()) {
    return {
      success: false as const,
      error: "Development seed is disabled in this environment.",
    };
  }

  const { userId } = await auth();

  if (!userId) {
    throw new AuthError();
  }

  try {
    const result = await runDevelopmentSeed(userId);

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/products");

    return {
      success: true as const,
      organizationName: result.organization.name,
      role: result.profile.role,
    };
  } catch (error) {
    console.error("Development seed failed:", error);
    return {
      success: false as const,
      error: "Failed to seed development data.",
    };
  }
}
