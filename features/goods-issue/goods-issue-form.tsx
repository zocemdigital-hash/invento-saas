"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { createGoodsIssueAction } from "@/actions/goods-issues";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProductSearchInput } from "@/features/inventory/product-search-input";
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
  calculateIssueGrandTotal,
  calculateIssueLineTotal,
  type GoodsIssueFormItem,
} from "@/types/goods-issues";
import type { GoodsIssueDepartment } from "@prisma/client";

interface ProductOption {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  unit: string;
  purchasePrice: number;
  currentStock: number;
  minimumStock: number;
}

interface GoodsIssueFormLabels {
  sectionHeader: string;
  sectionProducts: string;
  sectionTotals: string;
  issueNumber: string;
  issueNumberAuto: string;
  department: string;
  employee: string;
  issueDate: string;
  notes: string;
  product: string;
  searchProduct: string;
  barcodeHint: string;
  quantity: string;
  currentStock: string;
  unit: string;
  costPrice: string;
  total: string;
  addProduct: string;
  removeRow: string;
  grandTotal: string;
  saveDraft: string;
  complete: string;
  cancel: string;
  selectPlaceholder: string;
  successCreate: string;
  successDraft: string;
  errorGeneric: string;
  exceedsStock: string;
  lowStock: string;
  belowMinimum: string;
  keyboardHint: string;
  cameraScan: string;
  cameraTitle: string;
  cameraHint: string;
  close: string;
  notFoundTitle: string;
  notFoundDescription: string;
  createProduct: string;
  scanAgain: string;
  departments: Record<GoodsIssueDepartment, string>;
}

interface GoodsIssueFormProps {
  products: ProductOption[];
  allowNegativeStock: boolean;
  availableDepartments: GoodsIssueDepartment[];
  labels: GoodsIssueFormLabels;
}

const emptyRow = (): GoodsIssueFormItem => ({
  productId: "",
  quantity: 1,
  unit: "pcs",
  costPrice: 0,
});

export function GoodsIssueForm({
  products,
  allowNegativeStock,
  availableDepartments,
  labels,
}: GoodsIssueFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [department, setDepartment] = useState<GoodsIssueDepartment>(
    availableDepartments[0] ?? "KITCHEN",
  );
  const [employeeName, setEmployeeName] = useState("");
  const [issueDate, setIssueDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<GoodsIssueFormItem[]>([emptyRow()]);

  const grandTotal = useMemo(() => calculateIssueGrandTotal(items), [items]);

  const getProduct = useCallback(
    (productId: string) => products.find((p) => p.id === productId),
    [products],
  );

  const updateItem = (index: number, patch: Partial<GoodsIssueFormItem>) => {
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

  const getStockWarning = (item: GoodsIssueFormItem) => {
    const product = getProduct(item.productId);
    if (!product || !item.productId) return null;

    const remaining = product.currentStock - item.quantity;
    const warnings: string[] = [];

    if (!allowNegativeStock && item.quantity > product.currentStock) {
      warnings.push(labels.exceedsStock);
    }
    if (remaining <= product.minimumStock && remaining >= 0) {
      warnings.push(labels.belowMinimum);
    } else if (remaining > 0 && remaining <= product.minimumStock * 1.5) {
      warnings.push(labels.lowStock);
    }

    return warnings.length > 0 ? warnings : null;
  };

  const submit = (status: "DRAFT" | "COMPLETED") => {
    startTransition(async () => {
      const validItems = items.filter((i) => i.productId);
      if (validItems.length === 0) {
        toast.error(labels.errorGeneric);
        return;
      }

      if (status === "COMPLETED" && !allowNegativeStock) {
        for (const item of validItems) {
          const product = getProduct(item.productId);
          if (product && item.quantity > product.currentStock) {
            toast.error(labels.exceedsStock);
            return;
          }
        }
      }

      const result = await createGoodsIssueAction({
        department,
        employeeName,
        issueDate,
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
      router.push(`/dashboard/inventory/goods-issue/${result.data!.id}`);
      router.refresh();
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        submit("COMPLETED");
      }
      if (e.key === "F2") {
        e.preventDefault();
        document.querySelector<HTMLInputElement>("[data-product-search]")?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <div className="space-y-6">
      <p className="text-xs text-muted-foreground">{labels.keyboardHint}</p>

      <Card>
        <CardHeader>
          <CardTitle>{labels.sectionHeader}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2">
            <Label>{labels.issueNumber}</Label>
            <Input disabled value={labels.issueNumberAuto} />
          </div>
          <div className="space-y-2">
            <Label>{labels.department}</Label>
            <Select
              value={department}
              onValueChange={(v) => setDepartment(v as GoodsIssueDepartment)}
            >
              <SelectTrigger>
                <SelectValue placeholder={labels.selectPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {availableDepartments.map((d) => (
                  <SelectItem key={d} value={d}>
                    {labels.departments[d]}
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
              placeholder={labels.employee}
            />
          </div>
          <div className="space-y-2">
            <Label>{labels.issueDate}</Label>
            <Input
              type="date"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
            />
          </div>
          <div className="space-y-2 sm:col-span-2 lg:col-span-2">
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
          <Button type="button" variant="outline" size="sm" onClick={addRow}>
            <Plus className="size-4" />
            {labels.addProduct}
          </Button>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[220px]">{labels.product}</TableHead>
                <TableHead>{labels.quantity}</TableHead>
                <TableHead>{labels.currentStock}</TableHead>
                <TableHead>{labels.unit}</TableHead>
                <TableHead>{labels.costPrice}</TableHead>
                <TableHead className="text-right">{labels.total}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, index) => {
                const product = getProduct(item.productId);
                const warnings = getStockWarning(item);
                return (
                  <TableRow key={index}>
                    <TableCell>
                      <ProductSearchInput
                        products={products}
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
                      {warnings && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {warnings.map((w) => (
                            <Badge
                              key={w}
                              variant="warning"
                              className="text-xs gap-1"
                            >
                              <AlertTriangle className="size-3" />
                              {w}
                            </Badge>
                          ))}
                        </div>
                      )}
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
                    <TableCell className="text-sm text-muted-foreground">
                      {product
                        ? `${product.currentStock} ${product.unit}`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <Input
                        className="w-16"
                        value={item.unit}
                        onChange={(e) =>
                          updateItem(index, { unit: e.target.value })
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        className="w-24"
                        value={item.costPrice}
                        onChange={(e) =>
                          updateItem(index, {
                            costPrice: Number(e.target.value),
                          })
                        }
                      />
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(
                        calculateIssueLineTotal(item.quantity, item.costPrice),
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
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Card className="w-full sm:w-72 py-4">
          <CardContent className="px-4">
            <div className="flex justify-between font-semibold">
              <span>{labels.grandTotal}</span>
              <span>{formatCurrency(grandTotal)}</span>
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
