export interface StockCountLiveStats {
  productsCounted: number;
  totalCountedUnits: number;
  productsWithDifferences: number;
  completionPercent: number;
}

export function computeStockCountStats(
  items: { expectedQuantity: number; countedQuantity?: number }[],
): StockCountLiveStats {
  const total = items.length;
  const productsCounted = items.filter(
    (item) => item.countedQuantity != null,
  ).length;
  const totalCountedUnits = items.reduce(
    (sum, item) => sum + (item.countedQuantity ?? 0),
    0,
  );
  const productsWithDifferences = items.filter(
    (item) =>
      item.countedQuantity != null &&
      item.countedQuantity !== item.expectedQuantity,
  ).length;
  const completionPercent =
    total === 0 ? 0 : Math.round((productsCounted / total) * 100);

  return {
    productsCounted,
    totalCountedUnits,
    productsWithDifferences,
    completionPercent,
  };
}

export function incrementCountedQuantity(current: number | undefined): number {
  return (current ?? 0) + 1;
}

export function differenceColorClass(diff: number | null): string {
  if (diff == null) return "";
  if (diff > 0) return "font-medium text-green-600";
  if (diff < 0) return "font-medium text-red-600";
  return "text-muted-foreground";
}
