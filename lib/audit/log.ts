import type { AuditActionType, AuditModule } from "@prisma/client";

import { getAuditRequestContext } from "@/lib/audit/request-context";
import { createAuditLog } from "@/services/audit.service";
import type { CreateAuditLogInput } from "@/types/audit";

type AuditParams = Omit<
  CreateAuditLogInput,
  "organizationId" | "userId" | "userName" | "ipAddress" | "userAgent"
>;

export async function logAudit(
  organizationId: string,
  userId: string,
  userName: string | null | undefined,
  params: AuditParams,
): Promise<void> {
  try {
    const { ipAddress, userAgent } = await getAuditRequestContext();
    await createAuditLog({
      organizationId,
      userId,
      userName,
      ipAddress,
      userAgent,
      ...params,
    });
  } catch {
    // Audit logging must never break primary operations
  }
}

export function auditProduct(
  action: AuditActionType,
  entityId: string,
  entityLabel: string,
  oldValue?: Record<string, unknown> | null,
  newValue?: Record<string, unknown> | null,
): AuditParams {
  return {
    module: "PRODUCT" as AuditModule,
    action,
    entityType: "Product",
    entityId,
    entityLabel,
    productId: entityId,
    oldValue,
    newValue,
  };
}

export function auditSupplier(
  action: AuditActionType,
  entityId: string,
  entityLabel: string,
  oldValue?: Record<string, unknown> | null,
  newValue?: Record<string, unknown> | null,
): AuditParams {
  return {
    module: "SUPPLIER" as AuditModule,
    action,
    entityType: "Supplier",
    entityId,
    entityLabel,
    supplierId: entityId,
    oldValue,
    newValue,
  };
}

export function auditInventory(
  module: AuditModule,
  action: AuditActionType,
  entityType: string,
  entityId: string,
  entityLabel: string,
  extras?: Partial<AuditParams>,
): AuditParams {
  return {
    module,
    action,
    entityType,
    entityId,
    entityLabel,
    ...extras,
  };
}
