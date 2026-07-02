"use server";

import { revalidatePath } from "next/cache";

import {
  AuthError,
  OrganizationAccessError,
  requireOrganizationId,
  requireUserId,
} from "@/lib/auth/session";
import { auditInventory, logAudit } from "@/lib/audit/log";
import { getAuditUserContext } from "@/lib/audit/user-context";
import { getGoodsReceiptValidationMessages } from "@/lib/goods-receipts/messages";
import { formatGoodsReceiptValidationErrors } from "@/lib/goods-receipts/format-validation-errors";
import { revalidateAfterInventoryChange } from "@/lib/revalidate/dashboard";
import { prisma } from "@/lib/prisma";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import {
  buildGoodsReceiptFormSchema,
  normalizeGoodsReceiptFormValues,
} from "@/lib/validations/goods-receipt";
import { flattenZodErrors } from "@/lib/validations/product";
import {
  exportAllReceipts,
  createGoodsReceipt,
  createSupplier,
  completeGoodsReceipt,
  deleteGoodsReceipt,
  getGoodsReceiptById,
  getGoodsReceiptFormOptions,
  getGoodsReceiptStats,
  getGoodsReceipts,
  parseGoodsReceiptSearchParams,
  type PaginatedGoodsReceipts,
} from "@/services/goods-receipts.service";
import {
  exportReceiptsToCsv,
  generateExcelTemplate,
  generateImportInvoiceNumber,
  parseExcelImport,
  todayIsoDate,
} from "@/services/excel-import.service";
import { extractInvoiceFromFile } from "@/services/invoice-extraction.service";
import {
  matchInvoiceLines,
  matchSupplierByName,
} from "@/services/product-matching.service";
import type {
  GoodsReceiptFormItem,
  GoodsReceiptStats,
  InvoiceImportPreview,
  ExcelImportPreview,
  MatchedInvoiceLine,
  SerializedGoodsReceipt,
} from "@/types/goods-receipts";
import type { ActionResult } from "@/types/action-result";

const RECEIPT_PATH = "/dashboard/inventory/goods-receipt";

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

export async function fetchGoodsReceiptStatsAction(): Promise<
  ActionResult<GoodsReceiptStats>
> {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getGoodsReceiptStats(organizationId);
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("goodsReceipt.errors.loadFailed"),
    ) as ActionResult<GoodsReceiptStats>;
  }
}

export async function fetchGoodsReceiptsAction(searchParams: {
  page?: string;
  q?: string;
  status?: string;
  source?: string;
  supplier?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: string;
  order?: string;
}): Promise<ActionResult<PaginatedGoodsReceipts>> {
  try {
    const organizationId = await requireOrganizationId();
    const parsed = parseGoodsReceiptSearchParams(searchParams);
    const data = await getGoodsReceipts({ organizationId, ...parsed });
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("goodsReceipt.errors.loadFailed"),
    ) as ActionResult<PaginatedGoodsReceipts>;
  }
}

export async function fetchGoodsReceiptAction(
  receiptId: string,
): Promise<ActionResult<SerializedGoodsReceipt>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const receipt = await getGoodsReceiptById(organizationId, receiptId);
    if (!receipt) {
      return { success: false, error: t("goodsReceipt.errors.notFound") };
    }
    return { success: true, data: receipt };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("goodsReceipt.errors.loadFailed"),
    ) as ActionResult<SerializedGoodsReceipt>;
  }
}

export async function fetchGoodsReceiptFormOptionsAction() {
  try {
    const organizationId = await requireOrganizationId();
    const data = await getGoodsReceiptFormOptions(organizationId);
    return { success: true as const, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("goodsReceipt.errors.loadFailed"));
  }
}

export async function createGoodsReceiptAction(input: {
  supplierId?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  deliveryDate?: string;
  locationId: string;
  notes?: string;
  status: "DRAFT" | "COMPLETED";
  source?: "MANUAL" | "AI_INVOICE" | "EXCEL";
  items: GoodsReceiptFormItem[];
  invoiceFileName?: string;
  newSupplierName?: string;
  newProducts?: Array<{
    tempKey: string;
    name: string;
    sku?: string;
    barcode?: string;
    unit: string;
    purchasePrice: number;
    categoryId: string;
  }>;
  productIdMap?: Record<string, string>;
}): Promise<ActionResult<{ id: string; receiptNumber: string }>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();

    const schema = buildGoodsReceiptFormSchema(
      getGoodsReceiptValidationMessages(t),
    );
    const parsed = schema.safeParse({
      supplierId: input.supplierId,
      invoiceNumber: input.invoiceNumber,
      invoiceDate: input.invoiceDate,
      deliveryDate: input.deliveryDate,
      locationId: input.locationId,
      notes: input.notes,
      status: input.status,
      items: input.items,
    });

    if (!parsed.success) {
      const fieldErrors = flattenZodErrors(parsed.error);
      const validationErrors = formatGoodsReceiptValidationErrors(fieldErrors, t);
      return {
        success: false,
        error:
          validationErrors.join("\n") ||
          t("goodsReceipt.errors.validationFailed"),
        fieldErrors,
        validationErrors,
      };
    }

    const values = normalizeGoodsReceiptFormValues(parsed.data);

    let supplierId = values.supplierId;
    if (!supplierId && input.newSupplierName?.trim()) {
      const supplier = await createSupplier(
        organizationId,
        input.newSupplierName,
      );
      supplierId = supplier.id;
    }

    const result = await createGoodsReceipt({
      organizationId,
      userId,
      supplierId,
      locationId: values.locationId,
      invoiceNumber: values.invoiceNumber,
      invoiceDate: values.invoiceDate,
      deliveryDate: values.deliveryDate,
      notes: values.notes,
      status: values.status,
      source: input.source ?? "MANUAL",
      items: values.items,
      invoiceFileName: input.invoiceFileName,
      newProducts: input.newProducts,
      productIdMap: input.productIdMap,
    });

    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditInventory(
        "GOODS_RECEIPT",
        values.status === "COMPLETED" ? "RECEIVE" : "CREATE",
        "GoodsReceipt",
        result.id,
        result.receiptNumber,
        { locationId: values.locationId, supplierId: supplierId ?? undefined },
      ),
    );

    revalidatePath(RECEIPT_PATH);
    revalidateAfterInventoryChange(organizationId);
    return { success: true, data: result };
  } catch (error) {
    const t = await getTranslator();
    if (error instanceof AuthError || error instanceof OrganizationAccessError) {
      return handleActionError(
        error,
        t("goodsReceipt.errors.createFailed"),
      ) as ActionResult<{ id: string; receiptNumber: string }>;
    }
    if (error instanceof Error) {
      return {
        success: false,
        error: error.message,
        validationErrors: [error.message],
      };
    }
    return handleActionError(
      error,
      t("goodsReceipt.errors.createFailed"),
    ) as ActionResult<{ id: string; receiptNumber: string }>;
  }
}

export async function completeGoodsReceiptAction(
  receiptId: string,
): Promise<ActionResult> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const userId = await requireUserId();
    const existing = await getGoodsReceiptById(organizationId, receiptId);
    await completeGoodsReceipt(organizationId, userId, receiptId);
    const user = await getAuditUserContext();
    await logAudit(
      user.organizationId,
      user.userId,
      user.userName,
      auditInventory(
        "GOODS_RECEIPT",
        "RECEIVE",
        "GoodsReceipt",
        receiptId,
        existing?.receiptNumber ?? receiptId,
        { locationId: existing?.locationId ?? undefined },
      ),
    );
    revalidatePath(RECEIPT_PATH);
    revalidatePath(`${RECEIPT_PATH}/${receiptId}`);
    revalidatePath("/dashboard/products");
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("goodsReceipt.errors.completeFailed"));
  }
}

export async function deleteGoodsReceiptAction(
  receiptId: string,
): Promise<ActionResult> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const existing = await getGoodsReceiptById(organizationId, receiptId);
    await deleteGoodsReceipt(organizationId, receiptId);
    const user = await getAuditUserContext();
    if (existing) {
      await logAudit(
        user.organizationId,
        user.userId,
        user.userName,
        auditInventory(
          "GOODS_RECEIPT",
          "DELETE",
          "GoodsReceipt",
          receiptId,
          existing.receiptNumber,
        ),
      );
    }
    revalidatePath(RECEIPT_PATH);
    return { success: true };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("goodsReceipt.errors.deleteFailed"));
  }
}

export async function createSupplierAction(
  companyName: string,
): Promise<ActionResult<{ id: string; companyName: string }>> {
  try {
    const organizationId = await requireOrganizationId();
    if (!companyName.trim()) {
      return { success: false, error: "Supplier name required" };
    }
    const supplier = await createSupplier(organizationId, companyName);
    return { success: true, data: supplier };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("goodsReceipt.errors.createFailed"),
    ) as ActionResult<{ id: string; companyName: string }>;
  }
}

export async function extractInvoiceAction(
  formData: FormData,
): Promise<ActionResult<InvoiceImportPreview>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const file = formData.get("file") as File | null;

    if (!file) {
      return { success: false, error: t("goodsReceipt.import.noFile") };
    }

    const allowed = ["pdf", "jpg", "jpeg", "png", "heic", "heif"];
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!ext || !allowed.includes(ext)) {
      return { success: false, error: t("goodsReceipt.import.invalidFileType") };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const extracted = await extractInvoiceFromFile(file.name, buffer);
    const lines = await matchInvoiceLines(organizationId, extracted.lines);
    const supplierMatch = await matchSupplierByName(
      organizationId,
      extracted.supplierName,
    );

    const preview: InvoiceImportPreview = {
      extracted,
      lines,
      supplierMatch,
      supplierAction: supplierMatch ? "existing" : "create",
      newSupplierName: extracted.supplierName,
    };

    return { success: true, data: preview };
  } catch (error) {
    const t = await getTranslator();
    const message =
      error instanceof Error && error.message.includes("OPENAI")
        ? t("goodsReceipt.import.aiNotConfigured")
        : t("goodsReceipt.import.extractFailed");
    return handleActionError(error, message) as ActionResult<InvoiceImportPreview>;
  }
}

export async function confirmInvoiceImportAction(input: {
  locationId: string;
  supplierId?: string;
  newSupplierName?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  deliveryDate?: string;
  notes?: string;
  invoiceFileName?: string;
  lines: MatchedInvoiceLine[];
  newProducts?: Array<{
    tempKey: string;
    name: string;
    sku?: string;
    barcode?: string;
    unit: string;
    purchasePrice: number;
    categoryId: string;
  }>;
}): Promise<ActionResult<{ id: string; receiptNumber: string }>> {
  const activeLines = input.lines.filter((l) => l.action !== "skip");
  const items: GoodsReceiptFormItem[] = [];

  for (const line of activeLines) {
    if (line.action === "create") {
      const tempKey = `new-${line.name}-${line.sku ?? ""}`;
      items.push({
        productId: tempKey,
        quantity: line.quantity,
        unit: line.unit ?? "pcs",
        purchasePrice: line.purchasePrice,
        vatRate: line.vatRate ?? 25,
        discount: line.discount ?? 0,
      });
    } else {
      const productId = line.mapToProductId ?? line.matchedProductId;
      if (!productId) continue;
      items.push({
        productId,
        quantity: line.quantity,
        unit: line.unit ?? "pcs",
        purchasePrice: line.purchasePrice,
        vatRate: line.vatRate ?? 25,
        discount: line.discount ?? 0,
      });
    }
  }

  return createGoodsReceiptAction({
    ...input,
    status: "COMPLETED",
    source: "AI_INVOICE",
    items,
    newProducts: input.newProducts?.length ? input.newProducts : undefined,
  });
}

export async function parseExcelImportAction(
  formData: FormData,
): Promise<ActionResult<ExcelImportPreview>> {
  try {
    const t = await getTranslator();
    const organizationId = await requireOrganizationId();
    const file = formData.get("file") as File | null;

    if (!file) {
      return { success: false, error: t("goodsReceipt.import.noFile") };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const data = await parseExcelImport(organizationId, buffer);
    return { success: true, data };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(
      error,
      t("goodsReceipt.import.excelFailed"),
    ) as ActionResult<ExcelImportPreview>;
  }
}

export async function confirmExcelImportAction(input: {
  locationId: string;
  supplierId?: string;
  categoryId: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  deliveryDate?: string;
  notes?: string;
  rows: Array<{
    rowNumber: number;
    productId?: string;
    name: string;
    sku?: string;
    barcode?: string;
    quantity: number;
    unit: string;
    purchasePrice: number;
    vatRate: number;
    discount: number;
  }>;
}): Promise<ActionResult<{ id: string; receiptNumber: string }>> {
  const t = await getTranslator();

  try {
    const organizationId = await requireOrganizationId();

    const validationErrors: string[] = [];

    if (!input.locationId) {
      validationErrors.push(t("goodsReceipt.validation.locationRequired"));
    } else {
      const location = await prisma.storageLocation.findFirst({
        where: { id: input.locationId, organizationId },
        select: { id: true, name: true },
      });
      if (!location) {
        validationErrors.push(
          t("goodsReceipt.import.errors.warehouseNotFound", {
            id: input.locationId,
          }),
        );
      }
    }

    if (input.supplierId) {
      const supplier = await prisma.supplier.findFirst({
        where: { id: input.supplierId, organizationId },
        select: { id: true },
      });
      if (!supplier) {
        validationErrors.push(
          t("goodsReceipt.import.errors.supplierNotFound", {
            id: input.supplierId,
          }),
        );
      }
    }

    if (!input.categoryId) {
      validationErrors.push(t("goodsReceipt.import.errors.categoryRequired"));
    } else {
      const category = await prisma.category.findFirst({
        where: { id: input.categoryId, organizationId },
        select: { id: true },
      });
      if (!category) {
        validationErrors.push(t("goodsReceipt.import.errors.categoryRequired"));
      }
    }

    if (input.rows.length === 0) {
      validationErrors.push(t("goodsReceipt.validation.itemsRequired"));
    }

    if (validationErrors.length > 0) {
      return {
        success: false,
        error: validationErrors.join("\n"),
        validationErrors,
      };
    }

    const invoiceNumber =
      input.invoiceNumber?.trim() ||
      (await generateImportInvoiceNumber(organizationId));
    const today = todayIsoDate();
    const invoiceDate = input.invoiceDate?.trim() || today;
    const deliveryDate = input.deliveryDate?.trim() || today;

    const newProducts = new Map<
      string,
      {
        tempKey: string;
        name: string;
        sku?: string;
        barcode?: string;
        unit: string;
        purchasePrice: number;
        categoryId: string;
      }
    >();
    const items: GoodsReceiptFormItem[] = [];

    for (const row of input.rows) {
      if (row.productId) {
        items.push({
          productId: row.productId,
          quantity: row.quantity,
          unit: row.unit,
          purchasePrice: row.purchasePrice,
          vatRate: row.vatRate,
          discount: row.discount,
        });
        continue;
      }

      const tempKey = `excel-${row.rowNumber}-${slugifyImportKey(row.name)}-${row.sku ?? "nosku"}`;
      if (!newProducts.has(tempKey)) {
        newProducts.set(tempKey, {
          tempKey,
          name: row.name,
          sku: row.sku,
          barcode: row.barcode,
          unit: row.unit,
          purchasePrice: row.purchasePrice,
          categoryId: input.categoryId,
        });
      }

      items.push({
        productId: tempKey,
        quantity: row.quantity,
        unit: row.unit,
        purchasePrice: row.purchasePrice,
        vatRate: row.vatRate,
        discount: row.discount,
      });
    }

    return createGoodsReceiptAction({
      locationId: input.locationId,
      supplierId: input.supplierId,
      invoiceNumber,
      invoiceDate,
      deliveryDate,
      notes: input.notes,
      status: "COMPLETED",
      source: "EXCEL",
      items,
      newProducts: [...newProducts.values()],
    });
  } catch (error) {
    return handleActionError(
      error,
      t("goodsReceipt.errors.createFailed"),
    ) as ActionResult<{ id: string; receiptNumber: string }>;
  }
}

function slugifyImportKey(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 24);
}

export async function downloadExcelTemplateAction(): Promise<
  ActionResult<{ base64: string; fileName: string }>
> {
  try {
    const buffer = generateExcelTemplate();
    return {
      success: true,
      data: {
        base64: buffer.toString("base64"),
        fileName: "goods-receipt-template.xlsx",
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("goodsReceipt.errors.loadFailed")) as ActionResult<{
      base64: string;
      fileName: string;
    }>;
  }
}

export async function exportGoodsReceiptsAction(): Promise<
  ActionResult<{ csv: string; fileName: string }>
> {
  try {
    const organizationId = await requireOrganizationId();
    const receipts = await exportAllReceipts(organizationId);
    const csv = exportReceiptsToCsv(
      receipts.map((r) => ({
        ...r,
        createdAt: new Date(r.createdAt),
      })),
    );
    return {
      success: true,
      data: {
        csv,
        fileName: `goods-receipts-${new Date().toISOString().slice(0, 10)}.csv`,
      },
    };
  } catch (error) {
    const t = await getTranslator();
    return handleActionError(error, t("goodsReceipt.errors.exportFailed")) as ActionResult<{
      csv: string;
      fileName: string;
    }>;
  }
}
