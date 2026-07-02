"use client";

import Link from "next/link";
import { useState } from "react";
import { Filter, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { StockAdjustmentFilters } from "@/features/stock-adjustment/stock-adjustment-filters";

interface LocationOption {
  id: string;
  name: string;
}

interface StockAdjustmentToolbarLabels {
  newAdjustment: string;
  filters: string;
  filterLabels: React.ComponentProps<typeof StockAdjustmentFilters>["labels"];
}

interface StockAdjustmentToolbarProps {
  locations: LocationOption[];
  labels: StockAdjustmentToolbarLabels;
}

export function StockAdjustmentToolbar({
  locations,
  labels,
}: StockAdjustmentToolbarProps) {
  const [showFilters, setShowFilters] = useState(false);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link href="/dashboard/inventory/stock-adjustments/new">
            <Plus className="size-4" />
            {labels.newAdjustment}
          </Link>
        </Button>
        <Button variant="ghost" onClick={() => setShowFilters((v) => !v)}>
          <Filter className="size-4" />
          {labels.filters}
        </Button>
      </div>

      {showFilters && (
        <StockAdjustmentFilters locations={locations} labels={labels.filterLabels} />
      )}
    </>
  );
}
