"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ProductImportMode, ProductImportSource } from "@prisma/client";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Sparkles,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import {
  confirmProductImportAction,
  downloadProductImportTemplateAction,
  parseProductAiImportAction,
  parseProductFileImportAction,
  parseProductPasteImportAction,
  revalidateProductImportRowsAction,
} from "@/actions/product-import";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { FileDropZone } from "@/features/products/bulk-import/file-drop-zone";
import {
  ImportPreviewTable,
  type ImportPreviewTableLabels,
} from "@/features/products/bulk-import/import-preview-table";
import type {
  BulkImportFormOptions,
  BulkImportPreview,
  BulkImportRow,
} from "@/types/product-import";

const BATCH_SIZE = 25;

type WizardStep = "source" | "loading" | "preview" | "importing" | "summary";
type SourceTab = "excel" | "csv" | "paste" | "ai";
type PreviewTab = "all" | "new" | "existing" | "update" | "invalid";

export interface BulkImportWizardLabels {
  downloadTemplate: string;
  tabs: { excel: string; csv: string; paste: string; ai: string };
  uploadTitle: string;
  uploadHintExcel: string;
  uploadHintCsv: string;
  uploadHintAi: string;
  pasteLabel: string;
  pasteHint: string;
  pastePlaceholder: string;
  parsePaste: string;
  defaultsTitle: string;
  defaultCategory: string;
  defaultLocation: string;
  selectPlaceholder: string;
  parsing: string;
  aiExtracting: string;
  previewTitle: string;
  previewDescription: string;
  revalidate: string;
  tabsPreview: {
    all: string;
    new: string;
    existing: string;
    update: string;
    invalid: string;
  };
  counts: { new: string; existing: string; update: string; invalid: string };
  importMode: string;
  modes: Record<ProductImportMode, string>;
  confirmImport: string;
  importing: string;
  progress: string;
  summaryTitle: string;
  summaryDescription: string;
  summary: {
    created: string;
    updated: string;
    failed: string;
    skipped: string;
    total: string;
  };
  viewProducts: string;
  importAnother: string;
  errors: Record<string, string>;
  table: ImportPreviewTableLabels;
}

interface BulkImportWizardProps {
  options: BulkImportFormOptions;
  labels: BulkImportWizardLabels;
}

interface ImportSummary {
  historyId: string;
  created: number;
  updated: number;
  failed: number;
  skipped: number;
  total: number;
}

function dedupeForMerge(rows: BulkImportRow[]): BulkImportRow[] {
  const byKey = new Map<string, BulkImportRow>();
  for (const row of rows) {
    const key =
      row.barcode?.toLowerCase() ||
      row.sku?.toLowerCase() ||
      row.name.toLowerCase();
    byKey.set(key, row);
  }
  return Array.from(byKey.values());
}

export function BulkImportWizard({ options, labels }: BulkImportWizardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [step, setStep] = useState<WizardStep>("source");
  const [sourceTab, setSourceTab] = useState<SourceTab>("excel");
  const [previewTab, setPreviewTab] = useState<PreviewTab>("all");
  const [preview, setPreview] = useState<BulkImportPreview | null>(null);
  const [rows, setRows] = useState<BulkImportRow[]>([]);
  const [pasteText, setPasteText] = useState("");
  const [defaultCategoryId, setDefaultCategoryId] = useState(
    options.categories[0]?.id ?? "",
  );
  const [defaultLocationId, setDefaultLocationId] = useState(
    options.locations[0]?.id ?? "",
  );
  const [importMode, setImportMode] =
    useState<ProductImportMode>("CREATE_ONLY");
  const [importSource, setImportSource] =
    useState<ProductImportSource>("EXCEL");
  const [fileName, setFileName] = useState<string>();
  const [importProgress, setImportProgress] = useState(0);
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  const reset = useCallback(() => {
    setStep("source");
    setPreview(null);
    setRows([]);
    setPasteText("");
    setImportProgress(0);
    setSummary(null);
    setFileName(undefined);
  }, []);

  const downloadTemplate = () => {
    startTransition(async () => {
      const result = await downloadProductImportTemplateAction();
      if (!result.success || !result.data) {
        toast.error(labels.errors.generic);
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

  const handleParseFile = (file: File, source: ProductImportSource) => {
    if (!defaultCategoryId || !defaultLocationId) {
      toast.error(labels.errors.missingDefaults);
      return;
    }

    setStep("loading");
    setImportSource(source);
    setFileName(file.name);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("defaultCategoryId", defaultCategoryId);
    formData.append("defaultLocationId", defaultLocationId);

    startTransition(async () => {
      const result =
        source === "AI"
          ? await parseProductAiImportAction(formData)
          : await parseProductFileImportAction(formData);

      if (!result.success || !result.data) {
        toast.error(!result.success ? result.error : labels.errors.generic);
        setStep("source");
        return;
      }

      setPreview(result.data);
      setRows(result.data.rows);
      setStep("preview");
    });
  };

  const handleParsePaste = () => {
    if (!defaultCategoryId || !defaultLocationId) {
      toast.error(labels.errors.missingDefaults);
      return;
    }
    if (!pasteText.trim()) {
      toast.error(labels.errors.emptyFile);
      return;
    }

    setStep("loading");
    setImportSource("PASTE");
    setFileName(undefined);

    startTransition(async () => {
      const result = await parseProductPasteImportAction({
        text: pasteText,
        defaultCategoryId,
        defaultLocationId,
      });

      if (!result.success || !result.data) {
        toast.error(!result.success ? result.error : labels.errors.generic);
        setStep("source");
        return;
      }

      setPreview(result.data);
      setRows(result.data.rows);
      setStep("preview");
    });
  };

  const handleRevalidate = () => {
    startTransition(async () => {
      const result = await revalidateProductImportRowsAction({
        rows,
        defaultCategoryId,
        defaultLocationId,
      });
      if (!result.success || !result.data) {
        toast.error(!result.success ? result.error : labels.errors.generic);
        return;
      }
      setPreview(result.data);
      setRows(result.data.rows);
    });
  };

  const handleRowChange = (rowId: string, patch: Partial<BulkImportRow>) => {
    setRows((prev) =>
      prev.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)),
    );
  };

  const filteredRows = useMemo(() => {
    switch (previewTab) {
      case "new":
        return rows.filter((r) => r.errors.length === 0 && r.status === "new");
      case "existing":
        return rows.filter(
          (r) => r.errors.length === 0 && r.status === "existing",
        );
      case "update":
        return rows.filter(
          (r) => r.errors.length === 0 && r.status === "existing",
        );
      case "invalid":
        return rows.filter((r) => r.errors.length > 0);
      default:
        return rows;
    }
  }, [rows, previewTab]);

  const handleImport = () => {
    startTransition(async () => {
      let workingRows = rows;
      if (importMode === "MERGE_DUPLICATES") {
        workingRows = dedupeForMerge(workingRows);
      }

      const revalidated = await revalidateProductImportRowsAction({
        rows: workingRows,
        defaultCategoryId,
        defaultLocationId,
      });

      if (!revalidated.success || !revalidated.data) {
        toast.error(
          !revalidated.success ? revalidated.error : labels.errors.importFailed,
        );
        return;
      }

      const importRows = revalidated.data.rows.filter(
        (r) => r.errors.length === 0,
      );
      if (importRows.length === 0) {
        toast.error(labels.errors.emptyFile);
        return;
      }

      setRows(revalidated.data.rows);
      setPreview(revalidated.data);
      setStep("importing");
      setImportProgress(0);

      const batches: BulkImportRow[][] = [];
      for (let i = 0; i < importRows.length; i += BATCH_SIZE) {
        batches.push(importRows.slice(i, i + BATCH_SIZE));
      }

      let historyId: string | undefined;
      let totalCreated = 0;
      let totalUpdated = 0;
      let totalFailed = 0;
      let totalSkipped = 0;

      for (let i = 0; i < batches.length; i++) {
        const result = await confirmProductImportAction({
          rows: batches[i],
          mode: importMode,
          source: importSource,
          fileName,
          historyId,
          batchIndex: i,
          totalBatches: batches.length,
          totalRows: importRows.length,
          isFinalBatch: i === batches.length - 1,
        });

        if (!result.success || !result.data) {
          toast.error(
            !result.success ? result.error : labels.errors.importFailed,
          );
          setStep("preview");
          return;
        }

        historyId = result.data.historyId;
        totalCreated += result.data.created;
        totalUpdated += result.data.updated;
        totalFailed += result.data.failed;
        totalSkipped += result.data.skipped;
        setImportProgress(Math.round(((i + 1) / batches.length) * 100));
      }

      setSummary({
        historyId: historyId!,
        created: totalCreated,
        updated: totalUpdated,
        failed: totalFailed,
        skipped: totalSkipped,
        total: importRows.length,
      });
      setStep("summary");
      router.refresh();
    });
  };

  const loadingLabel =
    importSource === "AI" ? labels.aiExtracting : labels.parsing;

  return (
    <div className="space-y-6">
      {step === "source" && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{labels.defaultsTitle}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>{labels.defaultCategory}</Label>
                <Select
                  value={defaultCategoryId}
                  onValueChange={setDefaultCategoryId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={labels.selectPlaceholder} />
                  </SelectTrigger>
                  <SelectContent>
                    {options.categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>{labels.defaultLocation}</Label>
                <Select
                  value={defaultLocationId}
                  onValueChange={setDefaultLocationId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={labels.selectPlaceholder} />
                  </SelectTrigger>
                  <SelectContent>
                    {options.locations.map((l) => (
                      <SelectItem key={l.id} value={l.id}>
                        {l.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <div className="inline-flex h-9 items-center rounded-lg bg-muted p-1">
              {(["excel", "csv", "paste", "ai"] as SourceTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSourceTab(tab)}
                  className={cn(
                    "inline-flex items-center justify-center rounded-md px-3 py-1 text-sm font-medium transition-all",
                    sourceTab === tab
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {labels.tabs[tab]}
                </button>
              ))}
            </div>

            {sourceTab === "excel" && (
              <div className="space-y-4">
                <Button variant="outline" onClick={downloadTemplate} disabled={isPending}>
                  <Download className="size-4" />
                  {labels.downloadTemplate}
                </Button>
                <FileDropZone
                  accept=".xlsx,.xls"
                  title={labels.uploadTitle}
                  hint={labels.uploadHintExcel}
                  disabled={isPending}
                  onFile={(file) => handleParseFile(file, "EXCEL")}
                />
              </div>
            )}

            {sourceTab === "csv" && (
              <FileDropZone
                accept=".csv"
                title={labels.uploadTitle}
                hint={labels.uploadHintCsv}
                disabled={isPending}
                onFile={(file) => handleParseFile(file, "CSV")}
              />
            )}

            {sourceTab === "paste" && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>{labels.pasteLabel}</Label>
                  <p className="text-sm text-muted-foreground">{labels.pasteHint}</p>
                  <Textarea
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder={labels.pastePlaceholder}
                    rows={8}
                    className="font-mono text-xs"
                  />
                </div>
                <Button onClick={handleParsePaste} disabled={isPending}>
                  <Upload className="size-4" />
                  {labels.parsePaste}
                </Button>
              </div>
            )}

            {sourceTab === "ai" && (
              <FileDropZone
                accept=".pdf,.jpg,.jpeg,.png,.heic,.heif,.xlsx,.xls"
                title={labels.uploadTitle}
                hint={labels.uploadHintAi}
                disabled={isPending}
                onFile={(file) => handleParseFile(file, "AI")}
              />
            )}
          </div>
        </>
      )}

      {step === "loading" && (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <Loader2 className="size-8 animate-spin text-muted-foreground" />
            <p className="text-muted-foreground">{loadingLabel}</p>
            <Progress value={60} className="w-full max-w-xs" />
          </CardContent>
        </Card>
      )}

      {step === "preview" && preview && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">{labels.previewTitle}</h2>
            <p className="text-sm text-muted-foreground">
              {labels.previewDescription}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge variant="default">
              {labels.counts.new}: {preview.newCount}
            </Badge>
            <Badge variant="secondary">
              {labels.counts.existing}: {preview.existingCount}
            </Badge>
            {preview.invalidCount > 0 && (
              <Badge variant="destructive">
                {labels.counts.invalid}: {preview.invalidCount}
              </Badge>
            )}
          </div>

          <div className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1">
            {(["all", "new", "existing", "update", "invalid"] as PreviewTab[]).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPreviewTab(tab)}
                  className={cn(
                    "inline-flex items-center justify-center rounded-md px-3 py-1 text-sm font-medium transition-all",
                    previewTab === tab
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {labels.tabsPreview[tab]}
                </button>
              ),
            )}
          </div>

          <ImportPreviewTable
            rows={filteredRows}
            options={options}
            labels={labels.table}
            onRowChange={handleRowChange}
          />

          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1 flex-1 min-w-48">
              <Label>{labels.importMode}</Label>
              <Select
                value={importMode}
                onValueChange={(v) => setImportMode(v as ProductImportMode)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(labels.modes) as ProductImportMode[]).map(
                    (mode) => (
                      <SelectItem key={mode} value={mode}>
                        {labels.modes[mode]}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" onClick={handleRevalidate} disabled={isPending}>
              {labels.revalidate}
            </Button>
            <Button variant="outline" onClick={reset}>
              {labels.importAnother}
            </Button>
            <Button onClick={handleImport} disabled={isPending}>
              <FileSpreadsheet className="size-4" />
              {labels.confirmImport}
            </Button>
          </div>
        </div>
      )}

      {step === "importing" && (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <Loader2 className="size-8 animate-spin text-muted-foreground" />
            <p className="text-muted-foreground">{labels.importing}</p>
            <Progress value={importProgress} className="w-full max-w-md" />
            <p className="text-sm text-muted-foreground">{importProgress}%</p>
          </CardContent>
        </Card>
      )}

      {step === "summary" && summary && (
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
              <CheckCircle2 className="size-6 text-green-600" />
            </div>
            <CardTitle>{labels.summaryTitle}</CardTitle>
            <CardDescription>{labels.summaryDescription}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryStat label={labels.summary.created} value={summary.created} />
              <SummaryStat label={labels.summary.updated} value={summary.updated} />
              <SummaryStat
                label={labels.summary.failed}
                value={summary.failed}
                variant="destructive"
              />
              <SummaryStat label={labels.summary.skipped} value={summary.skipped} />
            </div>
            <p className="text-center text-sm text-muted-foreground">
              {labels.summary.total}: {summary.total}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild>
                <Link href="/dashboard/products">{labels.viewProducts}</Link>
              </Button>
              <Button variant="outline" onClick={reset}>
                <Sparkles className="size-4" />
                {labels.importAnother}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function SummaryStat({
  label,
  value,
  variant,
}: {
  label: string;
  value: number;
  variant?: "destructive";
}) {
  return (
    <div className="rounded-xl border p-4 text-center">
      <p className="text-2xl font-bold">{value}</p>
      <p
        className={
          variant === "destructive"
            ? "text-sm text-destructive"
            : "text-sm text-muted-foreground"
        }
      >
        {label}
      </p>
    </div>
  );
}
