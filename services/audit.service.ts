import type { Prisma } from "@prisma/client";
import { UserRole } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { parsePage } from "@/types/products";
import type {
  AuditLogFilters,
  AuditLogStats,
  CreateAuditLogInput,
  SerializedAuditLog,
} from "@/types/audit";

const DEFAULT_PAGE_SIZE = 20;

function serialize(row: {
  id: string;
  organizationId: string;
  userId: string;
  userName: string | null;
  module: SerializedAuditLog["module"];
  action: SerializedAuditLog["action"];
  entityType: string | null;
  entityId: string | null;
  entityLabel: string | null;
  oldValue: Prisma.JsonValue;
  newValue: Prisma.JsonValue;
  metadata: Prisma.JsonValue;
  ipAddress: string | null;
  userAgent: string | null;
  locationId: string | null;
  productId: string | null;
  supplierId: string | null;
  createdAt: Date;
}): SerializedAuditLog {
  return {
    ...row,
    oldValue: (row.oldValue as Record<string, unknown>) ?? null,
    newValue: (row.newValue as Record<string, unknown>) ?? null,
    metadata: (row.metadata as Record<string, unknown>) ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

export function canViewFullAuditLog(role: UserRole): boolean {
  return role === UserRole.OWNER || role === UserRole.MANAGER;
}

export async function createAuditLog(input: CreateAuditLogInput): Promise<void> {
  await prisma.auditLog.create({
    data: {
      organizationId: input.organizationId,
      userId: input.userId,
      userName: input.userName ?? null,
      module: input.module,
      action: input.action,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
      entityLabel: input.entityLabel ?? null,
      oldValue: (input.oldValue as Prisma.InputJsonValue) ?? undefined,
      newValue: (input.newValue as Prisma.InputJsonValue) ?? undefined,
      metadata: (input.metadata as Prisma.InputJsonValue) ?? undefined,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null,
      locationId: input.locationId ?? null,
      productId: input.productId ?? null,
      supplierId: input.supplierId ?? null,
    },
  });
}

function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export async function getAuditLogs(
  organizationId: string,
  filters: AuditLogFilters,
  viewerUserId: string,
  viewerRole: UserRole,
): Promise<{
  logs: SerializedAuditLog[];
  total: number;
  page: number;
  totalPages: number;
}> {
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? DEFAULT_PAGE_SIZE;
  const where: Prisma.AuditLogWhereInput = {
    organizationId,
    ...(!canViewFullAuditLog(viewerRole) ? { userId: viewerUserId } : {}),
    ...(filters.userId ? { userId: filters.userId } : {}),
    ...(filters.module ? { module: filters.module } : {}),
    ...(filters.action ? { action: filters.action } : {}),
    ...(filters.locationId ? { locationId: filters.locationId } : {}),
    ...(filters.productId ? { productId: filters.productId } : {}),
    ...(filters.supplierId ? { supplierId: filters.supplierId } : {}),
    ...(filters.dateFrom || filters.dateTo
      ? {
          createdAt: {
            ...(filters.dateFrom ? { gte: new Date(filters.dateFrom) } : {}),
            ...(filters.dateTo
              ? { lte: endOfDay(new Date(filters.dateTo)) }
              : {}),
          },
        }
      : {}),
    ...(filters.search
      ? {
          OR: [
            { entityLabel: { contains: filters.search, mode: "insensitive" } },
            { userName: { contains: filters.search, mode: "insensitive" } },
            { entityId: { contains: filters.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    logs: rows.map(serialize),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getEntityAuditHistory(
  organizationId: string,
  entityType: string,
  entityId: string,
  limit = 20,
): Promise<SerializedAuditLog[]> {
  const rows = await prisma.auditLog.findMany({
    where: { organizationId, entityType, entityId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows.map(serialize);
}

export async function getRecentAuditLogs(
  organizationId: string,
  limit = 10,
): Promise<SerializedAuditLog[]> {
  const rows = await prisma.auditLog.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows.map(serialize);
}

export async function getAuditStats(
  organizationId: string,
): Promise<AuditLogStats> {
  const todayStart = startOfDay();
  const todayEnd = endOfDay();

  const [todayCount, activeUsers] = await Promise.all([
    prisma.auditLog.count({
      where: {
        organizationId,
        createdAt: { gte: todayStart, lte: todayEnd },
      },
    }),
    prisma.auditLog.findMany({
      where: {
        organizationId,
        createdAt: { gte: todayStart, lte: todayEnd },
      },
      select: { userId: true },
      distinct: ["userId"],
    }),
  ]);

  return { todayCount, activeUsersToday: activeUsers.length };
}

export async function exportAuditLogs(
  organizationId: string,
  filters: AuditLogFilters,
  viewerUserId: string,
  viewerRole: UserRole,
): Promise<SerializedAuditLog[]> {
  const where: Prisma.AuditLogWhereInput = {
    organizationId,
    ...(!canViewFullAuditLog(viewerRole) ? { userId: viewerUserId } : {}),
    ...(filters.module ? { module: filters.module } : {}),
    ...(filters.action ? { action: filters.action } : {}),
    ...(filters.userId ? { userId: filters.userId } : {}),
    ...(filters.locationId ? { locationId: filters.locationId } : {}),
    ...(filters.productId ? { productId: filters.productId } : {}),
    ...(filters.supplierId ? { supplierId: filters.supplierId } : {}),
  };

  const rows = await prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 5000,
  });
  return rows.map(serialize);
}

export async function getAuditFormOptions(organizationId: string) {
  const [users, locations] = await Promise.all([
    prisma.userProfile.findMany({
      where: { organizationId },
      select: { userId: true, role: true },
    }),
    prisma.storageLocation.findMany({
      where: { organizationId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return { users, locations };
}

export function parseAuditSearchParams(searchParams: {
  page?: string;
  q?: string;
  dateFrom?: string;
  dateTo?: string;
  user?: string;
  module?: string;
  action?: string;
  location?: string;
  product?: string;
  supplier?: string;
}): AuditLogFilters {
  return {
    page: parsePage(searchParams.page),
    search: searchParams.q?.trim() || undefined,
    dateFrom: searchParams.dateFrom || undefined,
    dateTo: searchParams.dateTo || undefined,
    userId: searchParams.user || undefined,
    module: (searchParams.module as AuditLogFilters["module"]) || undefined,
    action: (searchParams.action as AuditLogFilters["action"]) || undefined,
    locationId: searchParams.location || undefined,
    productId: searchParams.product || undefined,
    supplierId: searchParams.supplier || undefined,
  };
}
