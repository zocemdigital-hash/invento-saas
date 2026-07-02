"use client";

import Link from "next/link";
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

interface ProductsFiltersLabels {
  searchPlaceholder: string;
  categoryAll: string;
  categoryLabel: string;
  supplierAll: string;
  supplierLabel: string;
  sortLabel: string;
  sortName: string;
  sortStock: string;
  sortCreated: string;
  orderAsc: string;
  orderDesc: string;
  reset: string;
  apply: string;
}

interface ProductsFiltersProps {
  categories: { id: string; name: string }[];
  suppliers?: { id: string; companyName: string }[];
  labels: ProductsFiltersLabels;
  basePath?: string;
}

export function ProductsFilters({
  categories,
  suppliers = [],
  labels,
  basePath = "/dashboard/products",
}: ProductsFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [category, setCategory] = useState(
    searchParams.get("category") ?? "all",
  );
  const [sort, setSort] = useState(searchParams.get("sort") ?? "name");
  const [supplier, setSupplier] = useState(searchParams.get("supplier") ?? "all");
  const [order, setOrder] = useState(searchParams.get("order") ?? "asc");

  const updateParams = useCallback(
    (values: {
      q: string;
      category: string;
      supplier: string;
      sort: string;
      order: string;
    }) => {
      const params = new URLSearchParams();

      if (values.q) params.set("q", values.q);
      if (values.category && values.category !== "all") {
        params.set("category", values.category);
      }
      if (values.supplier && values.supplier !== "all") {
        params.set("supplier", values.supplier);
      }
      if (values.sort && values.sort !== "name") {
        params.set("sort", values.sort);
      }
      if (values.order && values.order !== "asc") {
        params.set("order", values.order);
      }

      startTransition(() => {
        const queryString = params.toString();
        router.push(queryString ? `${basePath}?${queryString}` : basePath);
      });
    },
    [basePath, router],
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateParams({ q: query, category, supplier, sort, order });
  };

  const handleReset = () => {
    setQuery("");
    setCategory("all");
    setSupplier("all");
    setSort("name");
    setOrder("asc");
    startTransition(() => {
      router.push(basePath);
    });
  };

  const hasFilters =
    query ||
    category !== "all" ||
    supplier !== "all" ||
    sort !== "name" ||
    order !== "asc";

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-xl border bg-card p-4"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={labels.searchPlaceholder}
            className="pl-9"
          />
        </div>

        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger>
            <SelectValue placeholder={labels.categoryLabel} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{labels.categoryAll}</SelectItem>
            {categories.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {suppliers.length > 0 && (
          <Select value={supplier} onValueChange={setSupplier}>
            <SelectTrigger>
              <SelectValue placeholder={labels.supplierLabel} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{labels.supplierAll}</SelectItem>
              {suppliers.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.companyName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger>
            <SelectValue placeholder={labels.sortLabel} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="name">{labels.sortName}</SelectItem>
            <SelectItem value="currentStock">{labels.sortStock}</SelectItem>
            <SelectItem value="createdAt">{labels.sortCreated}</SelectItem>
          </SelectContent>
        </Select>

        <Select value={order} onValueChange={setOrder}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="asc">{labels.orderAsc}</SelectItem>
            <SelectItem value="desc">{labels.orderDesc}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={isPending}>
          {labels.apply}
        </Button>
        {hasFilters ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReset}
            disabled={isPending}
          >
            <X className="size-4" />
            {labels.reset}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

interface SortLinkProps {
  field: string;
  currentSort: string;
  currentOrder: string;
  searchParams: Record<string, string | undefined>;
  children: React.ReactNode;
  basePath?: string;
}

export function ProductSortLink({
  field,
  currentSort,
  currentOrder,
  searchParams,
  children,
  basePath = "/dashboard/products",
}: SortLinkProps) {
  const isActive = currentSort === field;
  const nextOrder = isActive && currentOrder === "asc" ? "desc" : "asc";
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(searchParams)) {
    if (value && key !== "sort" && key !== "order" && key !== "page") {
      params.set(key, value);
    }
  }

  params.set("sort", field);
  params.set("order", isActive ? nextOrder : "asc");

  return (
    <Link
      href={`${basePath}?${params.toString()}`}
      className="inline-flex items-center gap-1 hover:text-foreground"
    >
      {children}
      {isActive ? (
        <span className="text-xs text-muted-foreground">
          {currentOrder === "asc" ? "↑" : "↓"}
        </span>
      ) : null}
    </Link>
  );
}
