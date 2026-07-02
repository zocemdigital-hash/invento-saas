"use client";

import Link from "next/link";
import { useState } from "react";
import { Filter, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { StockTransferFilters } from "@/features/stock-transfer/stock-transfer-filters";

interface StockTransferToolbarLabels {
  newTransfer: string;
  filters: string;
  filterLabels: React.ComponentProps<typeof StockTransferFilters>["labels"];
}

interface StockTransferToolbarProps {
  labels: StockTransferToolbarLabels;
}

export function StockTransferToolbar({ labels }: StockTransferToolbarProps) {
  const [showFilters, setShowFilters] = useState(false);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link href="/dashboard/inventory/stock-transfers/new">
            <Plus className="size-4" />
            {labels.newTransfer}
          </Link>
        </Button>
        <Button variant="ghost" onClick={() => setShowFilters((v) => !v)}>
          <Filter className="size-4" />
          {labels.filters}
        </Button>
      </div>

      {showFilters && <StockTransferFilters labels={labels.filterLabels} />}
    </>
  );
}
