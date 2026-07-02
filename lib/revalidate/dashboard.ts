import { revalidatePath, revalidateTag } from "next/cache";

export function revalidateDashboardData(organizationId: string) {
  revalidateTag(`dashboard-${organizationId}`);
  revalidatePath("/dashboard");
}

export function revalidateInventoryPages() {
  revalidatePath("/dashboard/inventory", "layout");
  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard/suppliers");
}

export function revalidateAfterInventoryChange(organizationId: string) {
  revalidateDashboardData(organizationId);
  revalidateInventoryPages();
}
