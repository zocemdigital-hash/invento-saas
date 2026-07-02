"use server";

import { logAudit } from "@/lib/audit/log";
import { getAuditUserContext } from "@/lib/audit/user-context";

export async function logAuthAuditAction(
  action: "LOGIN" | "LOGOUT",
): Promise<void> {
  try {
    const user = await getAuditUserContext();
    await logAudit(user.organizationId, user.userId, user.userName, {
      module: "AUTH",
      action,
      entityType: "User",
      entityId: user.userId,
      entityLabel: user.userName,
    });
  } catch {
    // ignore auth audit failures
  }
}
