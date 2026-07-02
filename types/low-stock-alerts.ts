import type { StockLevel } from "@/lib/stock-status";

export type LowStockAlertItem = {
  id: string;
  name: string;
  sku: string | null;
  imageUrl: string | null;
  imageThumbnailUrl: string | null;
  unit: string;
  currentStock: number;
  minimumStock: number;
  reorderQuantity: number;
  suggestedReorderQuantity: number;
  stockLevel: StockLevel;
  locationId: string;
  locationName: string;
  categoryId: string;
  categoryName: string;
  supplierId: string | null;
  supplierName: string | null;
  preferredSupplierId: string | null;
  preferredSupplierName: string | null;
  purchasePrice: number;
  vatRate: number;
};

export type LowStockAlertStats = {
  totalAlerts: number;
  criticalCount: number;
  lowCount: number;
};

export type LowStockAlertFilters = {
  locationId?: string;
  categoryId?: string;
  supplierId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
};
