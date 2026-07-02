export type DashboardDateRange = "today" | "7" | "30" | "90" | "custom";

export type DashboardWidgetId =
  | "alerts"
  | "kpis"
  | "quick-actions"
  | "charts"
  | "low-stock"
  | "latest-receipts"
  | "recent-transactions"
  | "recent-suppliers"
  | "activity-timeline";

export const DEFAULT_WIDGET_ORDER: DashboardWidgetId[] = [
  "alerts",
  "kpis",
  "quick-actions",
  "charts",
  "low-stock",
  "latest-receipts",
  "recent-transactions",
  "recent-suppliers",
  "activity-timeline",
];

export interface DashboardFilters {
  range: DashboardDateRange;
  dateFrom?: string;
  dateTo?: string;
  locationId?: string;
  categoryId?: string;
  supplierId?: string;
  transactionDays?: 7 | 30 | 90;
}

export interface DashboardKpiTrend {
  value: number;
  previousValue: number;
  changePercent: number;
  direction: "up" | "down" | "neutral";
}

export interface DashboardKpis {
  inventoryValue: DashboardKpiTrend;
  totalProducts: DashboardKpiTrend;
  activeSuppliers: DashboardKpiTrend;
  totalCategories: DashboardKpiTrend;
  goodsReceivedToday: DashboardKpiTrend;
  goodsIssuedToday: DashboardKpiTrend;
  pendingReceipts: DashboardKpiTrend;
  lowStockCount: DashboardKpiTrend;
  outOfStockCount: DashboardKpiTrend;
  inventoryValueMonthChange: DashboardKpiTrend;
  movementsToday: DashboardKpiTrend;
  transfersToday: DashboardKpiTrend;
  adjustmentsToday: DashboardKpiTrend;
  openPurchaseOrders: DashboardKpiTrend;
  ordersWaitingDelivery: DashboardKpiTrend;
  purchaseOrdersReceivedToday: DashboardKpiTrend;
  purchaseValueThisMonth: DashboardKpiTrend;
}

export interface CategoryValueSlice {
  categoryId: string;
  categoryName: string;
  value: number;
  fill: string;
}

export interface DailyMovementPoint {
  date: string;
  received: number;
  issued: number;
}

export interface DailyTransactionPoint {
  date: string;
  in: number;
  out: number;
  adjustment: number;
}

export interface TopProductItem {
  productId: string;
  name: string;
  sku: string | null;
  imageUrl: string | null;
  value: number;
  quantity?: number;
}

export interface LowStockProductItem {
  id: string;
  name: string;
  sku: string | null;
  imageUrl: string | null;
  imageThumbnailUrl: string | null;
  currentStock: number;
  minimumStock: number;
  unit: string;
  locationName: string;
}

export interface LatestReceiptItem {
  id: string;
  receiptNumber: string;
  supplierName: string | null;
  grandTotal: number;
  status: string;
  createdAt: string;
}

export interface TodaysTasksData {
  lowStockProducts: LowStockProductItem[];
  pendingPurchaseOrders: number;
  openStockCounts: number;
  pendingGoodsReceipts: number;
}

export interface RecentTransactionItem {
  id: string;
  productName: string;
  type: string;
  quantity: number;
  unit: string;
  userId: string;
  createdAt: string;
  referenceNumber?: string | null;
  warehouseName?: string | null;
  referenceHref?: string;
}

export interface RecentSupplierItem {
  id: string;
  companyName: string;
  logoUrl: string | null;
  logoThumbnailUrl: string | null;
  productCount: number;
  lastDeliveryDate: string | null;
}

export interface DashboardAlert {
  id: string;
  type: "low_stock" | "out_of_stock" | "pending_receipts" | "adjustments";
  count: number;
  href: string;
  severity: "warning" | "destructive" | "info" | "default";
}

export interface ActivityTimelineItem {
  id: string;
  type:
    | "product_created"
    | "receipt_completed"
    | "supplier_added"
    | "adjustment"
    | "bulk_import"
    | "goods_issued";
  title: string;
  description: string;
  createdAt: string;
  href?: string;
}

export interface DashboardSearchResult {
  products: Array<{ id: string; name: string; sku: string | null; barcode: string | null }>;
  suppliers: Array<{ id: string; companyName: string }>;
  receipts: Array<{ id: string; receiptNumber: string; supplierName: string | null }>;
  categories: Array<{ id: string; name: string }>;
}

export interface DashboardLayoutConfig {
  widgetOrder: DashboardWidgetId[];
  hiddenWidgets: DashboardWidgetId[];
}

export interface DashboardChartsData {
  inventoryByCategory: CategoryValueSlice[];
  receivedVsIssued: DailyMovementPoint[];
  transactions: DailyTransactionPoint[];
  topUsedProducts: TopProductItem[];
  topValuableProducts: TopProductItem[];
}

export interface DashboardWidgetsData {
  lowStockProducts: LowStockProductItem[];
  latestReceipts: LatestReceiptItem[];
  recentTransactions: RecentTransactionItem[];
  recentSuppliers: RecentSupplierItem[];
  alerts: DashboardAlert[];
  activity: ActivityTimelineItem[];
}

export const CHART_COLORS = [
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#f97316",
  "#14b8a6",
  "#3b82f6",
  "#eab308",
  "#ef4444",
  "#22c55e",
  "#06b6d4",
];
