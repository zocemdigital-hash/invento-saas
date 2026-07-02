"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import { useCallback, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { createStockAdjustmentAction } from "@/actions/stock-adjustments";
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
import { ProductSearchInput, type ProductSearchInputLabels } from "@/features/inventory/product-search-input";
import {
  calculateAdjustmentGrandTotal,
  calculateAdjustmentLineTotal,
  STOCK_ADJUSTMENT_REASONS,
  type StockAdjustmentFormItem,
} from "@/types/stock-adjustments";
import type { StockAdjustmentReason } from "@prisma/client";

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

interface StockAdjustmentFormLabels extends ProductSearchInputLabels {
  sectionHeader: string;
  sectionProducts: string;
  location: string;
  reason: string;
  employee: string;
  notes: string;
  product: string;
  quantityChange: string;
  quantityBefore: string;
  unit: string;
  lineTotal: string;
  grandTotal: string;
  addProduct: string;
  removeRow: string;
  saveDraft: string;
  complete: string;
  cancel: string;
  successCreate: string;
  successDraft: string;
  errorGeneric: string;
  reasons: Record<StockAdjustmentReason, string>;
}

interface StockAdjustmentFormProps {
  locations: LocationOption[];
  products: ProductOption[];
  labels: StockAdjustmentFormLabels;
}

const emptyRow = (): StockAdjustmentFormItem => ({
  productId: "",
  quantityChange: 0,
  unit: "pcs",
  costPrice: 0,
});

export function StockAdjustmentForm({
  locations,
  products,
  labels,
}: StockAdjustmentFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [locationId, setLocationId] = useState("");
  const [reason, setReason] = useState<StockAdjustmentReason>("MANUAL_CORRECTION");
  const [employeeName, setEmployeeName] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<StockAdjustmentFormItem[]>([emptyRow()]);

  const locationProducts = useMemo(
    () => products.filter((p) => p.locationId === locationId),
    [products, locationId],
  );

  const getProduct = useCallback(
    (productId: string) => locationProducts.find((p) => p.id === productId),
    [locationProducts],
  );

  const updateItem = (
    index: number,
    patch: Partial<StockAdjustmentFormItem>,
  ) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const updated = { ...item, ...patch };
        if (patch.productId) {
          const product = getProduct(patch.productId);
          if (product) {
            updated.unit = product.unit;
            updated.costPrice = product.purchasePrice;
          }
        }
        return updated;
      }),
    );
  };

  const addRow = () => setItems((prev) => [...prev, emptyRow()]);
  const removeRow = (index: number) =>
    setItems((prev) => prev.filter((_, i) => i !== index));

  const grandTotal = useMemo(
    () => calculateAdjustmentGrandTotal(items.filter((i) => i.productId)),
    [items],
  );

  const submit = (status: "DRAFT" | "COMPLETED") => {
    startTransition(async () => {
      if (!locationId || !employeeName.trim()) {
        toast.error(labels.errorGeneric);
        return;
      }

      const validItems = items.filter((i) => i.productId && i.quantityChange !== 0);
      if (validItems.length === 0) {
        toast.error(labels.errorGeneric);
        return;
      }

      const result = await createStockAdjustmentAction({
        locationId,
        reason,
        employeeName,
        notes,
        status,
        items: validItems,
      });

      if (!result.success) {
        toast.error(result.error ?? labels.errorGeneric);
        return;
      }

      toast.success(
        status === "DRAFT" ? labels.successDraft : labels.successCreate,
      );
      router.push(
        result.data
          ? `/dashboard/inventory/stock-adjustments/${result.data.id}`
          : "/dashboard/inventory/stock-adjustments",
      );
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{labels.sectionHeader}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{labels.location}</Label>
            <Select value={locationId || undefined} onValueChange={setLocationId}>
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
            <Label>{labels.reason}</Label>
            <Select
              value={reason}
              onValueChange={(v) => setReason(v as StockAdjustmentReason)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STOCK_ADJUSTMENT_REASONS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {labels.reasons[r]}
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
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{labels.sectionProducts}</CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addRow}
            disabled={!locationId}
          >
            <Plus className="size-4" />
            {labels.addProduct}
          </Button>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{labels.product}</TableHead>
                <TableHead>{labels.quantityChange}</TableHead>
                <TableHead>{labels.quantityBefore}</TableHead>
                <TableHead>{labels.unit}</TableHead>
                <TableHead className="text-right">{labels.lineTotal}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, index) => {
                const product = getProduct(item.productId);
                const lineTotal =
                  item.productId && item.quantityChange !== 0
                    ? calculateAdjustmentLineTotal(
                        item.quantityChange,
                        item.costPrice,
                      )
                    : 0;
                return (
                  <TableRow key={index}>
                    <TableCell>
                      <ProductSearchInput
                        products={locationProducts}
                        value={item.productId}
                        onSelect={(id) => updateItem(index, { productId: id })}
                        disabled={!locationId}
                        labels={{
                          searchProduct: labels.searchProduct,
                          selectPlaceholder: labels.selectPlaceholder,
                          barcodeHint: labels.barcodeHint,
                          cameraScan: labels.cameraScan,
                          cameraTitle: labels.cameraTitle,
                          cameraHint: labels.cameraHint,
                          close: labels.close,
                          notFoundTitle: labels.notFoundTitle,
                          notFoundDescription: labels.notFoundDescription,
                          createProduct: labels.createProduct,
                          scanAgain: labels.scanAgain,
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="any"
                        className="w-28"
                        value={item.quantityChange || ""}
                        onChange={(e) =>
                          updateItem(index, {
                            quantityChange: Number(e.target.value),
                          })
                        }
                        placeholder="+/-"
                      />
                    </TableCell>
                    <TableCell>
                      {product ? product.currentStock : "—"}
                    </TableCell>
                    <TableCell>{item.unit}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(lineTotal)}
                    </TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeRow(index)}
                        disabled={items.length === 1}
                      >
                        <Trash2 className="size-4" />
                        <span className="sr-only">{labels.removeRow}</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <div className="mt-4 flex justify-end font-semibold">
            {labels.grandTotal}: {formatCurrency(grandTotal)}
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2 justify-end">
        <Button
          variant="outline"
          onClick={() => router.push("/dashboard/inventory/stock-adjustments")}
          disabled={isPending}
        >
          {labels.cancel}
        </Button>
        <Button variant="secondary" onClick={() => submit("DRAFT")} disabled={isPending}>
          {labels.saveDraft}
        </Button>
        <Button onClick={() => submit("COMPLETED")} disabled={isPending}>
          {labels.complete}
        </Button>
      </div>
    </div>
  );
}
