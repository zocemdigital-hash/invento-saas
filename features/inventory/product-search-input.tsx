"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Barcode, Camera, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CameraScannerDialog } from "@/features/barcode/camera-scanner-dialog";
import { ProductNotFoundDialog } from "@/features/barcode/product-not-found-dialog";
import { playScanSuccessSound } from "@/lib/barcode/scanner-utils";
import { cn } from "@/lib/utils";

export interface ProductSearchOption {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  unit: string;
  currentStock: number;
}

export interface ProductSearchInputLabels {
  searchProduct: string;
  selectPlaceholder: string;
  barcodeHint: string;
  cameraScan: string;
  cameraTitle: string;
  cameraHint: string;
  close: string;
  notFoundTitle: string;
  notFoundDescription: string;
  createProduct: string;
  scanAgain: string;
}

interface ProductSearchInputProps {
  products: ProductSearchOption[];
  value: string;
  onSelect: (productId: string) => void;
  labels: ProductSearchInputLabels;
  disabled?: boolean;
  quantityInputSelector?: string;
  highlightDurationMs?: number;
}

export function ProductSearchInput({
  products,
  value,
  onSelect,
  labels,
  disabled = false,
  quantityInputSelector,
  highlightDurationMs = 1500,
}: ProductSearchInputProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [notFoundOpen, setNotFoundOpen] = useState(false);
  const [lastScannedCode, setLastScannedCode] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = products.find((p) => p.id === value);

  useEffect(() => {
    if (selected) setQuery(selected.name);
  }, [selected]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 20);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku?.toLowerCase().includes(q) ||
          p.barcode?.toLowerCase().includes(q),
      )
      .slice(0, 20);
  }, [products, query]);

  const focusQuantity = () => {
    if (quantityInputSelector) {
      const el = document.querySelector<HTMLInputElement>(quantityInputSelector);
      el?.focus();
      el?.select();
    }
  };

  const applyMatch = (match: ProductSearchOption, code?: string) => {
    onSelect(match.id);
    setQuery(match.name);
    setOpen(false);
    setHighlightedId(match.id);
    playScanSuccessSound();
    focusQuantity();
    window.setTimeout(() => setHighlightedId(null), highlightDurationMs);
    if (code) setLastScannedCode(code);
  };

  const handleBarcodeScan = (raw: string) => {
    const code = raw.trim();
    if (!code) return;
    const byBarcode = products.find(
      (p) => p.barcode?.toLowerCase() === code.toLowerCase(),
    );
    const bySku = products.find(
      (p) => p.sku?.toLowerCase() === code.toLowerCase(),
    );
    const match = byBarcode ?? bySku;
    if (match) {
      applyMatch(match, code);
    } else {
      setLastScannedCode(code);
      setNotFoundOpen(true);
    }
  };

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <>
      <div ref={containerRef} className="relative min-w-[200px]">
        <div className="relative flex gap-1">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={inputRef}
              data-product-search
              value={query}
              placeholder={labels.searchProduct}
              className={cn(
                "pl-8 pr-8 transition-colors",
                highlightedId && value === highlightedId && "ring-2 ring-emerald-500",
              )}
              disabled={disabled}
              onFocus={() => setOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
                if (!e.target.value) onSelect("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (filtered.length === 1) {
                    applyMatch(filtered[0]);
                  } else {
                    handleBarcodeScan(query);
                  }
                }
                if (e.key === "Escape") setOpen(false);
              }}
            />
            <Barcode
              className="absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-label={labels.barcodeHint}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={disabled}
            onClick={() => setCameraOpen(true)}
            title={labels.cameraScan}
          >
            <Camera className="size-4" />
          </Button>
        </div>
        {open && filtered.length > 0 && (
          <div className="absolute z-50 mt-1 max-h-48 w-full overflow-auto rounded-md border bg-popover shadow-md">
            {filtered.map((p) => (
              <button
                key={p.id}
                type="button"
                className={cn(
                  "flex w-full flex-col px-3 py-2 text-left text-sm hover:bg-muted",
                  highlightedId === p.id && "bg-emerald-500/10",
                )}
                onClick={() => applyMatch(p)}
              >
                <span className="font-medium">{p.name}</span>
                <span className="text-xs text-muted-foreground">
                  {p.sku ? `SKU: ${p.sku}` : ""}
                  {p.barcode ? ` · ${p.barcode}` : ""}
                  {` · Stock: ${p.currentStock} ${p.unit}`}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <CameraScannerDialog
        open={cameraOpen}
        onOpenChange={setCameraOpen}
        onScan={handleBarcodeScan}
        labels={{
          title: labels.cameraTitle,
          hint: labels.cameraHint,
          close: labels.close,
        }}
      />

      <ProductNotFoundDialog
        open={notFoundOpen}
        barcode={lastScannedCode}
        onOpenChange={setNotFoundOpen}
        onScanAgain={() => {
          setNotFoundOpen(false);
          inputRef.current?.focus();
        }}
        labels={{
          title: labels.notFoundTitle,
          description: labels.notFoundDescription,
          createProduct: labels.createProduct,
          scanAgain: labels.scanAgain,
        }}
      />
    </>
  );
}
