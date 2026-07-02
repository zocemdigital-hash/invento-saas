export type AiPageKind =
  | "dashboard"
  | "products"
  | "product-detail"
  | "suppliers"
  | "supplier-detail"
  | "goods-receipt"
  | "goods-receipt-detail"
  | "purchase-orders"
  | "purchase-order-detail"
  | "goods-issue"
  | "stock-transfers"
  | "stock-adjustments"
  | "stock-count"
  | "stock-count-detail"
  | "low-stock"
  | "audit-log"
  | "settings"
  | "unknown";

export type AiPageContext = {
  kind: AiPageKind;
  entityId?: string;
  pathname: string;
};

export type AiQuickActionId =
  | "generate-po"
  | "create-receipt"
  | "find-product"
  | "open-suppliers"
  | "show-inventory"
  | "open-stock-count"
  | "show-audit-log"
  | "find-expensive"
  | "find-dead-stock"
  | "show-low-stock";

export type AiQuickAction = {
  id: AiQuickActionId;
  href: string;
  query?: string;
};

export type AiSuggestion = {
  id: string;
  queryKey: string;
};

export type AiMessageBlock = {
  id: string;
  role: "assistant" | "user";
  title?: string;
  lines: string[];
  bullets?: string[];
  items?: Array<{
    label: string;
    value: string;
    note?: string;
  }>;
  actions?: AiQuickAction[];
};

export type AiBriefing = {
  greeting: string;
  headline: string;
  recommendations: string[];
  isEmpty: boolean;
  emptyActions: AiQuickAction[];
};

export type AiDashboardInsight = {
  id: string;
  text: string;
};

export type AiPurchaseSuggestion = {
  productId: string;
  productName: string;
  unit: string;
  currentStock: number;
  minimumStock: number;
  suggestedQty: number;
  reason: string;
};

export type AiImportSummary = {
  lines: string[];
  bullets: string[];
};
