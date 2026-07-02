"use client";

import Link from "next/link";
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

interface SupplierOption {
  id: string;
  companyName: string;
}

interface GoodsReceiptFiltersLabels {
  searchPlaceholder: string;
  statusLabel: string;
  statusAll: string;
  statusDraft: string;
  statusPending: string;
  statusCompleted: string;
  statusCancelled: string;
  sourceLabel: string;
  sourceAll: string;
  sourceManual: string;
  sourceAi: string;
  sourceExcel: string;
  supplierLabel: string;
  supplierAll: string;
  dateFrom: string;
  dateTo: string;
  apply: string;
  reset: string;
  filters: string;
}

interface GoodsReceiptFiltersProps {
  suppliers: SupplierOption[];
  labels: GoodsReceiptFiltersLabels;
}

export function GoodsReceiptFilters({
  suppliers,
  labels,
}: GoodsReceiptFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const q = searchParams.get("q") ?? "";
  const status = searchParams.get("status") ?? "";
  const source = searchParams.get("source") ?? "";
  const supplier = searchParams.get("supplier") ?? "";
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
      router.push("/dashboard/inventory/goods-receipt");
    });
  };

  const hasFilters = q || status || source || supplier || dateFrom || dateTo;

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
            <SelectItem value="PENDING">{labels.statusPending}</SelectItem>
            <SelectItem value="COMPLETED">{labels.statusCompleted}</SelectItem>
            <SelectItem value="CANCELLED">{labels.statusCancelled}</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={source || "all"}
          onValueChange={(v) => updateParams({ source: v === "all" ? "" : v })}
        >
          <SelectTrigger>
            <SelectValue placeholder={labels.sourceLabel} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.sourceAll}</SelectItem>
            <SelectItem value="MANUAL">{labels.sourceManual}</SelectItem>
            <SelectItem value="AI_INVOICE">{labels.sourceAi}</SelectItem>
            <SelectItem value="EXCEL">{labels.sourceExcel}</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={supplier || "all"}
          onValueChange={(v) =>
            updateParams({ supplier: v === "all" ? "" : v })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder={labels.supplierLabel} />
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
