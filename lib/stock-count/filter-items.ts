export type StockCountProductFilter = "all" | "not_counted" | "differences";

export interface StockCountFilterableItem {
  expectedQuantity: number;
  countedQuantity?: number;
}

export function isNotCounted(item: StockCountFilterableItem): boolean {
  return item.countedQuantity == null;
}

export function hasCountDifference(item: StockCountFilterableItem): boolean {
  return (
    item.countedQuantity != null &&
    item.countedQuantity !== item.expectedQuantity
  );
}

export function matchesStockCountFilter(
  item: StockCountFilterableItem,
  filter: StockCountProductFilter,
): boolean {
  switch (filter) {
    case "all":
      return true;
    case "not_counted":
      return isNotCounted(item);
    case "differences":
      return hasCountDifference(item);
  }
}

export interface StockCountFilterCounts {
  all: number;
  notCounted: number;
  differences: number;
}

export function computeStockCountFilterCounts(
  items: StockCountFilterableItem[],
): StockCountFilterCounts {
  let notCounted = 0;
  let differences = 0;

  for (const item of items) {
    if (isNotCounted(item)) notCounted++;
    if (hasCountDifference(item)) differences++;
  }

  return {
    all: items.length,
    notCounted,
    differences,
  };
}

export function filterStockCountItems<T extends StockCountFilterableItem>(
  items: T[],
  filter: StockCountProductFilter,
): T[] {
  if (filter === "all") return items;
  return items.filter((item) => matchesStockCountFilter(item, filter));
}
