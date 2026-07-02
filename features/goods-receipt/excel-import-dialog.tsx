"use client";

import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  Download,
  FileSpreadsheet,
  Loader2,
} from "lucide-react";
import { useAiImportSummary } from "@/features/ai-copilot/import-summary-toast";

import {
  confirmExcelImportAction,
  downloadExcelTemplateAction,
  parseExcelImportAction,
} from "@/actions/goods-receipts";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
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
import type { ExcelImportPreview } from "@/types/goods-receipts";

interface SupplierOption {
  id: string;
  companyName: string;
}

interface LocationOption {
  id: string;
  name: string;
}

interface CategoryOption {
  id: string;
  name: string;
}

export interface ExcelImportDialogLabels {
  title: string;
  description: string;
  downloadTemplate: string;
  uploadHint: string;
  parsing: string;
  previewTitle: string;
  row: string;
  product: string;
  quantity: string;
  price: string;
  status: string;
  valid: string;
  error: string;
  warning: string;
  location: string;
  supplier: string;
  supplierNone: string;
  confirm: string;
  cancel: string;
  selectPlaceholder: string;
  success: string;
  errorGeneric: string;
  validRows: string;
  errorRows: string;
  warningRows: string;
  willCreate: string;
  importErrorsTitle: string;
  errors: {
    missingName: string;
    missingQuantity: string;
    negativeQuantity: string;
    missingPrice: string;
    negativePrice: string;
    duplicateSku: string;
    productNotFound: string;
    locationRequired: string;
    categoryRequired: string;
    noValidRows: string;
  };
}

interface ExcelImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suppliers: SupplierOption[];
  locations: LocationOption[];
  categories: CategoryOption[];
  labels: ExcelImportDialogLabels;
}

type Step = "upload" | "parsing" | "preview" | "confirming";

export function ExcelImportDialog({
  open,
  onOpenChange,
  suppliers,
  locations,
  categories,
  labels,
}: ExcelImportDialogProps) {
  const router = useRouter();
  const showImportSummary = useAiImportSummary();
  const [step, setStep] = useState<Step>("upload");
  const [preview, setPreview] = useState<ExcelImportPreview | null>(null);
  const [locationId, setLocationId] = useState(locations[0]?.id ?? "");
  const [supplierId, setSupplierId] = useState("");
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  const defaultCategoryId = categories[0]?.id ?? "";

  const reset = useCallback(() => {
    setStep("upload");
    setPreview(null);
    setSupplierId("");
    setImportErrors([]);
  }, []);

  const handleClose = (value: boolean) => {
    if (!value) reset();
    onOpenChange(value);
  };

  const downloadTemplate = () => {
    startTransition(async () => {
      const result = await downloadExcelTemplateAction();
      if (!result.success || !result.data) {
        toast.error(labels.errorGeneric);
        return;
      }
      const bytes = Uint8Array.from(atob(result.data.base64), (c) =>
        c.charCodeAt(0),
      );
      const blob = new Blob([bytes], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = result.data.fileName;
      a.click();
      URL.revokeObjectURL(url);
    });
  };

  const handleFile = (file: File) => {
    setStep("parsing");
    setImportErrors([]);
    const formData = new FormData();
    formData.append("file", file);

    startTransition(async () => {
      const result = await parseExcelImportAction(formData);
      if (!result.success || !result.data) {
        setImportErrors([
          !result.success ? result.error : labels.errorGeneric,
        ]);
        setStep("upload");
        return;
      }
      setPreview(result.data);
      setStep("preview");
    });
  };

  const errorLabel = (code: string) =>
    labels.errors[code as keyof typeof labels.errors] ?? code;

  const handleConfirm = () => {
    setImportErrors([]);

    const clientErrors: string[] = [];

    if (!locationId) {
      clientErrors.push(labels.errors.locationRequired);
    }
    if (!defaultCategoryId) {
      clientErrors.push(labels.errors.categoryRequired);
    }
    if (!preview) {
      clientErrors.push(labels.errorGeneric);
    }

    const validRows = preview?.rows.filter((r) => r.errors.length === 0) ?? [];
    if (preview && validRows.length === 0) {
      clientErrors.push(labels.errors.noValidRows);
    }

    if (clientErrors.length > 0) {
      setImportErrors(clientErrors);
      return;
    }

    setStep("confirming");
    startTransition(async () => {
      const result = await confirmExcelImportAction({
        locationId,
        supplierId: supplierId || undefined,
        categoryId: defaultCategoryId,
        rows: validRows.map((r) => ({
          rowNumber: r.rowNumber,
          productId: r.productId,
          name: r.name,
          sku: r.sku,
          barcode: r.barcode,
          quantity: r.quantity,
          unit: r.unit,
          purchasePrice: r.purchasePrice,
          vatRate: r.vatRate,
          discount: r.discount,
        })),
      });

      if (!result.success) {
        const errors =
          result.validationErrors ??
          (result.error ? result.error.split("\n").filter(Boolean) : []);
        setImportErrors(
          errors.length > 0 ? errors : [result.error ?? labels.errorGeneric],
        );
        setStep("preview");
        return;
      }

      toast.success(labels.success);

      const newProducts = validRows.filter(
        (r) =>
          r.productId?.startsWith("excel-") ||
          r.productId?.startsWith("new-") ||
          r.warnings.includes("productNotFound"),
      ).length;

      await showImportSummary({
        imported: validRows.length,
        newProducts,
        priceIncreases: 0,
        priceDecreases: 0,
      });

      handleClose(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="size-5" />
            {labels.title}
          </DialogTitle>
          <DialogDescription>{labels.description}</DialogDescription>
        </DialogHeader>

        {importErrors.length > 0 && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          >
            <p className="mb-2 flex items-center gap-2 font-medium">
              <AlertTriangle className="size-4 shrink-0" />
              {labels.importErrorsTitle}
            </p>
            <ul className="list-disc space-y-1 pl-5">
              {importErrors.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </div>
        )}

        {step === "upload" && (
          <div className="space-y-4">
            <Button variant="outline" onClick={downloadTemplate} disabled={isPending}>
              <Download className="size-4" />
              {labels.downloadTemplate}
            </Button>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 hover:bg-muted/30">
              <FileSpreadsheet className="mb-3 size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">{labels.uploadHint}</p>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                }}
              />
            </label>
          </div>
        )}

        {(step === "parsing" || step === "confirming") && (
          <div className="space-y-4 py-8">
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="size-5 animate-spin" />
              {step === "parsing" ? labels.parsing : labels.confirm}
            </div>
            <Progress value={step === "confirming" ? 100 : 60} />
          </div>
        )}

        {step === "preview" && preview && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="default">
                {labels.validRows}: {preview.validCount}
              </Badge>
              {preview.warningCount > 0 && (
                <Badge variant="secondary">
                  {labels.warningRows}: {preview.warningCount}
                </Badge>
              )}
              {preview.errorCount > 0 && (
                <Badge variant="destructive">
                  {labels.errorRows}: {preview.errorCount}
                </Badge>
              )}
            </div>
            {preview.warningCount > 0 && (
              <p className="text-sm text-muted-foreground">{labels.willCreate}</p>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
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
              <div className="space-y-1">
                <Label>{labels.supplier}</Label>
                <Select
                  value={supplierId || "none"}
                  onValueChange={(v) => setSupplierId(v === "none" ? "" : v)}
                >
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
            </div>

            <div className="rounded-xl border overflow-x-auto max-h-64">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{labels.row}</TableHead>
                    <TableHead>{labels.product}</TableHead>
                    <TableHead>{labels.quantity}</TableHead>
                    <TableHead>{labels.price}</TableHead>
                    <TableHead>{labels.status}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.rows.map((row) => (
                    <TableRow key={row.rowNumber}>
                      <TableCell>{row.rowNumber}</TableCell>
                      <TableCell>{row.name}</TableCell>
                      <TableCell>{row.quantity}</TableCell>
                      <TableCell>{row.purchasePrice.toFixed(2)} €</TableCell>
                      <TableCell>
                        {row.errors.length === 0 ? (
                          <Badge variant="default">{labels.valid}</Badge>
                        ) : (
                          <div className="flex items-start gap-1">
                            <AlertTriangle className="size-3.5 text-destructive shrink-0 mt-0.5" />
                            <span className="text-xs text-destructive">
                              {row.errors.map(errorLabel).join(", ")}
                            </span>
                          </div>
                        )}
                        {row.warnings.length > 0 && row.errors.length === 0 && (
                          <p className="text-xs text-amber-600 mt-1">
                            {row.warnings.map(errorLabel).join(", ")}
                          </p>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {step === "preview" && (
          <DialogFooter>
            <Button variant="outline" onClick={() => handleClose(false)}>
              {labels.cancel}
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={isPending || !preview?.validCount}
            >
              <Check className="size-4" />
              {labels.confirm}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
