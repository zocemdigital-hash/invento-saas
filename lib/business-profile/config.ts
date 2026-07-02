import type { GoodsIssueDepartment, OrganizationType } from "@prisma/client";

/** Departments visible per business profile (underlying enum values unchanged). */
export const DEPARTMENTS_BY_ORG_TYPE: Record<
  OrganizationType,
  GoodsIssueDepartment[]
> = {
  RESTAURANT: ["KITCHEN", "BAR", "RESTAURANT", "HOUSEKEEPING", "MAINTENANCE"],
  HOTEL: ["KITCHEN", "HOUSEKEEPING", "SPA", "MAINTENANCE"],
  CAFE: ["KITCHEN", "BAR", "RESTAURANT"],
  BAR: ["BAR", "KITCHEN", "RESTAURANT"],
  WAREHOUSE: ["KITCHEN", "RESTAURANT", "BAR"],
  RETAIL: ["KITCHEN", "RESTAURANT", "BAR"],
};

export const ORGANIZATION_TYPES: OrganizationType[] = [
  "RESTAURANT",
  "HOTEL",
  "CAFE",
  "BAR",
  "WAREHOUSE",
  "RETAIL",
];
