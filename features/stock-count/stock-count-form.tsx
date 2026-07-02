"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { createStockCountAction, updateStockCountAction } from "@/actions/stock-counts";
import {
  BarcodeInput,
  type BarcodeInputHandle,
} from "@/components/barcode-input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { StockCountProductFilters } from "@/features/stock-count/stock-count-product-filters";
import { useStockCountFilters } from "@/hooks/use-stock-count-filters";
import {
  computeStockCountStats,
  differenceColorClass,
  incrementCountedQuantity,
} from "@/lib/stock-count/count-stats";
import { cn } from "@/lib/utils";
import type { StockCountFormItem } from "@/types/stock-counts";

interface LocationOption {
  id: string;
  name: string;
}

interface ProductOption {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  unit: string;
  currentStock: number;
  purchasePrice: number;
  locationId: string | null;
}

interface StockCountFormLabels {
  sectionHeader: string;
  sectionProducts: string;
  location: string;
  employee: string;
  notes: string;
  product: string;
  sku: string;
  barcode: string;
  expected: string;
  counted: string;
  difference: string;
  variance: string;
  unit: string;
  saveDraft: string;
  saveInProgress: string;
  complete: string;
  cancel: string;
  signature: string;
  signatureHint: string;
  successCreate: string;
  successDraft: string;
  errorGeneric: string;
  loadProducts: string;
  noProducts: string;
  scanBarcode: string;
  scanPlaceholder: string;
  unknownBarcode: string;
  statsProductsCounted: string;
  statsTotalUnits: string;
  statsWithDifferences: string;
  statsCompletion: string;
  selectPlaceholder: string;
  filterShow: string;
  filterAll: string;
  filterNotCounted: string;
  filterDifferencesOnly: string;
  filterEmpty: string;
}

interface StockCountFormProps {
  locations: LocationOption[];
  products: ProductOption[];
  labels: StockCountFormLabels;
  countId?: string;
  initialValues?: {
    locationId: string;
    employeeName: string;
    notes?: string;
    employeeSignature?: string;
    items: StockCountFormItem[];
  };
}

const HIGHLIGHT_MS = 1000;

export function StockCountForm({
  locations,
  products,
  labels,
  countId,
  initialValues,
}: StockCountFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const barcodeRef = useRef<BarcodeInputHandle>(null);

  const [locationId, setLocationId] = useState(initialValues?.locationId ?? "");
  const [employeeName, setEmployeeName] = useState(initialValues?.employeeName ?? "");
  const [notes, setNotes] = useState(initialValues?.notes ?? "");
  const [employeeSignature, setEmployeeSignature] = useState(
    initialValues?.employeeSignature ?? "",
  );
  const [items, setItems] = useState<StockCountFormItem[]>(initialValues?.items ?? []);
  const [highlightedProductId, setHighlightedProductId] = useState<
    string | null
  >(null);

  const loadProductsAtLocation = (locId: string) => {
    setLocationId(locId);
    const atLocation = products.filter((p) => p.locationId === locId);
    setItems(
      atLocation.map((p) => ({
        productId: p.id,
        expectedQuantity: p.currentStock,
        countedQuantity: undefined,
        unit: p.unit,
        costPrice: p.purchasePrice,
      })),
    );
    setHighlightedProductId(null);
  };

  const productById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products],
  );

  const locationProducts = useMemo(
    () => products.filter((p) => p.locationId === locationId),
    [products, locationId],
  );

  const stats = useMemo(() => computeStockCountStats(items), [items]);
  const { filter, setFilter, counts, filteredItems } =
    useStockCountFilters(items);

  const updateCounted = (productId: string, raw: string) => {
    const counted = raw === "" ? undefined : Number(raw);
    setItems((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, countedQuantity: counted } : item,
      ),
    );
  };

  const highlightRow = useCallback((productId: string) => {
    setHighlightedProductId(productId);
    window.setTimeout(() => setHighlightedProductId(null), HIGHLIGHT_MS);
  }, []);

  const scrollToProduct = (productId: string) => {
    document
      .querySelector(`[data-product-id="${productId}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleBarcodeMatch = useCallback(
    (productId: string) => {
      setItems((prev) => {
        const index = prev.findIndex((item) => item.productId === productId);
        if (index < 0) return prev;
        return prev.map((item, i) =>
          i === index
            ? {
                ...item,
                countedQuantity: incrementCountedQuantity(
                  item.countedQuantity,
                ),
              }
            : item,
        );
      });
      highlightRow(productId);
      scrollToProduct(productId);
    },
    [highlightRow],
  );

  const handleUnknownBarcode = useCallback(
    (_barcode: string) => {
      toast.error(labels.unknownBarcode);
    },
    [labels.unknownBarcode],
  );

  const totalVariance = useMemo(
    () =>
      items.reduce((sum, item) => {
        if (item.countedQuantity == null) return sum;
        const diff = item.countedQuantity - item.expectedQuantity;
        return sum + Math.round(diff * item.costPrice * 100) / 100;
      }, 0),
    [items],
  );

  const submit = useCallback(
    (status: "DRAFT" | "IN_PROGRESS" | "COMPLETED") => {
      startTransition(async () => {
        if (!locationId) {
          toast.error(labels.errorGeneric);
          return;
        }
        if (!employeeName.trim()) {
          toast.error(labels.errorGeneric);
          return;
        }
        if (items.length === 0) {
          toast.error(labels.noProducts);
          return;
        }
        if (status === "COMPLETED") {
          if (items.some((i) => i.countedQuantity == null)) {
            toast.error(labels.errorGeneric);
            return;
          }
          if (!employeeSignature.trim()) {
            toast.error(labels.signatureHint);
            return;
          }
        }

        const payload = {
          locationId,
          employeeName,
          notes,
          employeeSignature:
            status === "COMPLETED" ? employeeSignature : undefined,
          status,
          items,
        };

        const result = countId
          ? await updateStockCountAction(countId, payload)
          : await createStockCountAction(payload);

        if (!result.success) {
          toast.error(result.error ?? labels.errorGeneric);
          return;
        }

        toast.success(
          status === "DRAFT" ? labels.successDraft : labels.successCreate,
        );
        router.push(
          result.data
            ? `/dashboard/inventory/stock-count/${result.data.id}`
            : "/dashboard/inventory/stock-count",
        );
        router.refresh();
      });
    },
    [
      locationId,
      employeeName,
      notes,
      employeeSignature,
      items,
      labels,
      router,
    ],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "F2") {
        event.preventDefault();
        barcodeRef.current?.focus();
        return;
      }
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        submit("COMPLETED");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [submit]);

  const productsReady = Boolean(locationId) && items.length > 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{labels.sectionHeader}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{labels.location}</Label>
            <Select
              value={locationId || undefined}
              onValueChange={loadProductsAtLocation}
            >
              <SelectTrigger>
                <SelectValue placeholder={labels.selectPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {locations.map((loc) => (
                  <SelectItem key={loc.id} value={loc.id}>
                    {loc.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{labels.employee}</Label>
            <Input
              value={employeeName}
              onChange={(e) => setEmployeeName(e.target.value)}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>{labels.notes}</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{labels.sectionProducts}</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {!locationId ? (
            <p className="text-sm text-muted-foreground">
              {labels.loadProducts}
            </p>
          ) : items.length === 0 ? (
            <p className="text-sm text-muted-foreground">{labels.noProducts}</p>
          ) : (
            <>
              <BarcodeInput
                ref={barcodeRef}
                label={labels.scanBarcode}
                placeholder={labels.scanPlaceholder}
                products={locationProducts}
                onMatch={(product) => handleBarcodeMatch(product.id)}
                onUnknown={handleUnknownBarcode}
                autoFocus
              />

              <div className="mb-4 mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <StatTile
                  label={labels.statsProductsCounted}
                  value={String(stats.productsCounted)}
                />
                <StatTile
                  label={labels.statsTotalUnits}
                  value={String(stats.totalCountedUnits)}
                />
                <StatTile
                  label={labels.statsWithDifferences}
                  value={String(stats.productsWithDifferences)}
                />
                <StatTile
                  label={labels.statsCompletion}
                  value={`${stats.completionPercent}%`}
                />
              </div>

              <div className="mb-4">
                <StockCountProductFilters
                  filter={filter}
                  counts={counts}
                  onFilterChange={setFilter}
                  labels={{
                    show: labels.filterShow,
                    all: labels.filterAll,
                    notCounted: labels.filterNotCounted,
                    differencesOnly: labels.filterDifferencesOnly,
                  }}
                />
              </div>

              {filteredItems.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  {labels.filterEmpty}
                </p>
              ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{labels.product}</TableHead>
                    <TableHead>{labels.sku}</TableHead>
                    <TableHead>{labels.barcode}</TableHead>
                    <TableHead>{labels.expected}</TableHead>
                    <TableHead>{labels.counted}</TableHead>
                    <TableHead>{labels.difference}</TableHead>
                    <TableHead>{labels.unit}</TableHead>
                    <TableHead className="text-right">
                      {labels.variance}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.map((item) => {
                    const product = productById.get(item.productId);
                    const diff =
                      item.countedQuantity != null
                        ? item.countedQuantity - item.expectedQuantity
                        : null;
                    const variance =
                      diff != null
                        ? Math.round(diff * item.costPrice * 100) / 100
                        : null;
                    const isHighlighted =
                      highlightedProductId === item.productId;

                    return (
                      <TableRow
                        key={item.productId}
                        data-product-id={item.productId}
                        className={cn(
                          "transition-colors",
                          isHighlighted && "bg-emerald-500/15",
                        )}
                      >
                        <TableCell className="font-medium">
                          {product?.name ?? item.productId}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {product?.sku ?? "—"}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {product?.barcode ?? "—"}
                        </TableCell>
                        <TableCell>{item.expectedQuantity}</TableCell>
                        <TableCell>
                          <Input
                            data-count-product={item.productId}
                            type="number"
                            min={0}
                            step="any"
                            className="w-24"
                            value={
                              item.countedQuantity != null
                                ? item.countedQuantity
                                : ""
                            }
                            onChange={(e) =>
                              updateCounted(item.productId, e.target.value)
                            }
                          />
                        </TableCell>
                        <TableCell>
                          {diff != null ? (
                            <span className={differenceColorClass(diff)}>
                              {diff > 0 ? `+${diff}` : diff}
                            </span>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell className="text-right">
                          {variance != null ? formatCurrency(variance) : "—"}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              )}
              {productsReady && (
                <div className="mt-4 flex justify-end font-semibold">
                  {labels.variance}: {formatCurrency(totalVariance)}
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{labels.signature}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {labels.signatureHint}
          </p>
          <Input
            value={employeeSignature}
            onChange={(e) => setEmployeeSignature(e.target.value)}
            placeholder={labels.signature}
          />
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        <Button
          variant="outline"
          onClick={() => router.push("/dashboard/inventory/stock-count")}
          disabled={isPending}
        >
          {labels.cancel}
        </Button>
        <Button
          variant="secondary"
          onClick={() => submit("DRAFT")}
          disabled={isPending}
        >
          {labels.saveDraft}
        </Button>
        <Button
          variant="secondary"
          onClick={() => submit("IN_PROGRESS")}
          disabled={isPending}
        >
          {labels.saveInProgress}
        </Button>
        <Button onClick={() => submit("COMPLETED")} disabled={isPending}>
          {labels.complete}
        </Button>
      </div>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-muted/30 px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}
