import { GoodsReceiptStatus } from "@prisma/client";
import { subDays } from "@/lib/date-utils";

import { getSuggestionsForPage } from "@/lib/ai/resolve-page-context";
import { prisma } from "@/lib/prisma";
import { buildAiOrgSnapshot } from "@/services/ai/build-context";
import type {
  AiBriefing,
  AiDashboardInsight,
  AiImportSummary,
  AiMessageBlock,
  AiPageContext,
  AiPurchaseSuggestion,
  AiQuickAction,
  AiSuggestion,
} from "@/types/ai-copilot";

type Translator = (
  key: string,
  params?: Record<string, string | number>,
) => string;

function quickActions(): AiQuickAction[] {
  return [
    { id: "generate-po", href: "/dashboard/inventory/purchase-orders/new", query: "generatePo" },
    { id: "create-receipt", href: "/dashboard/inventory/goods-receipt/new" },
    { id: "find-product", href: "/dashboard/products" },
    { id: "open-suppliers", href: "/dashboard/suppliers" },
    { id: "show-inventory", href: "/dashboard/inventory/stock-count" },
    { id: "open-stock-count", href: "/dashboard/inventory/stock-count/new" },
    { id: "show-audit-log", href: "/dashboard/inventory/audit-log" },
    { id: "find-expensive", href: "/dashboard/products", query: "expensiveProducts" },
    { id: "find-dead-stock", href: "/dashboard/products", query: "deadStock" },
    { id: "show-low-stock", href: "/dashboard/inventory/low-stock" },
  ];
}

function timeGreeting(t: Translator): string {
  const hour = new Date().getHours();
  if (hour < 12) return t("aiCopilot.greeting.morning");
  if (hour < 18) return t("aiCopilot.greeting.afternoon");
  return t("aiCopilot.greeting.evening");
}

export async function getAiHomeBriefing(
  organizationId: string,
  t: Translator,
): Promise<AiBriefing> {
  const snap = await buildAiOrgSnapshot(organizationId);

  if (snap.isEmpty) {
    return {
      greeting: timeGreeting(t),
      headline: t("aiCopilot.empty.headline"),
      recommendations: [
        t("aiCopilot.empty.tipImportExcel"),
        t("aiCopilot.empty.tipImportInvoice"),
        t("aiCopilot.empty.tipCreateManual"),
        t("aiCopilot.empty.tipDemoData"),
      ],
      isEmpty: true,
      emptyActions: [
        { id: "create-receipt", href: "/dashboard/inventory/goods-receipt" },
        { id: "find-product", href: "/dashboard/products/new" },
        { id: "show-inventory", href: "/settings#demo-data" },
      ],
    };
  }

  const recommendations: string[] = [];

  for (const item of snap.topLowStock.slice(0, 2)) {
    recommendations.push(
      t("aiCopilot.briefing.orderProduct", {
        name: item.name,
        stock: item.currentStock,
        min: item.minimumStock,
        unit: item.unit,
      }),
    );
  }

  if (snap.pendingPurchaseOrders > 0) {
    recommendations.push(
      t("aiCopilot.briefing.pendingOrders", { count: snap.pendingPurchaseOrders }),
    );
  }

  if (snap.openStockCounts > 0) {
    recommendations.push(
      t("aiCopilot.briefing.openCounts", { count: snap.openStockCounts }),
    );
  } else {
    recommendations.push(t("aiCopilot.briefing.countOverdue"));
  }

  if (snap.outOfStockCount > 0) {
    recommendations.push(
      t("aiCopilot.briefing.outOfStock", { count: snap.outOfStockCount }),
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(t("aiCopilot.briefing.noCritical"));
  }

  return {
    greeting: timeGreeting(t),
    headline: t("aiCopilot.briefing.headline"),
    recommendations,
    isEmpty: false,
    emptyActions: [],
  };
}

export async function getAiDashboardInsights(
  organizationId: string,
  t: Translator,
): Promise<AiDashboardInsight[]> {
  const snap = await buildAiOrgSnapshot(organizationId);
  if (snap.isEmpty) return [];

  const insights: AiDashboardInsight[] = [];
  const firstLow = snap.topLowStock[0];

  if (firstLow) {
    const daily = snap.avgDailyConsumption.get(firstLow.id) ?? 0;
    if (daily > 0) {
      const daysLeft = Math.floor(firstLow.currentStock / daily);
      insights.push({
        id: "runout",
        text: t("aiCopilot.insights.runoutSoon", {
          name: firstLow.name,
          days: Math.max(daysLeft, 1),
        }),
      });
    } else {
      insights.push({
        id: "below-min",
        text: t("aiCopilot.insights.belowMinimum", { name: firstLow.name }),
      });
    }
  }

  if (snap.inventoryValue > 0 && snap.productCount > 0) {
    const avgPerProduct = snap.inventoryValue / snap.productCount;
    const estDays = Math.min(
      90,
      Math.max(7, Math.round(snap.inventoryValue / Math.max(avgPerProduct * 0.3, 1))),
    );
    insights.push({
      id: "inventory-days",
      text: t("aiCopilot.insights.inventoryDays", { days: estDays }),
    });
  }

  const monthStart = subDays(new Date(), 30);
  const [receiptsThisMonth, receiptsPrev] = await Promise.all([
    prisma.goodsReceipt.aggregate({
      where: {
        organizationId,
        status: GoodsReceiptStatus.COMPLETED,
        createdAt: { gte: monthStart },
      },
      _sum: { grandTotal: true },
    }),
    prisma.goodsReceipt.aggregate({
      where: {
        organizationId,
        status: GoodsReceiptStatus.COMPLETED,
        createdAt: { gte: subDays(new Date(), 60), lt: monthStart },
      },
      _sum: { grandTotal: true },
    }),
  ]);

  const thisVal = Number(receiptsThisMonth._sum.grandTotal ?? 0);
  const prevVal = Number(receiptsPrev._sum.grandTotal ?? 0);
  if (prevVal > 0) {
    const pct = Math.round(((thisVal - prevVal) / prevVal) * 100);
    if (pct !== 0) {
      insights.push({
        id: "purchasing-trend",
        text: t("aiCopilot.insights.purchasingTrend", {
          direction:
            pct >= 0
              ? t("aiCopilot.insights.increased")
              : t("aiCopilot.insights.decreased"),
          percent: Math.abs(pct),
        }),
      });
    }
  }

  if (snap.goodsReceivedToday > 0) {
    insights.push({
      id: "value-change",
      text: t("aiCopilot.insights.receivedToday", {
        count: snap.goodsReceivedToday,
      }),
    });
  }

  return insights.slice(0, 4);
}

export function getAiPageSuggestions(page: AiPageContext): AiSuggestion[] {
  return getSuggestionsForPage(page.kind).map((id) => ({
    id,
    queryKey: `aiCopilot.suggestions.${id}`,
  }));
}

export async function suggestPurchaseOrder(
  organizationId: string,
  t: Translator,
): Promise<AiPurchaseSuggestion[]> {
  const snap = await buildAiOrgSnapshot(organizationId);
  const suggestions: AiPurchaseSuggestion[] = [];

  for (const item of snap.topLowStock) {
    const daily = snap.avgDailyConsumption.get(item.id) ?? 0;
    const leadBuffer = Math.ceil(daily * 7);
    const suggestedQty = Math.max(
      item.minimumStock - item.currentStock + leadBuffer,
      item.minimumStock,
    );

    suggestions.push({
      productId: item.id,
      productName: item.name,
      unit: item.unit,
      currentStock: item.currentStock,
      minimumStock: item.minimumStock,
      suggestedQty: Math.round(suggestedQty * 100) / 100,
      reason:
        daily > 0
          ? t("aiCopilot.po.reasonConsumption", {
              rate: Math.round(daily * 10) / 10,
            })
          : t("aiCopilot.po.reasonBelowMin"),
    });
  }

  return suggestions.slice(0, 12);
}

export async function askAiCopilot(
  organizationId: string,
  queryId: string,
  page: AiPageContext,
  t: Translator,
): Promise<AiMessageBlock[]> {
  const userText = t(`aiCopilot.suggestions.${queryId}`);
  const userBlock: AiMessageBlock = {
    id: `${Date.now()}-user`,
    role: "user",
    lines: [userText],
  };

  let assistant: AiMessageBlock;

  if (page.kind === "product-detail" && page.entityId) {
    assistant = await answerProductQuestion(
      organizationId,
      page.entityId,
      queryId,
      t,
    );
  } else if (
    (page.kind === "stock-count-detail" || queryId === "explainDifferences") &&
    page.entityId
  ) {
    assistant = await explainStockCount(organizationId, page.entityId, t);
  } else {
    assistant = await answerGeneralQuestion(organizationId, queryId, t);
  }

  return [userBlock, assistant];
}

async function answerGeneralQuestion(
  organizationId: string,
  queryId: string,
  t: Translator,
): Promise<AiMessageBlock> {
  const snap = await buildAiOrgSnapshot(organizationId);
  const block: AiMessageBlock = {
    id: `${Date.now()}-assistant`,
    role: "assistant",
    lines: [],
    bullets: [],
    actions: quickActions().slice(0, 4),
  };

  switch (queryId) {
    case "orderToday":
    case "generatePo": {
      const items = await suggestPurchaseOrder(organizationId, t);
      block.title = t("aiCopilot.responses.orderTodayTitle");
      if (items.length === 0) {
        block.lines.push(t("aiCopilot.responses.noLowStock"));
      } else {
        block.items = items.map((i) => ({
          label: i.productName,
          value: t("aiCopilot.responses.poLine", {
            current: i.currentStock,
            minimum: i.minimumStock,
            suggested: i.suggestedQty,
            unit: i.unit,
          }),
          note: i.reason,
        }));
        block.actions = [
          { id: "generate-po", href: "/dashboard/inventory/purchase-orders/new" },
          { id: "show-low-stock", href: "/dashboard/inventory/low-stock" },
        ];
      }
      break;
    }
    case "runningLow":
    case "explainAll": {
      block.title = t("aiCopilot.responses.lowStockTitle");
      if (snap.topLowStock.length === 0) {
        block.lines.push(t("aiCopilot.responses.noLowStock"));
      } else {
        block.items = snap.topLowStock.map((p) => ({
          label: p.name,
          value: t("aiCopilot.responses.stockLine", {
            current: p.currentStock,
            minimum: p.minimumStock,
            unit: p.unit,
          }),
          note: t("aiCopilot.responses.belowMinimumReason"),
        }));
        block.actions = [
          { id: "generate-po", href: "/dashboard/inventory/purchase-orders/new" },
        ];
      }
      break;
    }
    case "unusualMovement": {
      const txs = await prisma.inventoryTransaction.findMany({
        where: {
          createdAt: { gte: subDays(new Date(), 7) },
          product: { organizationId },
        },
        orderBy: { quantity: "desc" },
        take: 5,
        include: { product: { select: { name: true } } },
      });
      block.title = t("aiCopilot.responses.movementTitle");
      block.bullets = txs.map((tx) =>
        t("aiCopilot.responses.movementLine", {
          name: tx.product.name,
          qty: Number(tx.quantity),
          type: tx.type,
        }),
      );
      if (!block.bullets?.length) {
        block.lines.push(t("aiCopilot.responses.noMovement"));
      }
      break;
    }
    case "moneyTied": {
      const products = await prisma.product.findMany({
        where: { organizationId },
        select: { name: true, currentStock: true, purchasePrice: true },
      });
      block.title = t("aiCopilot.responses.moneyTitle", { total: snap.inventoryValue });
      block.items = products
        .map((p) => ({
          label: p.name,
          value: Number(p.currentStock) * Number(p.purchasePrice),
        }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5)
        .map((p) => ({ label: p.label, value: `€${p.value.toFixed(2)}` }));
      break;
    }
    case "summarizeToday": {
      block.title = t("aiCopilot.responses.todayTitle");
      block.bullets = [
        t("aiCopilot.responses.todayReceived", { count: snap.goodsReceivedToday }),
        t("aiCopilot.responses.todayIssued", { count: snap.goodsIssuedToday }),
        t("aiCopilot.responses.todayTransfers", { count: snap.transfersToday }),
        t("aiCopilot.responses.todayLowStock", { count: snap.lowStockCount }),
      ];
      break;
    }
    case "howReceiptWorks":
      block.title = t("aiCopilot.help.receiptTitle");
      block.bullets = [
        t("aiCopilot.help.receipt1"),
        t("aiCopilot.help.receipt2"),
        t("aiCopilot.help.receipt3"),
      ];
      break;
    case "stockCountHelp":
      block.title = t("aiCopilot.help.countTitle");
      block.bullets = [
        t("aiCopilot.help.count1"),
        t("aiCopilot.help.count2"),
        t("aiCopilot.help.count3"),
      ];
      break;
    case "poVsReceipt":
      block.title = t("aiCopilot.help.poVsReceiptTitle");
      block.lines = [
        t("aiCopilot.help.poVsReceipt1"),
        t("aiCopilot.help.poVsReceipt2"),
      ];
      break;
    case "transferHelp":
      block.title = t("aiCopilot.help.transferTitle");
      block.lines = [t("aiCopilot.help.transfer1"), t("aiCopilot.help.transfer2")];
      break;
    case "deadStock":
    case "findDeadStock": {
      const products = await prisma.product.findMany({
        where: { organizationId, currentStock: { gt: 0 } },
        select: { id: true, name: true, currentStock: true, unit: true },
      });
      const stale = products.filter((p) => !snap.recentIssueVolume.has(p.id));
      block.title = t("aiCopilot.responses.deadStockTitle");
      block.items = stale.slice(0, 8).map((p) => ({
        label: p.name,
        value: t("aiCopilot.responses.stockLine", {
          current: Number(p.currentStock),
          minimum: 0,
          unit: p.unit,
        }),
        note: t("aiCopilot.responses.noRecentUsage"),
      }));
      if (!block.items.length) {
        block.lines.push(t("aiCopilot.responses.noDeadStock"));
      }
      break;
    }
    case "expensiveProducts":
    case "findExpensive": {
      const expensive = await prisma.product.findMany({
        where: { organizationId },
        select: { name: true, purchasePrice: true },
        orderBy: { purchasePrice: "desc" },
        take: 8,
      });
      block.title = t("aiCopilot.responses.expensiveTitle");
      block.items = expensive.map((p) => ({
        label: p.name,
        value: `€${Number(p.purchasePrice).toFixed(2)}`,
      }));
      break;
    }
    case "findNoBarcode": {
      const count = await prisma.product.count({
        where: { organizationId, OR: [{ barcode: null }, { barcode: "" }] },
      });
      block.title = t("aiCopilot.responses.noBarcodeTitle");
      block.lines.push(t("aiCopilot.responses.noBarcodeCount", { count }));
      break;
    }
    default:
      block.lines.push(t("aiCopilot.responses.genericHelp"));
  }

  return block;
}

async function answerProductQuestion(
  organizationId: string,
  productId: string,
  queryId: string,
  t: Translator,
): Promise<AiMessageBlock> {
  const product = await prisma.product.findFirst({
    where: { id: productId, organizationId },
    include: {
      supplier: { select: { companyName: true } },
      category: { select: { name: true } },
    },
  });

  if (!product) {
    return {
      id: `${Date.now()}-assistant`,
      role: "assistant",
      lines: [t("aiCopilot.responses.productNotFound")],
    };
  }

  const snap = await buildAiOrgSnapshot(organizationId);
  const daily = snap.avgDailyConsumption.get(productId) ?? 0;
  const stock = Number(product.currentStock);
  const min = Number(product.minimumStock);

  const block: AiMessageBlock = {
    id: `${Date.now()}-assistant`,
    role: "assistant",
    title: product.name,
    lines: [],
  };

  switch (queryId) {
    case "increaseMinimum":
      block.lines.push(
        daily > 0 && stock / daily < 7
          ? t("aiCopilot.product.increaseMinYes", {
              days: Math.max(Math.floor(stock / daily), 1),
            })
          : t("aiCopilot.product.increaseMinNo"),
      );
      break;
    case "consumptionRate":
      block.lines.push(
        daily > 0
          ? t("aiCopilot.product.consumption", {
              rate: Math.round(daily * 10) / 10,
              unit: product.unit,
            })
          : t("aiCopilot.product.noConsumption"),
      );
      break;
    case "mainSupplier":
      block.lines.push(
        product.supplier
          ? t("aiCopilot.product.supplier", { name: product.supplier.companyName })
          : t("aiCopilot.product.noSupplier"),
      );
      break;
    case "keepItem":
      block.lines.push(
        stock < min || daily > 0
          ? t("aiCopilot.product.keepYes")
          : t("aiCopilot.product.keepReview"),
      );
      break;
    default:
      block.lines.push(
        t("aiCopilot.product.summary", {
          stock,
          min,
          unit: product.unit,
          category: product.category.name,
        }),
      );
  }

  return block;
}

async function explainStockCount(
  organizationId: string,
  countId: string,
  t: Translator,
): Promise<AiMessageBlock> {
  const count = await prisma.stockCount.findFirst({
    where: { id: countId, organizationId },
    include: {
      items: { include: { product: { select: { name: true } } } },
    },
  });

  if (!count) {
    return {
      id: `${Date.now()}-assistant`,
      role: "assistant",
      lines: [t("aiCopilot.responses.countNotFound")],
    };
  }

  const variances = count.items.filter((i) => Number(i.difference ?? 0) !== 0);

  if (variances.length === 0) {
    return {
      id: `${Date.now()}-assistant`,
      role: "assistant",
      title: t("aiCopilot.count.explainTitle"),
      lines: [t("aiCopilot.count.noVariance")],
    };
  }

  return {
    id: `${Date.now()}-assistant`,
    role: "assistant",
    title: t("aiCopilot.count.explainTitle"),
    lines: [],
    items: variances.slice(0, 10).map((i) => ({
      label: i.product.name,
      value: t("aiCopilot.count.varianceLine", {
        expected: Number(i.expectedQuantity),
        counted: Number(i.countedQuantity ?? 0),
        diff: Number(i.difference ?? 0),
        unit: i.unit,
      }),
      note: t("aiCopilot.count.possibleReasons"),
    })),
    bullets: [
      t("aiCopilot.count.reason1"),
      t("aiCopilot.count.reason2"),
      t("aiCopilot.count.reason3"),
      t("aiCopilot.count.reason4"),
    ],
  };
}

export async function summarizeReceiptImport(
  stats: {
    imported: number;
    newProducts: number;
    priceIncreases: number;
    priceDecreases: number;
  },
  t: Translator,
): Promise<AiImportSummary> {
  return {
    lines: [t("aiCopilot.import.headline")],
    bullets: [
      t("aiCopilot.import.products", { count: stats.imported }),
      ...(stats.newProducts
        ? [t("aiCopilot.import.newProducts", { count: stats.newProducts })]
        : []),
      ...(stats.priceIncreases
        ? [t("aiCopilot.import.priceUp", { count: stats.priceIncreases })]
        : []),
      ...(stats.priceDecreases
        ? [t("aiCopilot.import.priceDown", { count: stats.priceDecreases })]
        : []),
      t("aiCopilot.import.success"),
    ],
  };
}

export function getAiQuickActions(): AiQuickAction[] {
  return quickActions();
}
