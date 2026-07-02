import type { GoodsIssueDepartment, OrganizationType } from "@prisma/client";

import { DEPARTMENTS_BY_ORG_TYPE } from "@/lib/business-profile/config";
import type { Translator } from "@/lib/i18n/translator";

export function getDepartmentsForOrgType(
  orgType: OrganizationType,
): GoodsIssueDepartment[] {
  return DEPARTMENTS_BY_ORG_TYPE[orgType] ?? DEPARTMENTS_BY_ORG_TYPE.RESTAURANT;
}

export function getDepartmentLabels(
  t: Translator,
  orgType: OrganizationType,
): Record<GoodsIssueDepartment, string> {
  const departments = getDepartmentsForOrgType(orgType);
  const labels = {} as Record<GoodsIssueDepartment, string>;

  for (const department of departments) {
    labels[department] = t(
      `businessProfile.departments.${orgType}.${department}`,
    );
  }

  return labels;
}

export function getDefaultDepartment(
  orgType: OrganizationType,
): GoodsIssueDepartment {
  return getDepartmentsForOrgType(orgType)[0] ?? "KITCHEN";
}
