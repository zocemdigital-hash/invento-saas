"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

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

interface FilterOption {
  id: string;
  name: string;
}

interface LowStockFiltersLabels {
  locationLabel: string;
  locationAll: string;
  categoryLabel: string;
  categoryAll: string;
  supplierLabel: string;
  supplierAll: string;
  searchPlaceholder: string;
  reset: string;
}

interface LowStockFiltersProps {
  locations: FilterOption[];
  categories: FilterOption[];
  suppliers: Array<{ id: string; companyName: string }>;
  labels: LowStockFiltersLabels;
}

export function LowStockFilters({
  locations,
  categories,
  suppliers,
  labels,
}: LowStockFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) params.set(key, value);
      else params.delete(key);
      params.delete("page");
      router.push(`/dashboard/inventory/low-stock?${params.toString()}`);
    },
    [router, searchParams],
  );

  const reset = () => {
    router.push("/dashboard/inventory/low-stock");
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <div className="space-y-2 lg:col-span-2">
        <Label htmlFor="low-stock-search">{labels.searchPlaceholder}</Label>
        <Input
          id="low-stock-search"
          defaultValue={searchParams.get("q") ?? ""}
          placeholder={labels.searchPlaceholder}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              update("q", (e.target as HTMLInputElement).value);
            }
          }}
        />
      </div>
      <div className="space-y-2">
        <Label>{labels.locationLabel}</Label>
        <Select
          value={searchParams.get("location") ?? "all"}
          onValueChange={(v) => update("location", v === "all" ? "" : v)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.locationAll}</SelectItem>
            {locations.map((l) => (
              <SelectItem key={l.id} value={l.id}>
                {l.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>{labels.categoryLabel}</Label>
        <Select
          value={searchParams.get("category") ?? "all"}
          onValueChange={(v) => update("category", v === "all" ? "" : v)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.categoryAll}</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>{labels.supplierLabel}</Label>
        <Select
          value={searchParams.get("supplier") ?? "all"}
          onValueChange={(v) => update("supplier", v === "all" ? "" : v)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.supplierAll}</SelectItem>
            {suppliers.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.companyName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-end">
        <Button type="button" variant="outline" onClick={reset}>
          {labels.reset}
        </Button>
      </div>
    </div>
  );
}
