"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

import { searchDashboardAction } from "@/actions/dashboard";
import { Input } from "@/components/ui/input";
import type { DashboardSearchResult } from "@/types/dashboard";

interface DashboardSearchProps {
  placeholder: string;
  labels: {
    products: string;
    suppliers: string;
    receipts: string;
    categories: string;
    noResults: string;
  };
}

export function DashboardSearch({ placeholder, labels }: DashboardSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<DashboardSearchResult | null>(null);
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();

  const search = useCallback((value: string) => {
    if (value.trim().length < 2) {
      setResults(null);
      return;
    }
    startTransition(async () => {
      const res = await searchDashboardAction(value);
      if (res.success && res.data) {
        setResults(res.data);
        setOpen(true);
      }
    });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => search(query), 300);
    return () => clearTimeout(timer);
  }, [query, search]);

  const hasResults =
    results &&
    (results.products.length > 0 ||
      results.suppliers.length > 0 ||
      results.receipts.length > 0 ||
      results.categories.length > 0);

  return (
    <div className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 200)}
          placeholder={placeholder}
          className="pl-9"
        />
      </div>
      {open && query.length >= 2 && (
        <div className="absolute z-50 mt-2 w-full rounded-xl border bg-popover p-2 shadow-lg">
          {!hasResults ? (
            <p className="px-3 py-4 text-sm text-muted-foreground">
              {labels.noResults}
            </p>
          ) : (
            <div className="max-h-80 space-y-3 overflow-y-auto">
              {results!.products.length > 0 && (
                <ResultGroup title={labels.products}>
                  {results!.products.map((p) => (
                    <ResultLink
                      key={p.id}
                      href={`/dashboard/products/${p.id}`}
                      title={p.name}
                      subtitle={[p.sku, p.barcode].filter(Boolean).join(" · ")}
                      onNavigate={() => router.push(`/dashboard/products/${p.id}`)}
                    />
                  ))}
                </ResultGroup>
              )}
              {results!.suppliers.length > 0 && (
                <ResultGroup title={labels.suppliers}>
                  {results!.suppliers.map((s) => (
                    <ResultLink
                      key={s.id}
                      href={`/dashboard/suppliers/${s.id}`}
                      title={s.companyName}
                      onNavigate={() =>
                        router.push(`/dashboard/suppliers/${s.id}`)
                      }
                    />
                  ))}
                </ResultGroup>
              )}
              {results!.receipts.length > 0 && (
                <ResultGroup title={labels.receipts}>
                  {results!.receipts.map((r) => (
                    <ResultLink
                      key={r.id}
                      href={`/dashboard/inventory/goods-receipt/${r.id}`}
                      title={r.receiptNumber}
                      subtitle={r.supplierName ?? undefined}
                      onNavigate={() =>
                        router.push(`/dashboard/inventory/goods-receipt/${r.id}`)
                      }
                    />
                  ))}
                </ResultGroup>
              )}
              {results!.categories.length > 0 && (
                <ResultGroup title={labels.categories}>
                  {results!.categories.map((c) => (
                    <ResultLink
                      key={c.id}
                      href={`/dashboard/products?category=${c.id}`}
                      title={c.name}
                      onNavigate={() =>
                        router.push(`/dashboard/products?category=${c.id}`)
                      }
                    />
                  ))}
                </ResultGroup>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ResultGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="px-3 py-1 text-xs font-semibold text-muted-foreground">
        {title}
      </p>
      {children}
    </div>
  );
}

function ResultLink({
  href,
  title,
  subtitle,
}: {
  href: string;
  title: string;
  subtitle?: string;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      className="block rounded-lg px-3 py-2 transition-colors hover:bg-muted"
    >
      <p className="text-sm font-medium">{title}</p>
      {subtitle && (
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      )}
    </Link>
  );
}
