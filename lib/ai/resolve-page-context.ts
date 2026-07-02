import type { AiPageContext, AiPageKind } from "@/types/ai-copilot";

function matchKind(pathname: string): AiPageKind {
  if (pathname === "/dashboard") return "dashboard";
  if (pathname === "/settings") return "settings";
  if (pathname === "/dashboard/products") return "products";
  if (pathname.match(/^\/dashboard\/products\/[^/]+$/)) return "product-detail";
  if (pathname === "/dashboard/suppliers") return "suppliers";
  if (pathname.match(/^\/dashboard\/suppliers\/[^/]+$/)) return "supplier-detail";
  if (pathname === "/dashboard/inventory/goods-receipt") return "goods-receipt";
  if (pathname.match(/^\/dashboard\/inventory\/goods-receipt\/[^/]+$/)) {
    return "goods-receipt-detail";
  }
  if (pathname === "/dashboard/inventory/purchase-orders") return "purchase-orders";
  if (pathname.match(/^\/dashboard\/inventory\/purchase-orders\/[^/]+$/)) {
    return "purchase-order-detail";
  }
  if (pathname.startsWith("/dashboard/inventory/goods-issue")) return "goods-issue";
  if (pathname.startsWith("/dashboard/inventory/stock-transfers")) {
    return "stock-transfers";
  }
  if (pathname.startsWith("/dashboard/inventory/stock-adjustments")) {
    return "stock-adjustments";
  }
  if (pathname === "/dashboard/inventory/stock-count") return "stock-count";
  if (pathname.match(/^\/dashboard\/inventory\/stock-count\/[^/]+/)) {
    return "stock-count-detail";
  }
  if (pathname === "/dashboard/inventory/low-stock") return "low-stock";
  if (pathname.startsWith("/dashboard/inventory/audit-log")) return "audit-log";
  return "unknown";
}

function extractEntityId(pathname: string, kind: AiPageKind): string | undefined {
  const patterns: Partial<Record<AiPageKind, RegExp>> = {
    "product-detail": /^\/dashboard\/products\/([^/]+)/,
    "supplier-detail": /^\/dashboard\/suppliers\/([^/]+)/,
    "goods-receipt-detail": /^\/dashboard\/inventory\/goods-receipt\/([^/]+)/,
    "purchase-order-detail": /^\/dashboard\/inventory\/purchase-orders\/([^/]+)/,
    "stock-count-detail": /^\/dashboard\/inventory\/stock-count\/([^/]+)/,
  };
  const pattern = patterns[kind];
  if (!pattern) return undefined;
  return pathname.match(pattern)?.[1];
}

export function resolveAiPageContext(pathname: string): AiPageContext {
  const kind = matchKind(pathname);
  return {
    kind,
    entityId: extractEntityId(pathname, kind),
    pathname,
  };
}

export function getSuggestionsForPage(kind: AiPageKind): string[] {
  const map: Record<AiPageKind, string[]> = {
    dashboard: [
      "orderToday",
      "runningLow",
      "unusualMovement",
      "moneyTied",
      "summarizeToday",
    ],
    products: ["findNoBarcode", "deadStock", "expensiveProducts"],
    "product-detail": [
      "increaseMinimum",
      "consumptionRate",
      "mainSupplier",
      "keepItem",
    ],
    suppliers: ["topSuppliers", "recentReceipts"],
    "supplier-detail": ["supplierHistory"],
    "goods-receipt": ["howReceiptWorks", "importHelp"],
    "goods-receipt-detail": ["receiptSummary"],
    "purchase-orders": ["generatePo", "poVsReceipt"],
    "purchase-order-detail": ["orderStatus"],
    "goods-issue": ["issueHelp"],
    "stock-transfers": ["transferHelp"],
    "stock-adjustments": ["adjustmentHelp"],
    "stock-count": ["stockCountHelp"],
    "stock-count-detail": ["explainDifferences"],
    "low-stock": ["explainAll", "generatePo"],
    "audit-log": ["summarizeToday"],
    settings: ["demoDataHelp"],
    unknown: ["summarizeToday"],
  };
  return map[kind] ?? map.unknown;
}
