"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";
import { Filter, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { STOCK_ADJUSTMENT_REASONS } from "@/types/stock-adjustments";
import type { StockAdjustmentReason } from "@prisma/client";

interface LocationOption {
  id: string;
  name: string;
}

interface StockAdjustmentFiltersLabels {
  searchPlaceholder: string;
  statusLabel: string;
  statusAll: string;
  statusDraft: string;
  statusCompleted: string;
  statusCancelled: string;
  reasonLabel: string;
  reasonAll: string;
  reasons: Record<StockAdjustmentReason, string>;
  locationLabel: string;
  locationAll: string;
  reset: string;
  filters: string;
}

interface StockAdjustmentFiltersProps {
  locations: LocationOption[];
  labels: StockAdjustmentFiltersLabels;
}

export function StockAdjustmentFilters({
  locations,
  labels,
}: StockAdjustmentFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const q = searchParams.get("q") ?? "";
  const status = searchParams.get("status") ?? "";
  const reason = searchParams.get("reason") ?? "";
  const location = searchParams.get("location") ?? "";

  const updateParams = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value) params.set(key, value);
        else params.delete(key);
      }
      params.delete("page");
      startTransition(() => {
        router.push(`?${params.toString()}`);
      });
    },
    [router, searchParams],
  );

  const reset = () => {
    startTransition(() => {
      router.push("/dashboard/inventory/stock-adjustments");
    });
  };

  const hasFilters = q || status || reason || location;

  return (
    <div className="rounded-xl border bg-card p-4 space-y-4">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Filter className="size-4" />
        {labels.filters}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={labels.searchPlaceholder}
            defaultValue={q}
            className="pl-9"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                updateParams({ q: (e.target as HTMLInputElement).value });
              }
            }}
          />
        </div>

        <Select
          value={status || "all"}
          onValueChange={(v) => updateParams({ status: v === "all" ? "" : v })}
        >
          <SelectTrigger>
            <SelectValue placeholder={labels.statusLabel} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.statusAll}</SelectItem>
            <SelectItem value="DRAFT">{labels.statusDraft}</SelectItem>
            <SelectItem value="COMPLETED">{labels.statusCompleted}</SelectItem>
            <SelectItem value="CANCELLED">{labels.statusCancelled}</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={reason || "all"}
          onValueChange={(v) => updateParams({ reason: v === "all" ? "" : v })}
        >
          <SelectTrigger>
            <SelectValue placeholder={labels.reasonLabel} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.reasonAll}</SelectItem>
            {STOCK_ADJUSTMENT_REASONS.map((r) => (
              <SelectItem key={r} value={r}>
                {labels.reasons[r]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={location || "all"}
          onValueChange={(v) => updateParams({ location: v === "all" ? "" : v })}
        >
          <SelectTrigger>
            <SelectValue placeholder={labels.locationLabel} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.locationAll}</SelectItem>
            {locations.map((loc) => (
              <SelectItem key={loc.id} value={loc.id}>
                {loc.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {hasFilters && (
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={reset} disabled={isPending}>
            <X className="size-4" />
            {labels.reset}
          </Button>
        </div>
      )}
    </div>
  );
}
