"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { useCallback, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface SuppliersFiltersLabels {
  searchPlaceholder: string;
  statusLabel: string;
  statusAll: string;
  statusActive: string;
  statusInactive: string;
  countryLabel: string;
  countryAll: string;
  currencyLabel: string;
  currencyAll: string;
  sortLabel: string;
  sortName: string;
  sortCity: string;
  sortCountry: string;
  sortCreated: string;
  orderAsc: string;
  orderDesc: string;
  reset: string;
  apply: string;
}

interface SuppliersFiltersProps {
  countries: string[];
  currencies: string[];
  labels: SuppliersFiltersLabels;
}

export function SuppliersFilters({
  countries,
  currencies,
  labels,
}: SuppliersFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [status, setStatus] = useState(searchParams.get("status") ?? "all");
  const [country, setCountry] = useState(searchParams.get("country") ?? "all");
  const [currency, setCurrency] = useState(searchParams.get("currency") ?? "all");
  const [sort, setSort] = useState(searchParams.get("sort") ?? "companyName");
  const [order, setOrder] = useState(searchParams.get("order") ?? "asc");

  const updateParams = useCallback(
    (values: Record<string, string>) => {
      const params = new URLSearchParams();
      if (values.q) params.set("q", values.q);
      if (values.status && values.status !== "all") params.set("status", values.status);
      if (values.country && values.country !== "all") params.set("country", values.country);
      if (values.currency && values.currency !== "all") params.set("currency", values.currency);
      if (values.sort && values.sort !== "companyName") params.set("sort", values.sort);
      if (values.order && values.order !== "asc") params.set("order", values.order);

      startTransition(() => {
        const qs = params.toString();
        router.push(qs ? `/dashboard/suppliers?${qs}` : "/dashboard/suppliers");
      });
    },
    [router],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({ q: query, status, country, currency, sort, order });
  };

  const handleReset = () => {
    setQuery("");
    setStatus("all");
    setCountry("all");
    setCurrency("all");
    setSort("companyName");
    setOrder("asc");
    startTransition(() => router.push("/dashboard/suppliers"));
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border bg-card p-4 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={labels.searchPlaceholder}
            className="pl-9"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger><SelectValue placeholder={labels.statusLabel} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.statusAll}</SelectItem>
            <SelectItem value="active">{labels.statusActive}</SelectItem>
            <SelectItem value="inactive">{labels.statusInactive}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={country} onValueChange={setCountry}>
          <SelectTrigger><SelectValue placeholder={labels.countryLabel} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.countryAll}</SelectItem>
            {countries.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={currency} onValueChange={setCurrency}>
          <SelectTrigger><SelectValue placeholder={labels.currencyLabel} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.currencyAll}</SelectItem>
            {currencies.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger><SelectValue placeholder={labels.sortLabel} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="companyName">{labels.sortName}</SelectItem>
            <SelectItem value="city">{labels.sortCity}</SelectItem>
            <SelectItem value="country">{labels.sortCountry}</SelectItem>
            <SelectItem value="createdAt">{labels.sortCreated}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={order} onValueChange={setOrder}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="asc">{labels.orderAsc}</SelectItem>
            <SelectItem value="desc">{labels.orderDesc}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={isPending}>{labels.apply}</Button>
        <Button type="button" variant="outline" size="sm" onClick={handleReset} disabled={isPending}>
          <X className="size-4" />{labels.reset}
        </Button>
      </div>
    </form>
  );
}
