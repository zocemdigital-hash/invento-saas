"use server";

import { revalidatePath } from "next/cache";

import type { ProductImportMode, ProductImportSource } from "@prisma/client";

import {
  AuthError,
  OrganizationAccessError,
  requireOrganizationId,
  requireUserId,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import { extractPriceListFromFile } from "@/services/price-list-extraction.service";
import {
  executeImportBatch,
  extractedProductsToImportRows,
  generateProductImportTemplate,
  getBulkImportFormOptions,
  parseFileToRawRows,
  parsePasteToRawRows,
  rawRowsToImportRows,
  validateImportRows,
} from "@/services/product-bulk-import.service";
import type {
  BulkImportBatchResult,
  BulkImportFormOptions,
  BulkImportPreview,
  BulkImportRow,
} from "@/types/product-import";
import type { ActionResult } from "@/types/action-result";

const PRODUCTS_PATH = "/dashboard/products";

async function getTranslator() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  return createTranslator(dictionary);
}

function handleActionError(error: unknown, fallback: string): ActionResult {
  if (error instanceof AuthError) {
    return { success: false, error: "Unauthorized" };
  }
  if (error instanceof OrganizationAccessError) {
    return { success: false, error: fallback };
  }
  console.error(error);
  return { success: false, error: fallback };
}

export async function downloadProductImportTemplateAction(): Promise<
  ActionResult<{ base64: string; fileName: string }>
> {
  try {
    await requireOrganizationId();
    const buffer = generateProductImportTemplate();
    return {
      success: true,
      data: {
        base64: buffer.toString("base64"),
        fileName: "product-import-template.xlsx",
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("products.bulkImport.errors.generic"),
    ) as ActionResult<{ base64: string; fileName: string }>;
  }
}

export async function fetchBulkImportOptionsAction(): Promise<
  ActionResult<BulkImportFormOptions>
> {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getBulkImportFormOptions(organizationId);
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("products.bulkImport.errors.generic"),
    ) as ActionResult<BulkImportFormOptions>;
  }
}

export async function parseProductFileImportAction(
  formData: FormData,
): Promise<ActionResult<BulkImportPreview>> {
  try {
    const organizationId = await requireOrganizationId();
    const file = formData.get("file") as File | null;
    const defaultCategoryId =
      (formData.get("defaultCategoryId") as string) || undefined;
    const defaultLocationId =
      (formData.get("defaultLocationId") as string) || undefined;

    if (!file?.size) {
      const t = await getTranslator();
      return { success: false, error: t("products.bulkImport.errors.noFile") };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const rawRows = parseFileToRawRows(buffer, file.name);
    const importRows = rawRowsToImportRows(rawRows);

    if (importRows.length === 0) {
      const t = await getTranslator();
      return { success: false, error: t("products.bulkImport.errors.emptyFile") };
    }

    const data = await validateImportRows(
      organizationId,
      importRows,
      defaultCategoryId,
      defaultLocationId,
    );
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("products.bulkImport.errors.parseFailed"),
    ) as ActionResult<BulkImportPreview>;
  }
}

export async function parseProductPasteImportAction(input: {
  text: string;
  defaultCategoryId?: string;
  defaultLocationId?: string;
}): Promise<ActionResult<BulkImportPreview>> {
  try {
    const organizationId = await requireOrganizationId();
    const rawRows = parsePasteToRawRows(input.text);
    const importRows = rawRowsToImportRows(rawRows);

    if (importRows.length === 0) {
      const t = await getTranslator();
      return { success: false, error: t("products.bulkImport.errors.emptyFile") };
    }

    const data = await validateImportRows(
      organizationId,
      importRows,
      input.defaultCategoryId,
      input.defaultLocationId,
    );
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("products.bulkImport.errors.parseFailed"),
    ) as ActionResult<BulkImportPreview>;
  }
}

export async function parseProductAiImportAction(
  formData: FormData,
): Promise<
  ActionResult<BulkImportPreview & { supplierName?: string }>
> {
  try {
    const organizationId = await requireOrganizationId();
    const file = formData.get("file") as File | null;
    const defaultCategoryId =
      (formData.get("defaultCategoryId") as string) || undefined;
    const defaultLocationId =
      (formData.get("defaultLocationId") as string) || undefined;

    if (!file?.size) {
      const t = await getTranslator();
      return { success: false, error: t("products.bulkImport.errors.noFile") };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const extracted = await extractPriceListFromFile(file.name, buffer);
    const importRows = extractedProductsToImportRows(extracted.products);

    if (importRows.length === 0) {
      const t = await getTranslator();
      return {
        success: false,
        error: t("products.bulkImport.errors.noProductsFound"),
      };
    }

    const preview = await validateImportRows(
      organizationId,
      importRows,
      defaultCategoryId,
      defaultLocationId,
    );

    return {
      success: true,
      data: { ...preview, supplierName: extracted.supplierName },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("products.bulkImport.errors.aiFailed"),
    ) as ActionResult<BulkImportPreview & { supplierName?: string }>;
  }
}

export async function revalidateProductImportRowsAction(input: {
  rows: BulkImportRow[];
  defaultCategoryId?: string;
  defaultLocationId?: string;
}): Promise<ActionResult<BulkImportPreview>> {
  try {
    const organizationId = await requireOrganizationId();
    const stripped = input.rows.map(
      ({
        rowId: _rowId,
        status: _status,
        errors: _errors,
        warnings: _warnings,
        existingProductId: _existingProductId,
        existingProductName: _existingProductName,
        ...rest
      }) => rest,
    );
    const data = await validateImportRows(
      organizationId,
      stripped,
      input.defaultCategoryId,
      input.defaultLocationId,
    );
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("products.bulkImport.errors.generic"),
    ) as ActionResult<BulkImportPreview>;
  }
}

export async function confirmProductImportAction(input: {
  rows: BulkImportRow[];
  mode: ProductImportMode;
  source: ProductImportSource;
  fileName?: string;
  historyId?: string;
  batchIndex: number;
  totalBatches: number;
  totalRows: number;
  isFinalBatch: boolean;
}): Promise<ActionResult<BulkImportBatchResult>> {
  try {
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();

    const validRows = input.rows.filter((r) => r.errors.length === 0);
    const data = await executeImportBatch(
      organizationId,
      userId,
      validRows,
      input.mode,
      input.historyId ?? null,
      {
        source: input.source,
        fileName: input.fileName,
        totalRows: input.totalRows,
        isFinalBatch: input.isFinalBatch,
      },
    );

    if (input.isFinalBatch) {
      revalidatePath(PRODUCTS_PATH);
      revalidatePath(`${PRODUCTS_PATH}/import`);
    }

    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("products.bulkImport.errors.importFailed"),
    ) as ActionResult<BulkImportBatchResult>;
  }
}
