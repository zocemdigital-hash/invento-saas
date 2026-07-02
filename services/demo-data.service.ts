import {
  AuditActionType,
  AuditModule,
  GoodsIssueStatus,
  GoodsReceiptStatus,
  OrganizationType,
  Prisma,
  PurchaseOrderStatus,
  StockAdjustmentReason,
  StockAdjustmentStatus,
  StockCountStatus,
  StockTransferStatus,
  TransactionType,
} from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { buildSupplierLogoPlaceholder } from "@/types/suppliers";

import {
  buildRestaurantProductCatalog,
  RESTAURANT_CATEGORIES,
  RESTAURANT_CATEGORY_CODES,
  RESTAURANT_DEMO_TARGETS,
  RESTAURANT_SUPPLIERS,
  RESTAURANT_WAREHOUSES,
} from "./demo-data/restaurant-catalog";
import { getDepartmentsForOrgType } from "@/lib/business-profile/departments";

import {
  buildDemoProductCatalogForOrgType,
  CATEGORY_CODES,
  DEMO_SUPPLIERS,
  getDemoProfileForOrgType,
  type DemoWarehouse,
  DEMO_WAREHOUSES,
} from "./demo-data/catalog";
import {
  DEMO_EMPLOYEES,
  formatDocNumber,
  generateBarcode,
  generateSku,
  lineTotal,
  pickRandom,
  pickRandomMany,
  randomDateWithinDays,
  randomFloat,
  randomInt,
} from "./demo-data/helpers";

export class DemoDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DemoDataError";
  }
}

export async function hasDemoData(organizationId: string): Promise<boolean> {
  if (await isInventoryEmpty(organizationId)) {
    return false;
  }

  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { demoDataLoadedAt: true },
  });
  if (org?.demoDataLoadedAt) return true;
  const demoProducts = await prisma.product.count({
    where: { organizationId, isDemo: true },
  });
  return demoProducts > 0;
}

export async function isInventoryEmpty(organizationId: string): Promise<boolean> {
  const [productCount, supplierCount, locationCount] = await Promise.all([
    prisma.product.count({ where: { organizationId } }),
    prisma.supplier.count({ where: { organizationId, deletedAt: null } }),
    prisma.storageLocation.count({ where: { organizationId } }),
  ]);
  return productCount === 0 && supplierCount === 0 && locationCount === 0;
}

const DEMO_MIN_PRODUCTS = 50;
const DEMO_MIN_SUPPLIERS = 10;

export async function isDemoDatasetIncomplete(
  organizationId: string,
): Promise<boolean> {
  const [products, suppliers, purchaseOrders, receipts, issues] =
    await Promise.all([
      prisma.product.count({ where: { organizationId } }),
      prisma.supplier.count({ where: { organizationId, deletedAt: null } }),
      prisma.purchaseOrder.count({ where: { organizationId } }),
      prisma.goodsReceipt.count({ where: { organizationId } }),
      prisma.goodsIssue.count({ where: { organizationId } }),
    ]);

  return (
    products < DEMO_MIN_PRODUCTS ||
    suppliers < DEMO_MIN_SUPPLIERS ||
    purchaseOrders === 0 ||
    receipts === 0 ||
    issues === 0
  );
}

async function isLikelyDemoTenant(organizationId: string): Promise<boolean> {
  if (isDevelopmentSeedEnabled()) return true;

  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { demoDataLoadedAt: true, name: true, email: true },
  });

  if (!org) return false;
  if (org.demoDataLoadedAt) return true;

  const hint = `${org.name} ${org.email ?? ""}`.toLowerCase();
  return hint.includes("demo");
}

function isDevelopmentSeedEnabled(): boolean {
  return (
    process.env.NODE_ENV === "development" ||
    process.env.ENABLE_DEMO_AUTO_SEED === "true"
  );
}

export async function ensureDemoDataIfNeeded(params: {
  organizationId: string;
  userId: string;
  userName: string;
}): Promise<{ loaded: boolean; productsCreated?: number }> {
  const empty = await isInventoryEmpty(params.organizationId);

  if (!empty) {
    const likelyDemo = await isLikelyDemoTenant(params.organizationId);
    if (!likelyDemo || !(await isDemoDatasetIncomplete(params.organizationId))) {
      return { loaded: false };
    }
    await resetInventoryData(params.organizationId);
  } else {
    await prisma.organization.update({
      where: { id: params.organizationId },
      data: { demoDataLoadedAt: null },
    });
  }

  const result = await loadDemoData(params);
  return { loaded: true, productsCreated: result.productsCreated };
}

/** @deprecated Use ensureDemoDataIfNeeded */
export async function ensureDemoDataIfEmpty(params: {
  organizationId: string;
  userId: string;
  userName: string;
}): Promise<{ loaded: boolean; productsCreated?: number }> {
  return ensureDemoDataIfNeeded(params);
}

interface DemoSeedContext {
  organizationId: string;
  orgType: OrganizationType;
  userId: string;
  userName: string;
  targets: DemoSeedTargets;
  categoryIds: Record<string, string>;
  warehouseIds: Record<string, string>;
  supplierIds: Record<string, string>;
  products: Array<{
    id: string;
    name: string;
    locationId: string;
    supplierId: string | null;
    unit: string;
    purchasePrice: number;
    currentStock: number;
    minimumStock: number;
  }>;
}

type DemoSeedTargets = {
  purchaseOrders: number;
  goodsReceipts: number;
  goodsIssues: number;
  stockTransfers: number;
  stockCounts: number;
  adjustments: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  auditLogDays: number;
  bulkAuditTarget: number;
};

function getDemoTargets(orgType: OrganizationType): DemoSeedTargets {
  if (orgType === OrganizationType.RESTAURANT) {
    return RESTAURANT_DEMO_TARGETS;
  }
  return {
    purchaseOrders: 25,
    goodsReceipts: 40,
    goodsIssues: 120,
    stockTransfers: 50,
    stockCounts: 10,
    adjustments: 25,
    lowStockProducts: 15,
    outOfStockProducts: 5,
    auditLogDays: 180,
    bulkAuditTarget: 1000,
  };
}

async function seedFoundation(
  organizationId: string,
  orgType: OrganizationType,
): Promise<Omit<DemoSeedContext, "products" | "userId" | "userName" | "targets">> {
  const categoryIds: Record<string, string> = {};
  const warehouseIds: Record<string, string> = {};
  const supplierIds: Record<string, string> = {};

  if (orgType === OrganizationType.RESTAURANT) {
    for (const name of RESTAURANT_CATEGORIES) {
      const row = await prisma.category.create({
        data: {
          organizationId,
          name,
          description: `${name} products for restaurant operations`,
          isDemo: true,
        },
      });
      categoryIds[name] = row.id;
    }
    for (const name of RESTAURANT_WAREHOUSES) {
      const row = await prisma.storageLocation.create({
        data: {
          organizationId,
          name,
          description: `${name} — demo warehouse`,
          isDemo: true,
        },
      });
      warehouseIds[name] = row.id;
    }
    for (const companyName of RESTAURANT_SUPPLIERS) {
      const logoUrl = buildSupplierLogoPlaceholder(companyName);
      const row = await prisma.supplier.create({
        data: {
          organizationId,
          companyName,
          contactName: `${companyName.split(" ")[0]} Sales`,
          email: `orders@${companyName.toLowerCase().replace(/[^a-z0-9]/g, "")}.hr`,
          phone: `+385 1 ${randomInt(100, 999)} ${randomInt(1000, 9999)}`,
          city: pickRandom(["Zagreb", "Split", "Dubrovnik", "Rijeka", "Osijek"]),
          country: "Croatia",
          paymentTerms: pickRandom(["Net 14", "Net 21", "Net 30"]),
          currency: "EUR",
          logoUrl,
          logoThumbnailUrl: logoUrl,
          isActive: true,
          isDemo: true,
        },
      });
      supplierIds[companyName] = row.id;
    }
    return { organizationId, orgType, categoryIds, warehouseIds, supplierIds };
  }

  const profile = getDemoProfileForOrgType(orgType);
  for (const name of profile.categories) {
    const row = await prisma.category.create({
      data: {
        organizationId,
        name,
        description: `${name} products for ${profile.operationsLabel}`,
        isDemo: true,
      },
    });
    categoryIds[name] = row.id;
  }

  for (const name of profile.warehouses) {
    const row = await prisma.storageLocation.create({
      data: {
        organizationId,
        name,
        description: `${name} — demo warehouse`,
        isDemo: true,
      },
    });
    warehouseIds[name] = row.id;
  }

  for (const companyName of DEMO_SUPPLIERS) {
    const logoUrl = buildSupplierLogoPlaceholder(companyName);
    const row = await prisma.supplier.create({
      data: {
        organizationId,
        companyName,
        contactName: `${companyName.split(" ")[0]} Sales`,
        email: `orders@${companyName.toLowerCase().replace(/[^a-z0-9]/g, "")}.hr`,
        phone: `+385 1 ${randomInt(100, 999)} ${randomInt(1000, 9999)}`,
        city: pickRandom(["Zagreb", "Split", "Dubrovnik", "Rijeka", "Osijek"]),
        country: "Croatia",
        paymentTerms: pickRandom(["Net 14", "Net 21", "Net 30"]),
        currency: "EUR",
        logoUrl,
        logoThumbnailUrl: logoUrl,
        isActive: true,
        isDemo: true,
      },
    });
    supplierIds[companyName] = row.id;
  }

  return { organizationId, orgType, categoryIds, warehouseIds, supplierIds };
}

function resolveDemoWarehouseId(
  templateWarehouse: string,
  profile: ReturnType<typeof getDemoProfileForOrgType>,
  warehouseIds: Record<string, string>,
): string {
  if (warehouseIds[templateWarehouse]) {
    return warehouseIds[templateWarehouse]!;
  }
  const index = DEMO_WAREHOUSES.indexOf(templateWarehouse as DemoWarehouse);
  const mapped =
    profile.warehouses[
      index >= 0 ? index % profile.warehouses.length : 0
    ]!;
  return warehouseIds[mapped]!;
}

async function seedProducts(
  ctx: Omit<DemoSeedContext, "products">,
): Promise<DemoSeedContext["products"]> {
  const supplierList = Object.values(ctx.supplierIds);
  const products: DemoSeedContext["products"] = [];

  if (ctx.orgType === OrganizationType.RESTAURANT) {
    const catalog = buildRestaurantProductCatalog();
    for (let i = 0; i < catalog.length; i++) {
      const template = catalog[i]!;
      const categoryCode = RESTAURANT_CATEGORY_CODES[template.category];
      const row = await prisma.product.create({
        data: {
          organizationId: ctx.organizationId,
          categoryId: ctx.categoryIds[template.category]!,
          supplierId: pickRandom(supplierList),
          preferredSupplierId: pickRandom(supplierList),
          locationId: ctx.warehouseIds[template.warehouse]!,
          name: template.name,
          sku: generateSku(categoryCode, i + 1),
          barcode: generateBarcode(i + 1),
          unit: template.unit,
          purchasePrice: template.purchasePrice,
          sellingPrice: template.sellingPrice,
          minimumStock: template.minimumStock,
          reorderQuantity: Math.round(template.minimumStock * 1.5),
          currentStock: template.currentStock,
          vatRate: pickRandom([5, 13, 25]),
          isDemo: true,
        },
      });
      products.push({
        id: row.id,
        name: row.name,
        locationId: row.locationId,
        supplierId: row.supplierId,
        unit: row.unit,
        purchasePrice: Number(row.purchasePrice),
        currentStock: Number(row.currentStock),
        minimumStock: Number(row.minimumStock),
      });
    }
  } else {
    const profile = getDemoProfileForOrgType(ctx.orgType);
    const catalog = buildDemoProductCatalogForOrgType(ctx.orgType);
    for (let i = 0; i < catalog.length; i++) {
      const template = catalog[i]!;
      const categoryCode =
        CATEGORY_CODES[template.category as keyof typeof CATEGORY_CODES];
      const minimumStock = randomFloat(5, 40, 0);
      let currentStock = randomFloat(minimumStock + 10, minimumStock + 120, 0);

      const row = await prisma.product.create({
        data: {
          organizationId: ctx.organizationId,
          categoryId: ctx.categoryIds[template.category]!,
          supplierId: pickRandom(supplierList),
          preferredSupplierId: pickRandom(supplierList),
          locationId: resolveDemoWarehouseId(
            template.warehouse,
            profile,
            ctx.warehouseIds,
          ),
          name: template.name,
          sku: generateSku(categoryCode, i + 1),
          barcode: generateBarcode(i + 1),
          unit: template.unit,
          purchasePrice: template.purchasePrice,
          sellingPrice: template.sellingPrice,
          minimumStock,
          reorderQuantity: Math.round(minimumStock * 1.5),
          currentStock,
          vatRate: pickRandom([5, 13, 25]),
          isDemo: true,
        },
      });

      products.push({
        id: row.id,
        name: row.name,
        locationId: row.locationId,
        supplierId: row.supplierId,
        unit: row.unit,
        purchasePrice: Number(row.purchasePrice),
        currentStock: Number(row.currentStock),
        minimumStock: Number(row.minimumStock),
      });
    }
  }

  const outOfStock = pickRandomMany(products, ctx.targets.outOfStockProducts);
  for (const p of outOfStock) {
    await prisma.product.update({
      where: { id: p.id },
      data: { currentStock: 0 },
    });
    p.currentStock = 0;
  }

  const lowStockCandidates = products.filter((p) => p.currentStock > 0);
  const lowStock = pickRandomMany(lowStockCandidates, ctx.targets.lowStockProducts);
  for (const p of lowStock) {
    const stock = randomFloat(0.5, p.minimumStock - 0.5, 1);
    await prisma.product.update({
      where: { id: p.id },
      data: { currentStock: Math.max(0, stock) },
    });
    p.currentStock = Math.max(0, stock);
  }

  return products;
}

async function createDemoAuditLog(
  ctx: DemoSeedContext,
  entry: {
    module: AuditModule;
    action: AuditActionType;
    entityType: string;
    entityId: string;
    entityLabel: string;
    createdAt: Date;
    productId?: string;
    supplierId?: string;
    locationId?: string;
  },
) {
  await prisma.auditLog.create({
    data: {
      organizationId: ctx.organizationId,
      userId: ctx.userId,
      userName: ctx.userName,
      module: entry.module,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      entityLabel: entry.entityLabel,
      productId: entry.productId ?? null,
      supplierId: entry.supplierId ?? null,
      locationId: entry.locationId ?? null,
      createdAt: entry.createdAt,
      isDemo: true,
    },
  });
}

async function seedPurchaseOrders(ctx: DemoSeedContext) {
  const statuses: PurchaseOrderStatus[] = [
    ...Array(5).fill("DRAFT"),
    ...Array(8).fill("SENT"),
    ...Array(9).fill("RECEIVED"),
    ...Array(3).fill("CANCELLED"),
  ] as PurchaseOrderStatus[];

  for (let i = 0; i < ctx.targets.purchaseOrders; i++) {
    const createdAt = randomDateWithinDays(ctx.targets.auditLogDays);
    const status = statuses[i]!;
    const supplierId = pickRandom(Object.values(ctx.supplierIds));
    const locationId = pickRandom(Object.values(ctx.warehouseIds));
    const lineProducts = pickRandomMany(ctx.products, randomInt(2, 6));
    let subtotal = 0;

    const itemsData = lineProducts.map((p) => {
      const qty = randomInt(5, 80);
      const price = p.purchasePrice;
      const total = lineTotal(qty, price);
      subtotal += total;
      return {
        productId: p.id,
        quantityOrdered: qty,
        quantityReceived: status === "RECEIVED" ? qty : status === "SENT" ? randomInt(0, qty) : 0,
        unit: p.unit,
        purchasePrice: price,
        vatRate: 25,
        discount: 0,
        lineTotal: total,
      };
    });

    const vatTotal = Math.round(subtotal * 0.25 * 100) / 100;
    const order = await prisma.purchaseOrder.create({
      data: {
        organizationId: ctx.organizationId,
        supplierId,
        locationId,
        orderNumber: formatDocNumber("PO", i + 1, createdAt),
        referenceNumber: `REF-${randomInt(10000, 99999)}`,
        expectedDeliveryDate: new Date(createdAt.getTime() + 7 * 86400000),
        status,
        subtotal,
        vatTotal,
        grandTotal: subtotal + vatTotal,
        sentAt: status !== "DRAFT" ? createdAt : null,
        receivedAt: status === "RECEIVED" ? new Date(createdAt.getTime() + 5 * 86400000) : null,
        cancelledAt: status === "CANCELLED" ? createdAt : null,
        createdBy: ctx.userId,
        createdAt,
        updatedAt: createdAt,
        isDemo: true,
        items: { create: itemsData },
      },
    });

    await createDemoAuditLog(ctx, {
      module: AuditModule.PURCHASE_ORDER,
      action: AuditActionType.CREATE,
      entityType: "PurchaseOrder",
      entityId: order.id,
      entityLabel: order.orderNumber,
      createdAt,
      supplierId,
      locationId,
    });
  }
}

async function seedGoodsReceipts(ctx: DemoSeedContext) {
  for (let i = 0; i < ctx.targets.goodsReceipts; i++) {
    const createdAt = randomDateWithinDays(ctx.targets.auditLogDays);
    const status = i < Math.floor(ctx.targets.goodsReceipts * 0.85) ? GoodsReceiptStatus.COMPLETED : pickRandom([
      GoodsReceiptStatus.DRAFT,
      GoodsReceiptStatus.PENDING,
      GoodsReceiptStatus.CANCELLED,
    ]);
    const supplierId = pickRandom(Object.values(ctx.supplierIds));
    const locationId = pickRandom(Object.values(ctx.warehouseIds));
    const lineProducts = pickRandomMany(ctx.products, randomInt(2, 8));
    let subtotal = 0;

    const itemsData = lineProducts.map((p) => {
      const qty = randomInt(5, 60);
      const price = p.purchasePrice;
      const total = lineTotal(qty, price);
      subtotal += total;
      return { product: p, qty, price, total };
    });

    const vatTotal = Math.round(subtotal * 0.25 * 100) / 100;
    const receipt = await prisma.goodsReceipt.create({
      data: {
        organizationId: ctx.organizationId,
        supplierId,
        locationId,
        receiptNumber: formatDocNumber("GR", i + 1, createdAt),
        invoiceNumber: `INV-${randomInt(100000, 999999)}`,
        invoiceDate: createdAt,
        deliveryDate: createdAt,
        status,
        subtotal,
        vatTotal,
        grandTotal: subtotal + vatTotal,
        notes: pickRandom([
          "Weekly delivery — demo receipt",
          "Urgent restock order",
          "Monthly supplier invoice",
          "Bar beverages delivery",
          "Kitchen dry goods shipment",
        ]),
        createdBy: ctx.userId,
        createdAt,
        updatedAt: createdAt,
        isDemo: true,
        items: {
          create: itemsData.map(({ product, qty, price, total }) => ({
            productId: product.id,
            quantity: qty,
            unit: product.unit,
            purchasePrice: price,
            vatRate: 25,
            discount: 0,
            lineTotal: total,
          })),
        },
      },
    });

    if (status === GoodsReceiptStatus.COMPLETED) {
      for (const { product, qty } of itemsData) {
        await prisma.inventoryTransaction.create({
          data: {
            productId: product.id,
            userId: ctx.userId,
            locationId,
            goodsReceiptId: receipt.id,
            type: TransactionType.IN,
            quantity: qty,
            quantityIn: qty,
            quantityOut: null,
            balanceAfter: product.currentStock,
            referenceNumber: receipt.receiptNumber,
            note: "Demo goods receipt",
            createdAt,
            isDemo: true,
          },
        });
      }
      await createDemoAuditLog(ctx, {
        module: AuditModule.GOODS_RECEIPT,
        action: AuditActionType.COMPLETE,
        entityType: "GoodsReceipt",
        entityId: receipt.id,
        entityLabel: receipt.receiptNumber,
        createdAt,
        supplierId,
        locationId,
      });
    }
  }
}

async function seedGoodsIssues(ctx: DemoSeedContext) {
  const departments = getDepartmentsForOrgType(ctx.orgType);
  for (let i = 0; i < ctx.targets.goodsIssues; i++) {
    const createdAt = randomDateWithinDays(ctx.targets.auditLogDays);
    const issueDate = new Date(createdAt);
    issueDate.setHours(0, 0, 0, 0);
    const status = i < Math.floor(ctx.targets.goodsIssues * 0.875) ? GoodsIssueStatus.COMPLETED : pickRandom([
      GoodsIssueStatus.DRAFT,
      GoodsIssueStatus.PENDING,
      GoodsIssueStatus.CANCELLED,
    ]);
    const lineProducts = pickRandomMany(ctx.products, randomInt(1, 5));
    let grandTotal = 0;

    const itemsData = lineProducts.map((p) => {
      const qty = randomFloat(1, 25, 1);
      const total = lineTotal(qty, p.purchasePrice);
      grandTotal += total;
      return { product: p, qty, total };
    });

    const issue = await prisma.goodsIssue.create({
      data: {
        organizationId: ctx.organizationId,
        issueNumber: formatDocNumber("GI", i + 1, createdAt),
        department: pickRandom(departments),
        employeeName: pickRandom(DEMO_EMPLOYEES),
        issueDate,
        status,
        grandTotal,
        createdBy: ctx.userId,
        createdAt,
        updatedAt: createdAt,
        isDemo: true,
        items: {
          create: itemsData.map(({ product, qty, total }) => ({
            productId: product.id,
            quantity: qty,
            unit: product.unit,
            costPrice: product.purchasePrice,
            lineTotal: total,
            stockBefore: product.currentStock,
          })),
        },
      },
    });

    if (status === GoodsIssueStatus.COMPLETED) {
      for (const { product, qty } of itemsData) {
        await prisma.inventoryTransaction.create({
          data: {
            productId: product.id,
            userId: ctx.userId,
            locationId: product.locationId,
            goodsIssueId: issue.id,
            type: TransactionType.OUT,
            quantity: qty,
            quantityIn: null,
            quantityOut: qty,
            balanceAfter: product.currentStock,
            referenceNumber: issue.issueNumber,
            note: "Demo goods issue",
            createdAt,
            isDemo: true,
          },
        });
      }
      await createDemoAuditLog(ctx, {
        module: AuditModule.GOODS_ISSUE,
        action: AuditActionType.COMPLETE,
        entityType: "GoodsIssue",
        entityId: issue.id,
        entityLabel: issue.issueNumber,
        createdAt,
      });
    }
  }
}

async function seedStockTransfers(ctx: DemoSeedContext) {
  const warehouseList = Object.values(ctx.warehouseIds);
  for (let i = 0; i < ctx.targets.stockTransfers; i++) {
    const createdAt = randomDateWithinDays(ctx.targets.auditLogDays);
    const sourceId = pickRandom(warehouseList);
    let destId = pickRandom(warehouseList);
    while (destId === sourceId) destId = pickRandom(warehouseList);

    const status = i < Math.floor(ctx.targets.stockTransfers * 0.75) ? StockTransferStatus.RECEIVED : pickRandom([
      StockTransferStatus.DRAFT,
      StockTransferStatus.SENT,
      StockTransferStatus.CANCELLED,
    ]);

    const lineProducts = pickRandomMany(
      ctx.products.filter((p) => p.locationId === sourceId).length > 0
        ? ctx.products.filter((p) => p.locationId === sourceId)
        : ctx.products,
      randomInt(1, 4),
    );

    const transfer = await prisma.stockTransfer.create({
      data: {
        organizationId: ctx.organizationId,
        transferNumber: formatDocNumber("TR", i + 1, createdAt),
        sourceLocationId: sourceId,
        destinationLocationId: destId,
        status,
        sentAt: status !== StockTransferStatus.DRAFT ? createdAt : null,
        receivedAt: status === StockTransferStatus.RECEIVED ? new Date(createdAt.getTime() + 86400000) : null,
        createdBy: ctx.userId,
        createdAt,
        updatedAt: createdAt,
        isDemo: true,
        items: {
          create: lineProducts.map((p) => ({
            productId: p.id,
            quantity: randomInt(2, 30),
            unit: p.unit,
            costPrice: p.purchasePrice,
          })),
        },
      },
    });

    if (status === StockTransferStatus.RECEIVED) {
      await createDemoAuditLog(ctx, {
        module: AuditModule.STOCK_TRANSFER,
        action: AuditActionType.TRANSFER,
        entityType: "StockTransfer",
        entityId: transfer.id,
        entityLabel: transfer.transferNumber,
        createdAt,
        locationId: destId,
      });
    }
  }
}

async function seedStockAdjustments(ctx: DemoSeedContext) {
  const reasons = [
    StockAdjustmentReason.DAMAGE,
    StockAdjustmentReason.EXPIRED,
    StockAdjustmentReason.THEFT,
    StockAdjustmentReason.MANUAL_CORRECTION,
    StockAdjustmentReason.INVENTORY_DIFFERENCE,
  ];
  for (let i = 0; i < ctx.targets.adjustments; i++) {
    const createdAt = randomDateWithinDays(ctx.targets.auditLogDays);
    const locationId = pickRandom(Object.values(ctx.warehouseIds));
    const status = i < Math.floor(ctx.targets.adjustments * 0.8) ? StockAdjustmentStatus.COMPLETED : StockAdjustmentStatus.DRAFT;
    const lineProducts = pickRandomMany(ctx.products, randomInt(1, 3));
    let grandTotal = 0;

    const itemsData = lineProducts.map((p) => {
      const change = randomInt(-15, 15) || -3;
      const total = lineTotal(Math.abs(change), p.purchasePrice);
      grandTotal += total;
      return { product: p, change, total };
    });

    const adjustment = await prisma.stockAdjustment.create({
      data: {
        organizationId: ctx.organizationId,
        locationId,
        adjustmentNumber: formatDocNumber("ADJ", i + 1, createdAt),
        reason: pickRandom(reasons),
        status,
        employeeName: pickRandom(DEMO_EMPLOYEES),
        grandTotal,
        createdBy: ctx.userId,
        createdAt,
        updatedAt: createdAt,
        isDemo: true,
        items: {
          create: itemsData.map(({ product, change, total }) => ({
            productId: product.id,
            quantityChange: change,
            quantityBefore: product.currentStock,
            unit: product.unit,
            costPrice: product.purchasePrice,
            lineTotal: total,
          })),
        },
      },
    });

    if (status === StockAdjustmentStatus.COMPLETED) {
      await createDemoAuditLog(ctx, {
        module: AuditModule.STOCK_ADJUSTMENT,
        action: AuditActionType.ADJUST,
        entityType: "StockAdjustment",
        entityId: adjustment.id,
        entityLabel: adjustment.adjustmentNumber,
        createdAt,
        locationId,
      });
    }
  }
}

async function seedStockCounts(ctx: DemoSeedContext) {
  for (let i = 0; i < ctx.targets.stockCounts; i++) {
    const createdAt = randomDateWithinDays(ctx.targets.auditLogDays);
    const locationId = pickRandom(Object.values(ctx.warehouseIds));
    const status = StockCountStatus.COMPLETED;

    const locationProducts = ctx.products.filter((p) => p.locationId === locationId);
    const countProducts = locationProducts.length > 0
      ? locationProducts.slice(0, Math.min(30, locationProducts.length))
      : pickRandomMany(ctx.products, 20);

    let totalVariance = 0;
    const itemsData = countProducts.map((p) => {
      const expected = p.currentStock;
      let counted = expected;
      if (Math.random() < 0.35) {
        counted = expected + randomInt(-8, 8);
      }
      const diff = counted - expected;
      const variance = Math.round(diff * p.purchasePrice * 100) / 100;
      totalVariance += variance;
      return {
        productId: p.id,
        expectedQuantity: expected,
        countedQuantity: counted,
        difference: diff,
        unit: p.unit,
        costPrice: p.purchasePrice,
        varianceValue: variance,
      };
    });

    const count = await prisma.stockCount.create({
      data: {
        organizationId: ctx.organizationId,
        locationId,
        countNumber: formatDocNumber("SC", i + 1, createdAt),
        status,
        employeeName: pickRandom(DEMO_EMPLOYEES),
        notes: "Completed monthly inventory — demo session",
        employeeSignature: pickRandom(DEMO_EMPLOYEES),
        totalVarianceValue: totalVariance,
        completedAt: createdAt,
        createdBy: ctx.userId,
        createdAt,
        updatedAt: createdAt,
        isDemo: true,
        items: { create: itemsData },
      },
    });

    if (status === StockCountStatus.COMPLETED) {
      await createDemoAuditLog(ctx, {
        module: AuditModule.STOCK_COUNT,
        action: AuditActionType.COUNT,
        entityType: "StockCount",
        entityId: count.id,
        entityLabel: count.countNumber,
        createdAt,
        locationId,
      });
    }
  }
}

async function seedBulkAuditLogs(ctx: DemoSeedContext) {
  const existing = await prisma.auditLog.count({
    where: { organizationId: ctx.organizationId, isDemo: true },
  });
  const target = ctx.targets.bulkAuditTarget - existing;
  if (target <= 0) return;

  const templates: Array<{
    module: AuditModule;
    action: AuditActionType;
    entityType: string;
    labelFn: () => string;
  }> = [
    { module: AuditModule.PRODUCT, action: AuditActionType.CREATE, entityType: "Product", labelFn: () => pickRandom(ctx.products).name },
    { module: AuditModule.PRODUCT, action: AuditActionType.UPDATE, entityType: "Product", labelFn: () => pickRandom(ctx.products).name },
    { module: AuditModule.SUPPLIER, action: AuditActionType.CREATE, entityType: "Supplier", labelFn: () => pickRandom([...DEMO_SUPPLIERS]) },
    { module: AuditModule.GOODS_RECEIPT, action: AuditActionType.RECEIVE, entityType: "GoodsReceipt", labelFn: () => `GR-${randomInt(1000, 9999)}` },
    { module: AuditModule.GOODS_ISSUE, action: AuditActionType.ISSUE, entityType: "GoodsIssue", labelFn: () => `GI-${randomInt(1000, 9999)}` },
    { module: AuditModule.STOCK_TRANSFER, action: AuditActionType.TRANSFER, entityType: "StockTransfer", labelFn: () => `TR-${randomInt(1000, 9999)}` },
    { module: AuditModule.STOCK_COUNT, action: AuditActionType.COUNT, entityType: "StockCount", labelFn: () => `SC-${randomInt(1000, 9999)}` },
    { module: AuditModule.STOCK_ADJUSTMENT, action: AuditActionType.ADJUST, entityType: "StockAdjustment", labelFn: () => `ADJ-${randomInt(1000, 9999)}` },
    { module: AuditModule.PURCHASE_ORDER, action: AuditActionType.SEND, entityType: "PurchaseOrder", labelFn: () => `PO-${randomInt(1000, 9999)}` },
    { module: AuditModule.AUTH, action: AuditActionType.LOGIN, entityType: "User", labelFn: () => ctx.userName || "Demo User" },
  ];

  const batch: Prisma.AuditLogCreateManyInput[] = [];
  for (let i = 0; i < target; i++) {
    const t = pickRandom(templates);
    const product = pickRandom(ctx.products);
    batch.push({
      organizationId: ctx.organizationId,
      userId: ctx.userId,
      userName: ctx.userName,
      module: t.module,
      action: t.action,
      entityType: t.entityType,
      entityId: `demo-${i}`,
      entityLabel: t.labelFn(),
      productId: t.module === AuditModule.PRODUCT ? product.id : null,
      createdAt: randomDateWithinDays(ctx.targets.auditLogDays),
      isDemo: true,
    });
  }

  await prisma.auditLog.createMany({ data: batch });
}

export async function loadDemoData(params: {
  organizationId: string;
  userId: string;
  userName: string;
}): Promise<{ productsCreated: number }> {
  const empty = await isInventoryEmpty(params.organizationId);
  const demoLoaded = await hasDemoData(params.organizationId);

  if (demoLoaded && !empty) {
    throw new DemoDataError("Demo data already exists for this organization.");
  }

  if (empty) {
    await prisma.organization.update({
      where: { id: params.organizationId },
      data: { demoDataLoadedAt: null },
    });
  }

  const org = await prisma.organization.findUnique({
    where: { id: params.organizationId },
    select: { type: true },
  });
  const orgType = org?.type ?? OrganizationType.RESTAURANT;
  const targets = getDemoTargets(orgType);

  const foundation = await seedFoundation(params.organizationId, orgType);
  const baseCtx = {
    ...foundation,
    targets,
    userId: params.userId,
    userName: params.userName,
  };

  const products = await seedProducts(baseCtx);
  const ctx: DemoSeedContext = { ...baseCtx, products };

  await seedPurchaseOrders(ctx);
  await seedGoodsReceipts(ctx);
  await seedGoodsIssues(ctx);
  await seedStockTransfers(ctx);
  await seedStockAdjustments(ctx);
  await seedStockCounts(ctx);
  await seedBulkAuditLogs(ctx);

  // Today's activity for dashboard KPIs
  const today = new Date();
  today.setHours(10, 0, 0, 0);
  const todayProducts = pickRandomMany(ctx.products, 3);
  for (let i = 0; i < todayProducts.length; i++) {
    const p = todayProducts[i]!;
    await prisma.inventoryTransaction.create({
      data: {
        productId: p.id,
        userId: ctx.userId,
        locationId: p.locationId,
        type: TransactionType.OUT,
        quantity: randomInt(2, 12),
        quantityOut: randomInt(2, 12),
        balanceAfter: p.currentStock,
        referenceNumber: formatDocNumber("GI-T", i + 1, today),
        note: "Demo daily issue",
        createdAt: today,
        isDemo: true,
      },
    });
  }

  for (const product of pickRandomMany(products, 40)) {
    await createDemoAuditLog(ctx, {
      module: AuditModule.PRODUCT,
      action: AuditActionType.CREATE,
      entityType: "Product",
      entityId: product.id,
      entityLabel: product.name,
      createdAt: randomDateWithinDays(targets.auditLogDays),
      productId: product.id,
    });
  }

  await prisma.organization.update({
    where: { id: params.organizationId },
    data: {
      demoDataLoadedAt: new Date(),
      onboardingCompletedAt: new Date(),
    },
  });

  return { productsCreated: products.length };
}

export async function clearDemoData(organizationId: string): Promise<void> {
  const demoProductIds = (
    await prisma.product.findMany({
      where: { organizationId, isDemo: true },
      select: { id: true },
    })
  ).map((p) => p.id);

  await prisma.$transaction(
    async (tx) => {
      await tx.inventoryTransaction.deleteMany({
        where: {
          OR: [
            { isDemo: true, productId: { in: demoProductIds } },
            { goodsReceipt: { organizationId, isDemo: true } },
            { goodsIssue: { organizationId, isDemo: true } },
            { stockCount: { organizationId, isDemo: true } },
            { stockTransfer: { organizationId, isDemo: true } },
            { stockAdjustment: { organizationId, isDemo: true } },
          ],
        },
      });

      await tx.auditLog.deleteMany({ where: { organizationId, isDemo: true } });
      await tx.goodsReceipt.deleteMany({ where: { organizationId, isDemo: true } });
      await tx.goodsIssue.deleteMany({ where: { organizationId, isDemo: true } });
      await tx.stockCount.deleteMany({ where: { organizationId, isDemo: true } });
      await tx.stockTransfer.deleteMany({ where: { organizationId, isDemo: true } });
      await tx.stockAdjustment.deleteMany({ where: { organizationId, isDemo: true } });
      await tx.purchaseOrder.deleteMany({ where: { organizationId, isDemo: true } });
      await tx.productWarehouseSetting.deleteMany({
        where: { organizationId, product: { isDemo: true } },
      });
      await tx.product.deleteMany({ where: { organizationId, isDemo: true } });
      await tx.supplier.deleteMany({ where: { organizationId, isDemo: true } });
      await tx.category.deleteMany({ where: { organizationId, isDemo: true } });
      await tx.storageLocation.deleteMany({ where: { organizationId, isDemo: true } });
      await tx.organization.update({
        where: { id: organizationId },
        data: { demoDataLoadedAt: null, onboardingCompletedAt: null },
      });
    },
    { timeout: 120_000 },
  );
}

export async function resetInventoryData(organizationId: string): Promise<void> {
  await prisma.$transaction(
    async (tx) => {
      await tx.inventoryTransaction.deleteMany({
        where: { product: { organizationId } },
      });
      await tx.auditLog.deleteMany({ where: { organizationId } });
      await tx.productImportHistory.deleteMany({ where: { organizationId } });
      await tx.goodsReceipt.deleteMany({ where: { organizationId } });
      await tx.goodsIssue.deleteMany({ where: { organizationId } });
      await tx.stockCount.deleteMany({ where: { organizationId } });
      await tx.stockTransfer.deleteMany({ where: { organizationId } });
      await tx.stockAdjustment.deleteMany({ where: { organizationId } });
      await tx.purchaseOrder.deleteMany({ where: { organizationId } });
      await tx.productWarehouseSetting.deleteMany({ where: { organizationId } });
      await tx.product.deleteMany({ where: { organizationId } });
      await tx.supplier.deleteMany({ where: { organizationId } });
      await tx.category.deleteMany({ where: { organizationId } });
      await tx.storageLocation.deleteMany({ where: { organizationId } });
      await tx.organization.update({
        where: { id: organizationId },
        data: { demoDataLoadedAt: null, onboardingCompletedAt: null },
      });
    },
    { timeout: 120_000 },
  );
}

export type DemoDataStatistics = {
  products: number;
  suppliers: number;
  warehouses: number;
  transactions: number;
  purchaseOrders: number;
  goodsReceipts: number;
  goodsIssues: number;
  stockTransfers: number;
  stockCounts: number;
  adjustments: number;
  auditLogs: number;
  loadedAt: string | null;
};

export async function getDemoDataStatistics(
  organizationId: string,
): Promise<DemoDataStatistics> {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { demoDataLoadedAt: true },
  });

  const [
    products,
    suppliers,
    warehouses,
    transactions,
    purchaseOrders,
    goodsReceipts,
    goodsIssues,
    stockTransfers,
    stockCounts,
    adjustments,
    auditLogs,
  ] = await Promise.all([
    prisma.product.count({ where: { organizationId, isDemo: true } }),
    prisma.supplier.count({ where: { organizationId, isDemo: true } }),
    prisma.storageLocation.count({ where: { organizationId, isDemo: true } }),
    prisma.inventoryTransaction.count({
      where: { product: { organizationId, isDemo: true } },
    }),
    prisma.purchaseOrder.count({ where: { organizationId, isDemo: true } }),
    prisma.goodsReceipt.count({ where: { organizationId, isDemo: true } }),
    prisma.goodsIssue.count({ where: { organizationId, isDemo: true } }),
    prisma.stockTransfer.count({ where: { organizationId, isDemo: true } }),
    prisma.stockCount.count({ where: { organizationId, isDemo: true } }),
    prisma.stockAdjustment.count({ where: { organizationId, isDemo: true } }),
    prisma.auditLog.count({ where: { organizationId, isDemo: true } }),
  ]);

  return {
    products,
    suppliers,
    warehouses,
    transactions,
    purchaseOrders,
    goodsReceipts,
    goodsIssues,
    stockTransfers,
    stockCounts,
    adjustments,
    auditLogs,
    loadedAt: org?.demoDataLoadedAt?.toISOString() ?? null,
  };
}

export async function exportDemoDataSummary(
  organizationId: string,
): Promise<string> {
  const stats = await getDemoDataStatistics(organizationId);
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { name: true, type: true },
  });
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      organization: org?.name ?? "Unknown",
      businessType: org?.type ?? "RESTAURANT",
      statistics: stats,
    },
    null,
    2,
  );
}
