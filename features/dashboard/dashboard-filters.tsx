"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DashboardDateRange } from "@/types/dashboard";

interface FilterOptions {
  categories: Array<{ id: string; name: string }>;
  suppliers: Array<{ id: string; companyName: string }>;
  locations: Array<{ id: string; name: string }>;
}

interface DashboardFiltersBarProps {
  options: FilterOptions;
  labels: Record<string, string>;
}

export function DashboardFiltersBar({
  options,
  labels,
}: DashboardFiltersBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const updateParams = useCallback(
    (updates: Record<string, string | undefined>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value) params.set(key, value);
        else params.delete(key);
      });
      startTransition(() => {
        router.push(`/dashboard?${params.toString()}`);
      });
    },
    [router, searchParams],
  );

  const range = (searchParams.get("range") ?? "30") as DashboardDateRange;
  const txDays = searchParams.get("txDays") ?? "30";

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
      <div className="space-y-1">
        <Label className="text-xs">{labels.dateRange}</Label>
        <Select
          value={range}
          onValueChange={(v) => updateParams({ range: v })}
        >
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="today">{labels.today}</SelectItem>
            <SelectItem value="7">{labels.days7}</SelectItem>
            <SelectItem value="30">{labels.days30}</SelectItem>
            <SelectItem value="90">{labels.days90}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <Label className="text-xs">{labels.txChart}</Label>
        <Select
          value={txDays}
          onValueChange={(v) => updateParams({ txDays: v })}
        >
          <SelectTrigger className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">7</SelectItem>
            <SelectItem value="30">30</SelectItem>
            <SelectItem value="90">90</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <Label className="text-xs">{labels.warehouse}</Label>
        <Select
          value={searchParams.get("location") ?? "all"}
          onValueChange={(v) =>
            updateParams({ location: v === "all" ? undefined : v })
          }
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.all}</SelectItem>
            {options.locations.map((l) => (
              <SelectItem key={l.id} value={l.id}>
                {l.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <Label className="text-xs">{labels.category}</Label>
        <Select
          value={searchParams.get("category") ?? "all"}
          onValueChange={(v) =>
            updateParams({ category: v === "all" ? undefined : v })
          }
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.all}</SelectItem>
            {options.categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <Label className="text-xs">{labels.supplier}</Label>
        <Select
          value={searchParams.get("supplier") ?? "all"}
          onValueChange={(v) =>
            updateParams({ supplier: v === "all" ? undefined : v })
          }
        >
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.all}</SelectItem>
            {options.suppliers.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.companyName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => router.push("/dashboard")}
      >
        {labels.reset}
      </Button>
    </div>
  );
}
