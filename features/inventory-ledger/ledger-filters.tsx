"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";
import { Filter, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LEDGER_REFERENCE_TYPES } from "@/types/inventory-ledger";
import type { LedgerReferenceType } from "@/types/inventory-ledger";

interface LocationOption {
  id: string;
  name: string;
}

interface LedgerFiltersLabels {
  searchPlaceholder: string;
  typeLabel: string;
  typeAll: string;
  typeIn: string;
  typeOut: string;
  typeAdjustment: string;
  referenceTypeLabel: string;
  referenceTypeAll: string;
  referenceTypes: Record<LedgerReferenceType, string>;
  locationLabel: string;
  locationAll: string;
  dateFrom: string;
  dateTo: string;
  reset: string;
  filters: string;
}

interface LedgerFiltersProps {
  locations: LocationOption[];
  labels: LedgerFiltersLabels;
}

export function LedgerFilters({ locations, labels }: LedgerFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const q = searchParams.get("q") ?? "";
  const type = searchParams.get("type") ?? "";
  const referenceType = searchParams.get("referenceType") ?? "";
  const location = searchParams.get("location") ?? "";
  const dateFrom = searchParams.get("dateFrom") ?? "";
  const dateTo = searchParams.get("dateTo") ?? "";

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
      router.push("/dashboard/inventory/transactions");
    });
  };

  const hasFilters =
    q || type || referenceType || location || dateFrom || dateTo;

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
          value={type || "all"}
          onValueChange={(v) => updateParams({ type: v === "all" ? "" : v })}
        >
          <SelectTrigger>
            <SelectValue placeholder={labels.typeLabel} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.typeAll}</SelectItem>
            <SelectItem value="IN">{labels.typeIn}</SelectItem>
            <SelectItem value="OUT">{labels.typeOut}</SelectItem>
            <SelectItem value="ADJUSTMENT">{labels.typeAdjustment}</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={referenceType || "all"}
          onValueChange={(v) =>
            updateParams({ referenceType: v === "all" ? "" : v })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder={labels.referenceTypeLabel} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.referenceTypeAll}</SelectItem>
            {LEDGER_REFERENCE_TYPES.map((rt) => (
              <SelectItem key={rt} value={rt}>
                {labels.referenceTypes[rt]}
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

        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">{labels.dateFrom}</Label>
          <Input
            type="date"
            defaultValue={dateFrom}
            onChange={(e) => updateParams({ dateFrom: e.target.value })}
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">{labels.dateTo}</Label>
          <Input
            type="date"
            defaultValue={dateTo}
            onChange={(e) => updateParams({ dateTo: e.target.value })}
          />
        </div>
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
