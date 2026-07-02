"use client";

import { useMemo, useState } from "react";

import {
  computeStockCountFilterCounts,
  filterStockCountItems,
  type StockCountFilterCounts,
  type StockCountFilterableItem,
  type StockCountProductFilter,
} from "@/lib/stock-count/filter-items";

export function useStockCountFilters<
  T extends StockCountFilterableItem,
>(items: T[]) {
  const [filter, setFilter] = useState<StockCountProductFilter>("all");

  const counts = useMemo(
    (): StockCountFilterCounts => computeStockCountFilterCounts(items),
    [items],
  );

  const filteredItems = useMemo(
    () => filterStockCountItems(items, filter),
    [items, filter],
  );

  return {
    filter,
    setFilter,
    counts,
    filteredItems,
  };
}

export type { StockCountFilterCounts, StockCountProductFilter };
