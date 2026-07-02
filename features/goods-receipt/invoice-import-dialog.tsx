"use client";

import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  FileUp,
  Loader2,
  SkipForward,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import {
  confirmInvoiceImportAction,
  createSupplierAction,
  extractInvoiceAction,
} from "@/actions/goods-receipts";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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
import { MatchConfidenceBadge } from "@/features/goods-receipt/match-confidence-badge";
import type {
  InvoiceImportPreview,
  MatchedInvoiceLine,
} from "@/types/goods-receipts";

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

interface ProductOption {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  unit: string;
}

export interface InvoiceImportDialogLabels {
  title: string;
  description: string;
  uploadTitle: string;
  uploadHint: string;
  extracting: string;
  previewTitle: string;
  supplier: string;
  createSupplier: string;
  invoiceNumber: string;
  invoiceDate: string;
  deliveryDate: string;
  location: string;
  product: string;
  quantity: string;
  price: string;
  match: string;
  action: string;
  actionAuto: string;
  actionConfirm: string;
  actionCreate: string;
  actionSkip: string;
  actionMap: string;
  confidenceHigh: string;
  confidenceMedium: string;
  confidenceLow: string;
  confidenceNone: string;
  confirm: string;
  cancel: string;
  selectPlaceholder: string;
  success: string;
  error: string;
  mapToProduct: string;
}

interface InvoiceImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suppliers: SupplierOption[];
  locations: LocationOption[];
  categories: CategoryOption[];
  products: ProductOption[];
  labels: InvoiceImportDialogLabels;
}

type Step = "upload" | "extracting" | "preview" | "confirming";

export function InvoiceImportDialog({
  open,
  onOpenChange,
  suppliers,
  locations,
  categories,
  products,
  labels,
}: InvoiceImportDialogProps) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("upload");
  const [progress, setProgress] = useState(0);
  const [preview, setPreview] = useState<InvoiceImportPreview | null>(null);
  const [lines, setLines] = useState<MatchedInvoiceLine[]>([]);
  const [locationId, setLocationId] = useState(locations[0]?.id ?? "");
  const [supplierId, setSupplierId] = useState("");
  const [fileName, setFileName] = useState("");
  const [isPending, startTransition] = useTransition();

  const defaultCategoryId = categories[0]?.id ?? "";

  const reset = useCallback(() => {
    setStep("upload");
    setProgress(0);
    setPreview(null);
    setLines([]);
    setSupplierId("");
    setFileName("");
  }, []);

  const handleClose = (value: boolean) => {
    if (!value) reset();
    onOpenChange(value);
  };

  const handleFile = (file: File) => {
    setFileName(file.name);
    setStep("extracting");
    setProgress(20);

    const formData = new FormData();
    formData.append("file", file);

    startTransition(async () => {
      setProgress(50);
      const result = await extractInvoiceAction(formData);
      setProgress(90);

      if (!result.success || !result.data) {
        toast.error(
          !result.success ? result.error : labels.error,
        );
        setStep("upload");
        setProgress(0);
        return;
      }

      setPreview(result.data);
      setLines(result.data.lines);
      setSupplierId(result.data.supplierMatch?.id ?? "");
      setProgress(100);
      setStep("preview");
    });
  };

  const updateLine = (index: number, patch: Partial<MatchedInvoiceLine>) => {
    setLines((prev) =>
      prev.map((line, i) => (i === index ? { ...line, ...patch } : line)),
    );
  };

  const handleConfirm = () => {
    if (!locationId || !defaultCategoryId) {
      toast.error(labels.error);
      return;
    }

    setStep("confirming");
    startTransition(async () => {
      let finalSupplierId = supplierId;

      if (!finalSupplierId && preview?.newSupplierName) {
        const supplierResult = await createSupplierAction(preview.newSupplierName);
        if (supplierResult.success && supplierResult.data) {
          finalSupplierId = supplierResult.data.id;
        }
      }

      const newProducts = lines
        .filter((l) => l.action === "create")
        .map((l) => ({
          tempKey: `new-${l.name}-${l.sku ?? ""}`,
          name: l.name,
          sku: l.sku,
          barcode: l.barcode,
          unit: l.unit ?? "pcs",
          purchasePrice: l.purchasePrice,
          categoryId: defaultCategoryId,
        }));

      const result = await confirmInvoiceImportAction({
        locationId,
        supplierId: finalSupplierId || undefined,
        newSupplierName: preview?.newSupplierName,
        invoiceNumber: preview?.extracted.invoiceNumber,
        invoiceDate: preview?.extracted.invoiceDate,
        deliveryDate: preview?.extracted.deliveryDate,
        invoiceFileName: fileName,
        lines,
        newProducts,
      });

      if (!result.success) {
        toast.error(result.error ?? labels.error);
        setStep("preview");
        return;
      }

      toast.success(labels.success);
      handleClose(false);
      router.push(`/dashboard/inventory/goods-receipt/${result.data!.id}`);
      router.refresh();
    });
  };

  const confidenceLabels = {
    high: labels.confidenceHigh,
    medium: labels.confidenceMedium,
    low: labels.confidenceLow,
    none: labels.confidenceNone,
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-5 text-primary" />
            {labels.title}
          </DialogTitle>
          <DialogDescription>{labels.description}</DialogDescription>
        </DialogHeader>

        {step === "upload" && (
          <div className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/25 bg-muted/20 px-6 py-16 transition-colors hover:border-primary/50 hover:bg-muted/40">
              <FileUp className="mb-4 size-10 text-muted-foreground" />
              <p className="font-medium">{labels.uploadTitle}</p>
              <p className="mt-1 text-sm text-muted-foreground">{labels.uploadHint}</p>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.heic,.heif"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                }}
              />
            </label>
          </div>
        )}

        {(step === "extracting" || step === "confirming") && (
          <div className="space-y-4 py-8">
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="size-5 animate-spin" />
              {step === "extracting" ? labels.extracting : labels.confirm}
            </div>
            <Progress value={step === "confirming" ? 100 : progress} />
          </div>
        )}

        {step === "preview" && preview && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1">
                <Label>{labels.supplier}</Label>
                {preview.supplierMatch ? (
                  <Select value={supplierId} onValueChange={setSupplierId}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {suppliers.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.companyName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="rounded-md border px-3 py-2 text-sm">
                    {preview.newSupplierName}{" "}
                    <span className="text-muted-foreground">({labels.createSupplier})</span>
                  </div>
                )}
              </div>
              <div className="space-y-1">
                <Label>{labels.invoiceNumber}</Label>
                <Input defaultValue={preview.extracted.invoiceNumber ?? ""} readOnly />
              </div>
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
            </div>

            <div className="rounded-xl border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{labels.product}</TableHead>
                    <TableHead>{labels.quantity}</TableHead>
                    <TableHead>{labels.price}</TableHead>
                    <TableHead>{labels.match}</TableHead>
                    <TableHead>{labels.action}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lines.map((line, index) => (
                    <TableRow
                      key={index}
                      className={
                        line.matchConfidence === "low"
                          ? "bg-red-500/5"
                          : undefined
                      }
                    >
                      <TableCell className="font-medium">{line.name}</TableCell>
                      <TableCell>{line.quantity}</TableCell>
                      <TableCell>{line.purchasePrice.toFixed(2)} €</TableCell>
                      <TableCell>
                        <MatchConfidenceBadge
                          confidence={line.matchConfidence}
                          score={line.matchScore}
                          labels={confidenceLabels}
                        />
                        {line.matchedProductName && (
                          <p className="mt-1 text-xs text-muted-foreground truncate max-w-[120px]">
                            → {line.matchedProductName}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={line.action}
                          onValueChange={(v) =>
                            updateLine(index, {
                              action: v as MatchedInvoiceLine["action"],
                            })
                          }
                        >
                          <SelectTrigger className="w-36">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="auto">{labels.actionAuto}</SelectItem>
                            <SelectItem value="confirm">{labels.actionConfirm}</SelectItem>
                            <SelectItem value="create">{labels.actionCreate}</SelectItem>
                            <SelectItem value="map">{labels.actionMap}</SelectItem>
                            <SelectItem value="skip">{labels.actionSkip}</SelectItem>
                          </SelectContent>
                        </Select>
                        {line.action === "map" && (
                          <Select
                            value={line.mapToProductId ?? ""}
                            onValueChange={(v) =>
                              updateLine(index, { mapToProductId: v })
                            }
                          >
                            <SelectTrigger className="mt-1 w-36">
                              <SelectValue placeholder={labels.mapToProduct} />
                            </SelectTrigger>
                            <SelectContent>
                              {products.map((p) => (
                                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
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
            <Button onClick={handleConfirm} disabled={isPending}>
              <Check className="size-4" />
              {labels.confirm}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
