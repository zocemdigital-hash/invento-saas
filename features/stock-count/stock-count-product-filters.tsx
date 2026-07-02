"use client";

import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import type {
  StockCountFilterCounts,
  StockCountProductFilter,
} from "@/hooks/use-stock-count-filters";
import { cn } from "@/lib/utils";

interface StockCountProductFiltersProps {
  filter: StockCountProductFilter;
  counts: StockCountFilterCounts;
  onFilterChange: (filter: StockCountProductFilter) => void;
  labels: {
    show: string;
    all: string;
    notCounted: string;
    differencesOnly: string;
  };
}

const FILTER_OPTIONS: StockCountProductFilter[] = [
  "all",
  "not_counted",
  "differences",
];

export function StockCountProductFilters({
  filter,
  counts,
  onFilterChange,
  labels,
}: StockCountProductFiltersProps) {
  const optionLabels: Record<StockCountProductFilter, string> = {
    all: labels.all,
    not_counted: labels.notCounted,
    differences: labels.differencesOnly,
  };

  const optionCounts: Record<StockCountProductFilter, number> = {
    all: counts.all,
    not_counted: counts.notCounted,
    differences: counts.differences,
  };

  return (
    <div className="space-y-2">
      <Label>{labels.show}</Label>
      <div
        className="inline-flex flex-wrap gap-1 rounded-lg border bg-muted/50 p-1"
        role="radiogroup"
        aria-label={labels.show}
      >
        {FILTER_OPTIONS.map((value) => {
          const isActive = filter === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={isActive}
              onClick={() => onFilterChange(value)}
              className={cn(
                "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {optionLabels[value]}
              <Badge
                variant={isActive ? "default" : "secondary"}
                className="h-5 min-w-5 justify-center px-1.5 tabular-nums"
              >
                {optionCounts[value]}
              </Badge>
            </button>
          );
        })}
      </div>
    </div>
  );
}
