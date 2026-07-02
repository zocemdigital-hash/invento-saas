import type { AuditActionType, AuditModule } from "@prisma/client";

export type SerializedAuditLog = {
  id: string;
  organizationId: string;
  userId: string;
  userName: string | null;
  module: AuditModule;
  action: AuditActionType;
  entityType: string | null;
  entityId: string | null;
  entityLabel: string | null;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  locationId: string | null;
  productId: string | null;
  supplierId: string | null;
  createdAt: string;
};

export type AuditLogFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  userId?: string;
  module?: AuditModule;
  action?: AuditActionType;
  locationId?: string;
  productId?: string;
  supplierId?: string;
};

export type AuditLogStats = {
  todayCount: number;
  activeUsersToday: number;
};

export type CreateAuditLogInput = {
  organizationId: string;
  userId: string;
  userName?: string | null;
  module: AuditModule;
  action: AuditActionType;
  entityType?: string;
  entityId?: string;
  entityLabel?: string;
  oldValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  locationId?: string | null;
  productId?: string | null;
  supplierId?: string | null;
};

export type BarcodeFormat = "EAN13" | "CODE128" | "QRCODE";

export type BarcodeLabelSize = "A4" | "THERMAL";

export const AUDIT_MODULES: AuditModule[] = [
  "PRODUCT",
  "SUPPLIER",
  "GOODS_RECEIPT",
  "GOODS_ISSUE",
  "STOCK_TRANSFER",
  "STOCK_ADJUSTMENT",
  "STOCK_COUNT",
  "PURCHASE_ORDER",
  "AUTH",
];

export const AUDIT_ACTIONS: AuditActionType[] = [
  "CREATE",
  "UPDATE",
  "DELETE",
  "RECEIVE",
  "ISSUE",
  "TRANSFER",
  "ADJUST",
  "COUNT",
  "SEND",
  "CANCEL",
  "COMPLETE",
  "LOGIN",
  "LOGOUT",
];
