import type { GoodsIssueDepartment } from "@prisma/client";

import {
  getDepartmentLabels,
  getDepartmentsForOrgType,
} from "@/lib/business-profile/departments";
import type { Translator } from "@/lib/i18n/translator";
import { getOrganizationType } from "@/services/organization.service";

export async function getOrgDepartmentContext(
  organizationId: string,
  t: Translator,
) {
  const orgType = await getOrganizationType(organizationId);
  return {
    orgType,
    availableDepartments: getDepartmentsForOrgType(orgType),
    departmentLabels: getDepartmentLabels(t, orgType),
  };
}

export type OrgDepartmentContext = {
  orgType: Awaited<ReturnType<typeof getOrganizationType>>;
  availableDepartments: GoodsIssueDepartment[];
  departmentLabels: Record<GoodsIssueDepartment, string>;
};
