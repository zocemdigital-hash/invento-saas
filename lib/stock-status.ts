export type StockLevel = "healthy" | "low" | "critical";

export function getStockLevel(
  currentStock: number,
  minimumStock: number,
): StockLevel {
  if (currentStock <= 0) return "critical";
  if (currentStock <= minimumStock) return "low";
  return "healthy";
}

export function isBelowMinimum(
  currentStock: number,
  minimumStock: number,
): boolean {
  return currentStock <= minimumStock;
}

export function suggestedReorderQuantity(
  currentStock: number,
  minimumStock: number,
  reorderQuantity: number,
): number {
  if (reorderQuantity > 0) return reorderQuantity;
  const deficit = minimumStock - currentStock;
  return Math.max(deficit, minimumStock > 0 ? minimumStock : 1);
}
