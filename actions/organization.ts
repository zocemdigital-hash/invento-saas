"use server";

import { revalidatePath } from "next/cache";
import type { OrganizationType } from "@prisma/client";

import { requireOrganizationId, requireOwnerProfile } from "@/lib/auth/session";
import { organizationTypeSchema } from "@/lib/validations/database";
import { updateOrganizationType } from "@/services/organization.service";

export async function updateBusinessProfileAction(
  type: OrganizationType,
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    const parsed = organizationTypeSchema.safeParse(type);
    if (!parsed.success) {
      return { success: false, error: "Invalid business type." };
    }
    await updateOrganizationType(organizationId, parsed.data);
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/inventory/goods-issue");
    return { success: true };
  } catch (error) {
    console.error("Failed to update business profile:", error);
    return { success: false, error: "Failed to update business profile." };
  }
}
