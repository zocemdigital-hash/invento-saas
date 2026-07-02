"use server";

import { revalidatePath } from "next/cache";

import {
  requireOrganizationId,
  requireOwnerProfile,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from "@/services/categories.service";
import { updateEmailNotifications } from "@/services/organization.service";
import {
  ensureDefaultCatalogSettings,
  getOrganizationSettings,
  updateCurrencySettings,
  updateGeneralSettings,
  updateOrganizationDetails,
} from "@/services/organization.service";
import {
  createTaxRate,
  deleteTaxRate,
  listTaxRates,
  updateTaxRate,
} from "@/services/tax-rates.service";
import {
  createUnit,
  deleteUnit,
  listUnits,
  updateUnit,
} from "@/services/units.service";
import {
  createWarehouse,
  deleteWarehouse,
  listWarehouses,
  updateWarehouse,
} from "@/services/warehouses.service";
import type { ActionResult } from "@/types/action-result";

async function getTranslator() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  return createTranslator(dictionary);
}

export async function getSettingsDataAction(): Promise<
  ActionResult<{
    organization: Awaited<ReturnType<typeof getOrganizationSettings>>;
    categories: Awaited<ReturnType<typeof listCategories>>;
    warehouses: Awaited<ReturnType<typeof listWarehouses>>;
    units: Awaited<ReturnType<typeof listUnits>>;
    taxRates: Awaited<ReturnType<typeof listTaxRates>>;
  }>
> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await ensureDefaultCatalogSettings(organizationId);

    const [organization, categories, warehouses, units, taxRates] =
      await Promise.all([
        getOrganizationSettings(organizationId),
        listCategories(organizationId),
        listWarehouses(organizationId),
        listUnits(organizationId),
        listTaxRates(organizationId),
      ]);

    return {
      success: true,
      data: { organization, categories, warehouses, units, taxRates },
    };
  } catch (error) {
    const t = await getTranslator();
    return {
      success: false,
      error: error instanceof Error ? error.message : t("settings.errors.loadFailed"),
    };
  }
}

export async function updateGeneralSettingsAction(data: {
  defaultLocale: string;
  dateFormat: string;
  timeFormat: string;
  timezone: string;
}): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await updateGeneralSettings(organizationId, data);
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return {
      success: false,
      error: error instanceof Error ? error.message : t("settings.errors.saveFailed"),
    };
  }
}

export async function updateOrganizationDetailsAction(data: {
  name: string;
  address?: string;
  phone?: string;
  email?: string;
  vatId?: string;
}): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await updateOrganizationDetails(organizationId, data);
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return {
      success: false,
      error: error instanceof Error ? error.message : t("settings.errors.saveFailed"),
    };
  }
}

export async function updateCurrencySettingsAction(
  defaultCurrency: string,
): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await updateCurrencySettings(organizationId, defaultCurrency);
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return {
      success: false,
      error: error instanceof Error ? error.message : t("settings.errors.saveFailed"),
    };
  }
}

export async function updateEmailNotificationsAction(
  enabled: boolean,
): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await updateEmailNotifications(organizationId, enabled);
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return {
      success: false,
      error: error instanceof Error ? error.message : t("settings.errors.saveFailed"),
    };
  }
}

export async function createCategoryAction(data: {
  name: string;
  description?: string;
}): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await createCategory(organizationId, data);
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create category",
    };
  }
}

export async function updateCategoryAction(
  categoryId: string,
  data: { name: string; description?: string },
): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await updateCategory(organizationId, categoryId, data);
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update category",
    };
  }
}

export async function deleteCategoryAction(categoryId: string): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await deleteCategory(organizationId, categoryId);
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete category",
    };
  }
}

export async function createWarehouseAction(data: {
  name: string;
  description?: string;
}): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await createWarehouse(organizationId, data);
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create warehouse",
    };
  }
}

export async function updateWarehouseAction(
  warehouseId: string,
  data: { name: string; description?: string },
): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await updateWarehouse(organizationId, warehouseId, data);
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update warehouse",
    };
  }
}

export async function deleteWarehouseAction(warehouseId: string): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await deleteWarehouse(organizationId, warehouseId);
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete warehouse",
    };
  }
}

export async function createUnitAction(data: {
  name: string;
  abbreviation: string;
  isDefault?: boolean;
}): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await createUnit(organizationId, data);
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create unit",
    };
  }
}

export async function updateUnitAction(
  unitId: string,
  data: { name: string; abbreviation: string; isDefault?: boolean },
): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await updateUnit(organizationId, unitId, data);
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update unit",
    };
  }
}

export async function deleteUnitAction(unitId: string): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await deleteUnit(organizationId, unitId);
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete unit",
    };
  }
}

export async function createTaxRateAction(data: {
  name: string;
  rate: number;
  isDefault?: boolean;
}): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await createTaxRate(organizationId, data);
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create tax rate",
    };
  }
}

export async function updateTaxRateAction(
  taxRateId: string,
  data: { name: string; rate: number; isDefault?: boolean },
): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await updateTaxRate(organizationId, taxRateId, data);
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update tax rate",
    };
  }
}

export async function deleteTaxRateAction(taxRateId: string): Promise<ActionResult> {
  try {
    await requireOwnerProfile();
    const organizationId = await requireOrganizationId();
    await deleteTaxRate(organizationId, taxRateId);
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete tax rate",
    };
  }
}
