"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ProductSearchInput } from "@/features/inventory/product-search-input";
import { createGoodsReceiptAction } from "@/actions/goods-receipts";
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
import {
  calculateLineTotal,
  calculateReceiptTotals,
  type GoodsReceiptFormItem,
} from "@/types/goods-receipts";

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
  purchasePrice: number | { toString(): string };
  currentStock?: number;
}

interface GoodsReceiptFormLabels {
  sectionHeader: string;
  sectionProducts: string;
  sectionTotals: string;
  supplier: string;
  supplierNone: string;
  invoiceNumber: string;
  invoiceDate: string;
  deliveryDate: string;
  location: string;
  notes: string;
  product: string;
  quantity: string;
  unit: string;
  purchasePrice: string;
  vat: string;
  discount: string;
  total: string;
  addProduct: string;
  removeRow: string;
  subtotal: string;
  vatTotal: string;
  grandTotal: string;
  saveDraft: string;
  complete: string;
  cancel: string;
  selectPlaceholder: string;
  successCreate: string;
  successDraft: string;
  errorGeneric: string;
  searchProduct: string;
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

interface GoodsReceiptFormProps {
  suppliers: SupplierOption[];
  locations: LocationOption[];
  products: ProductOption[];
  labels: GoodsReceiptFormLabels;
}

const emptyRow = (): GoodsReceiptFormItem => ({
  productId: "",
  quantity: 1,
  unit: "pcs",
  purchasePrice: 0,
  vatRate: 25,
  discount: 0,
});

export function GoodsReceiptForm({
  suppliers,
  locations,
  products,
  labels,
}: GoodsReceiptFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [supplierId, setSupplierId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [locationId, setLocationId] = useState(locations[0]?.id ?? "");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<GoodsReceiptFormItem[]>([emptyRow()]);

  const totals = useMemo(() => calculateReceiptTotals(items), [items]);

  const updateItem = (index: number, patch: Partial<GoodsReceiptFormItem>) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const updated = { ...item, ...patch };
        if (patch.productId) {
          const product = products.find((p) => p.id === patch.productId);
          if (product) {
            updated.unit = product.unit;
            updated.purchasePrice = Number(product.purchasePrice);
          }
        }
        return updated;
      }),
    );
  };

  const addRow = () => setItems((prev) => [...prev, emptyRow()]);
  const removeRow = (index: number) =>
    setItems((prev) => prev.filter((_, i) => i !== index));

  const submit = (status: "DRAFT" | "COMPLETED") => {
    startTransition(async () => {
      const validItems = items.filter((i) => i.productId);
      if (validItems.length === 0) {
        toast.error(labels.errorGeneric);
        return;
      }

      const result = await createGoodsReceiptAction({
        supplierId: supplierId || undefined,
        invoiceNumber,
        invoiceDate,
        deliveryDate,
        locationId,
        notes,
        status,
        source: "MANUAL",
        items: validItems,
      });

      if (!result.success) {
        toast.error(result.error ?? labels.errorGeneric);
        return;
      }

      toast.success(
        status === "DRAFT" ? labels.successDraft : labels.successCreate,
      );
      router.push(`/dashboard/inventory/goods-receipt/${result.data!.id}`);
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{labels.sectionHeader}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2">
            <Label>{labels.supplier}</Label>
            <Select value={supplierId || "none"} onValueChange={(v) => setSupplierId(v === "none" ? "" : v)}>
              <SelectTrigger>
                <SelectValue placeholder={labels.selectPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{labels.supplierNone}</SelectItem>
                {suppliers.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.companyName}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{labels.invoiceNumber}</Label>
            <Input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>{labels.invoiceDate}</Label>
            <Input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>{labels.deliveryDate}</Label>
            <Input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>{labels.location}</Label>
            <Select value={locationId} onValueChange={setLocationId}>
              <SelectTrigger>
                <SelectValue placeholder={labels.selectPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {locations.map((l) => (
                  <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 sm:col-span-2 lg:col-span-3">
            <Label>{labels.notes}</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{labels.sectionProducts}</CardTitle>
          <Button type="button" variant="outline" size="sm" onClick={addRow}>
            <Plus className="size-4" />
            {labels.addProduct}
          </Button>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[200px]">{labels.product}</TableHead>
                <TableHead>{labels.quantity}</TableHead>
                <TableHead>{labels.unit}</TableHead>
                <TableHead>{labels.purchasePrice}</TableHead>
                <TableHead>{labels.vat}</TableHead>
                <TableHead>{labels.discount}</TableHead>
                <TableHead className="text-right">{labels.total}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <ProductSearchInput
                      products={products.map((p) => ({
                        id: p.id,
                        name: p.name,
                        sku: p.sku,
                        barcode: p.barcode ?? null,
                        unit: p.unit,
                        currentStock: p.currentStock ?? 0,
                      }))}
                      value={item.productId}
                      onSelect={(id) => updateItem(index, { productId: id })}
                      quantityInputSelector={`[data-qty-index="${index}"]`}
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
                      data-qty-index={index}
                      type="number"
                      min={0.001}
                      step="any"
                      className="w-20"
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(index, { quantity: Number(e.target.value) })
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      className="w-16"
                      value={item.unit}
                      onChange={(e) => updateItem(index, { unit: e.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      className="w-24"
                      value={item.purchasePrice}
                      onChange={(e) =>
                        updateItem(index, { purchasePrice: Number(e.target.value) })
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      className="w-16"
                      value={item.vatRate}
                      onChange={(e) =>
                        updateItem(index, { vatRate: Number(e.target.value) })
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      className="w-20"
                      value={item.discount}
                      onChange={(e) =>
                        updateItem(index, { discount: Number(e.target.value) })
                      }
                    />
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(
                      calculateLineTotal(
                        item.quantity,
                        item.purchasePrice,
                        item.vatRate,
                        item.discount,
                      ),
                    )}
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
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Card className="w-full sm:w-72 py-4">
          <CardContent className="space-y-2 px-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{labels.subtotal}</span>
              <span>{formatCurrency(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{labels.vatTotal}</span>
              <span>{formatCurrency(totals.vatTotal)}</span>
            </div>
            <div className="flex justify-between font-semibold border-t pt-2">
              <span>{labels.grandTotal}</span>
              <span>{formatCurrency(totals.grandTotal)}</span>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={isPending}
          >
            {labels.cancel}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => submit("DRAFT")}
            disabled={isPending}
          >
            {labels.saveDraft}
          </Button>
          <Button
            type="button"
            onClick={() => submit("COMPLETED")}
            disabled={isPending}
          >
            {labels.complete}
          </Button>
        </div>
      </div>
    </div>
  );
}
