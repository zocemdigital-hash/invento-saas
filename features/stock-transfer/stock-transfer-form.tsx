"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { createStockTransferAction } from "@/actions/stock-transfers";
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
import type { StockTransferFormItem } from "@/types/stock-transfers";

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

interface StockTransferFormLabels extends ProductSearchInputLabels {
  sectionHeader: string;
  sectionProducts: string;
  source: string;
  destination: string;
  notes: string;
  product: string;
  quantity: string;
  currentStock: string;
  unit: string;
  addProduct: string;
  removeRow: string;
  saveDraft: string;
  send: string;
  cancel: string;
  successCreate: string;
  successDraft: string;
  errorGeneric: string;
  exceedsStock: string;
  sameLocation: string;
}

interface StockTransferFormProps {
  locations: LocationOption[];
  products: ProductOption[];
  labels: StockTransferFormLabels;
}

const emptyRow = (): StockTransferFormItem => ({
  productId: "",
  quantity: 1,
  unit: "pcs",
  costPrice: 0,
});

export function StockTransferForm({
  locations,
  products,
  labels,
}: StockTransferFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [sourceLocationId, setSourceLocationId] = useState("");
  const [destinationLocationId, setDestinationLocationId] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<StockTransferFormItem[]>([emptyRow()]);

  const sourceProducts = useMemo(
    () => products.filter((p) => p.locationId === sourceLocationId),
    [products, sourceLocationId],
  );

  const getProduct = useCallback(
    (productId: string) => sourceProducts.find((p) => p.id === productId),
    [sourceProducts],
  );

  const updateItem = (index: number, patch: Partial<StockTransferFormItem>) => {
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

  const exceedsStock = (item: StockTransferFormItem) => {
    const product = getProduct(item.productId);
    return product != null && item.quantity > product.currentStock;
  };

  const submit = (status: "DRAFT" | "SENT") => {
    startTransition(async () => {
      if (!sourceLocationId || !destinationLocationId) {
        toast.error(labels.errorGeneric);
        return;
      }
      if (sourceLocationId === destinationLocationId) {
        toast.error(labels.sameLocation);
        return;
      }

      const validItems = items.filter((i) => i.productId);
      if (validItems.length === 0) {
        toast.error(labels.errorGeneric);
        return;
      }

      for (const item of validItems) {
        if (exceedsStock(item)) {
          toast.error(labels.exceedsStock);
          return;
        }
      }

      const result = await createStockTransferAction({
        sourceLocationId,
        destinationLocationId,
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
          ? `/dashboard/inventory/stock-transfers/${result.data.id}`
          : "/dashboard/inventory/stock-transfers",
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
            <Label>{labels.source}</Label>
            <Select value={sourceLocationId || undefined} onValueChange={setSourceLocationId}>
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
            <Label>{labels.destination}</Label>
            <Select
              value={destinationLocationId || undefined}
              onValueChange={setDestinationLocationId}
            >
              <SelectTrigger>
                <SelectValue placeholder={labels.selectPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {locations
                  .filter((loc) => loc.id !== sourceLocationId)
                  .map((loc) => (
                    <SelectItem key={loc.id} value={loc.id}>
                      {loc.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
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
          <Button type="button" variant="outline" size="sm" onClick={addRow} disabled={!sourceLocationId}>
            <Plus className="size-4" />
            {labels.addProduct}
          </Button>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{labels.product}</TableHead>
                <TableHead>{labels.quantity}</TableHead>
                <TableHead>{labels.currentStock}</TableHead>
                <TableHead>{labels.unit}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, index) => {
                const product = getProduct(item.productId);
                const overStock = exceedsStock(item);
                return (
                  <TableRow key={index}>
                    <TableCell>
                      <ProductSearchInput
                        products={sourceProducts}
                        value={item.productId}
                        onSelect={(id) => updateItem(index, { productId: id })}
                        disabled={!sourceLocationId}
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
                        min={0.001}
                        step="any"
                        className="w-24"
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(index, { quantity: Number(e.target.value) })
                        }
                      />
                      {overStock && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
                          <AlertTriangle className="size-3" />
                          {labels.exceedsStock}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      {product ? `${product.currentStock} ${product.unit}` : "—"}
                    </TableCell>
                    <TableCell>{item.unit}</TableCell>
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
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2 justify-end">
        <Button
          variant="outline"
          onClick={() => router.push("/dashboard/inventory/stock-transfers")}
          disabled={isPending}
        >
          {labels.cancel}
        </Button>
        <Button variant="secondary" onClick={() => submit("DRAFT")} disabled={isPending}>
          {labels.saveDraft}
        </Button>
        <Button onClick={() => submit("SENT")} disabled={isPending}>
          {labels.send}
        </Button>
      </div>
    </div>
  );
}
