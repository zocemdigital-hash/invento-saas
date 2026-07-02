"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import { useCallback, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { createPurchaseOrderAction } from "@/actions/purchase-orders";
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
  calculateLineTotal,
  calculateOrderTotals,
  type PurchaseOrderFormItem,
} from "@/types/purchase-orders";

interface SupplierOption {
  id: string;
  companyName: string;
}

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
  purchasePrice: number;
  vatRate: number;
  locationId: string | null;
}

interface PurchaseOrderFormLabels extends ProductSearchInputLabels {
  sectionHeader: string;
  sectionProducts: string;
  supplier: string;
  warehouse: string;
  expectedDelivery: string;
  reference: string;
  notes: string;
  product: string;
  quantity: string;
  unit: string;
  purchasePrice: string;
  vatRate: string;
  discount: string;
  lineTotal: string;
  subtotal: string;
  vatTotal: string;
  discountTotal: string;
  grandTotal: string;
  addProduct: string;
  removeRow: string;
  saveDraft: string;
  send: string;
  cancel: string;
  successCreate: string;
  successDraft: string;
  errorGeneric: string;
}

interface PurchaseOrderFormProps {
  suppliers: SupplierOption[];
  locations: LocationOption[];
  products: ProductOption[];
  labels: PurchaseOrderFormLabels;
}

const emptyRow = (): PurchaseOrderFormItem => ({
  productId: "",
  quantityOrdered: 1,
  unit: "pcs",
  purchasePrice: 0,
  vatRate: 0,
  discount: 0,
});

export function PurchaseOrderForm({
  suppliers,
  locations,
  products,
  labels,
}: PurchaseOrderFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [supplierId, setSupplierId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<PurchaseOrderFormItem[]>([emptyRow()]);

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
    patch: Partial<PurchaseOrderFormItem>,
  ) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const updated = { ...item, ...patch };
        if (patch.productId) {
          const product = getProduct(patch.productId);
          if (product) {
            updated.unit = product.unit;
            updated.purchasePrice = product.purchasePrice;
            updated.vatRate = product.vatRate;
          }
        }
        return updated;
      }),
    );
  };

  const addRow = () => setItems((prev) => [...prev, emptyRow()]);
  const removeRow = (index: number) =>
    setItems((prev) => prev.filter((_, i) => i !== index));

  const validItems = useMemo(
    () => items.filter((i) => i.productId),
    [items],
  );

  const totals = useMemo(
    () => calculateOrderTotals(validItems),
    [validItems],
  );

  const submit = (status: "DRAFT" | "SENT") => {
    startTransition(async () => {
      if (!supplierId || !locationId) {
        toast.error(labels.errorGeneric);
        return;
      }

      if (validItems.length === 0) {
        toast.error(labels.errorGeneric);
        return;
      }

      const result = await createPurchaseOrderAction({
        supplierId,
        locationId,
        expectedDeliveryDate: expectedDeliveryDate || undefined,
        referenceNumber: referenceNumber || undefined,
        notes: notes || undefined,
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
          ? `/dashboard/inventory/purchase-orders/${result.data.id}`
          : "/dashboard/inventory/purchase-orders",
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
            <Label>{labels.supplier}</Label>
            <Select value={supplierId || undefined} onValueChange={setSupplierId}>
              <SelectTrigger>
                <SelectValue placeholder={labels.selectPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {suppliers.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.companyName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{labels.warehouse}</Label>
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
            <Label>{labels.expectedDelivery}</Label>
            <Input
              type="date"
              value={expectedDeliveryDate}
              onChange={(e) => setExpectedDeliveryDate(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>{labels.reference}</Label>
            <Input
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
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
                <TableHead>{labels.quantity}</TableHead>
                <TableHead>{labels.unit}</TableHead>
                <TableHead>{labels.purchasePrice}</TableHead>
                <TableHead>{labels.vatRate}</TableHead>
                <TableHead>{labels.discount}</TableHead>
                <TableHead className="text-right">{labels.lineTotal}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, index) => {
                const lineTotal =
                  item.productId
                    ? calculateLineTotal(
                        item.quantityOrdered,
                        item.purchasePrice,
                        item.vatRate,
                        item.discount,
                      )
                    : 0;
                return (
                  <TableRow key={index}>
                    <TableCell>
                      <ProductSearchInput
                        products={locationProducts.map((p) => ({
                          ...p,
                          currentStock: 0,
                        }))}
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
                        min={0.001}
                        step="any"
                        className="w-24"
                        value={item.quantityOrdered || ""}
                        onChange={(e) =>
                          updateItem(index, {
                            quantityOrdered: Number(e.target.value),
                          })
                        }
                      />
                    </TableCell>
                    <TableCell>{item.unit}</TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        className="w-28"
                        value={item.purchasePrice || ""}
                        onChange={(e) =>
                          updateItem(index, {
                            purchasePrice: Number(e.target.value),
                          })
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        className="w-20"
                        value={item.vatRate || ""}
                        onChange={(e) =>
                          updateItem(index, {
                            vatRate: Number(e.target.value),
                          })
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        className="w-24"
                        value={item.discount || ""}
                        onChange={(e) =>
                          updateItem(index, {
                            discount: Number(e.target.value),
                          })
                        }
                      />
                    </TableCell>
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
          <div className="mt-4 space-y-1 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>{labels.subtotal}</span>
              <span>{formatCurrency(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>{labels.vatTotal}</span>
              <span>{formatCurrency(totals.vatTotal)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>{labels.discountTotal}</span>
              <span>{formatCurrency(totals.discountTotal)}</span>
            </div>
            <div className="flex justify-between font-semibold text-base pt-2 border-t">
              <span>{labels.grandTotal}</span>
              <span>{formatCurrency(totals.grandTotal)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2 justify-end">
        <Button
          variant="outline"
          onClick={() => router.push("/dashboard/inventory/purchase-orders")}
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
        <Button onClick={() => submit("SENT")} disabled={isPending}>
          {labels.send}
        </Button>
      </div>
    </div>
  );
}
