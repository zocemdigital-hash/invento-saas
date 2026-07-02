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
import { AUDIT_ACTIONS, AUDIT_MODULES } from "@/types/audit";

interface FilterOption {
  id: string;
  name: string;
}

interface AuditLogFiltersLabels {
  search: string;
  dateFrom: string;
  dateTo: string;
  user: string;
  userAll: string;
  module: string;
  moduleAll: string;
  action: string;
  actionAll: string;
  warehouse: string;
  warehouseAll: string;
  reset: string;
  modules: Record<string, string>;
  actions: Record<string, string>;
}

interface AuditLogFiltersProps {
  users: Array<{ userId: string }>;
  locations: FilterOption[];
  labels: AuditLogFiltersLabels;
}

export function AuditLogFilters({
  users,
  locations,
  labels,
}: AuditLogFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) params.set(key, value);
      else params.delete(key);
      params.delete("page");
      router.push(`/dashboard/inventory/audit-log?${params.toString()}`);
    },
    [router, searchParams],
  );

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
      <div className="space-y-2 lg:col-span-2">
        <Label htmlFor="audit-search">{labels.search}</Label>
        <Input
          id="audit-search"
          defaultValue={searchParams.get("q") ?? ""}
          placeholder={labels.search}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              update("q", (e.target as HTMLInputElement).value);
            }
          }}
        />
      </div>
      <div className="space-y-2">
        <Label>{labels.dateFrom}</Label>
        <Input
          type="date"
          defaultValue={searchParams.get("dateFrom") ?? ""}
          onChange={(e) => update("dateFrom", e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label>{labels.dateTo}</Label>
        <Input
          type="date"
          defaultValue={searchParams.get("dateTo") ?? ""}
          onChange={(e) => update("dateTo", e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label>{labels.user}</Label>
        <Select
          value={searchParams.get("user") ?? "all"}
          onValueChange={(v) => update("user", v === "all" ? "" : v)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.userAll}</SelectItem>
            {users.map((u) => (
              <SelectItem key={u.userId} value={u.userId}>
                {u.userId.slice(0, 12)}…
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>{labels.module}</Label>
        <Select
          value={searchParams.get("module") ?? "all"}
          onValueChange={(v) => update("module", v === "all" ? "" : v)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.moduleAll}</SelectItem>
            {AUDIT_MODULES.map((m) => (
              <SelectItem key={m} value={m}>
                {labels.modules[m] ?? m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>{labels.action}</Label>
        <Select
          value={searchParams.get("action") ?? "all"}
          onValueChange={(v) => update("action", v === "all" ? "" : v)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.actionAll}</SelectItem>
            {AUDIT_ACTIONS.map((a) => (
              <SelectItem key={a} value={a}>
                {labels.actions[a] ?? a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>{labels.warehouse}</Label>
        <Select
          value={searchParams.get("location") ?? "all"}
          onValueChange={(v) => update("location", v === "all" ? "" : v)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.warehouseAll}</SelectItem>
            {locations.map((l) => (
              <SelectItem key={l.id} value={l.id}>
                {l.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/inventory/audit-log")}
        >
          {labels.reset}
        </Button>
      </div>
    </div>
  );
}
