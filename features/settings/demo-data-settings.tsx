"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";

import {
  clearDemoDataAction,
  exportDemoDataAction,
  getDemoDataStatisticsAction,
  importDemoDataAction,
  loadDemoDataAction,
  resetInventoryDataAction,
} from "@/actions/demo-data";
import type { DemoDataStatistics } from "@/services/demo-data.service";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface DemoDataSettingsProps {
  initialHasDemoData: boolean;
  initialStatistics: DemoDataStatistics | null;
  labels: {
    loadTitle: string;
    loadDescription: string;
    loadButton: string;
    clearTitle: string;
    clearDescription: string;
    clearButton: string;
    resetTitle: string;
    resetDescription: string;
    resetButton: string;
    exportTitle: string;
    exportDescription: string;
    exportButton: string;
    importTitle: string;
    importDescription: string;
    importButton: string;
    importSuccess: string;
    statisticsTitle: string;
    loadedAt: string;
    notLoaded: string;
    dangerZone: string;
    confirmClearTitle: string;
    confirmClearDescription: string;
    confirmResetTitle: string;
    confirmResetDescription: string;
    confirm: string;
    cancel: string;
    loadSuccess: string;
    clearSuccess: string;
    resetSuccess: string;
    exportSuccess: string;
    loadError: string;
    clearError: string;
    resetError: string;
    exportError: string;
    importError: string;
    alreadyLoaded: string;
    stats: {
      products: string;
      suppliers: string;
      warehouses: string;
      transactions: string;
      purchaseOrders: string;
      goodsReceipts: string;
      goodsIssues: string;
      stockTransfers: string;
      stockCounts: string;
      adjustments: string;
      auditLogs: string;
    };
  };
}

function StatCell({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border bg-muted/30 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value.toLocaleString()}</p>
    </div>
  );
}

export function DemoDataSettings({
  initialHasDemoData,
  initialStatistics,
  labels,
}: DemoDataSettingsProps) {
  const [isPending, startTransition] = useTransition();
  const [hasDemoData, setHasDemoData] = useState(initialHasDemoData);
  const [statistics, setStatistics] = useState<DemoDataStatistics | null>(
    initialStatistics,
  );
  const [clearOpen, setClearOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const refreshStatistics = useCallback(() => {
    startTransition(async () => {
      const result = await getDemoDataStatisticsAction();
      if (result.success && result.data) {
        setStatistics(result.data);
      }
    });
  }, []);

  useEffect(() => {
    if (hasDemoData && !statistics) {
      refreshStatistics();
    }
  }, [hasDemoData, statistics, refreshStatistics]);

  const loadDemo = () => {
    if (hasDemoData) {
      toast.error(labels.alreadyLoaded);
      return;
    }
    startTransition(async () => {
      const result = await loadDemoDataAction();
      if (!result.success) {
        toast.error(result.error ?? labels.loadError);
        return;
      }
      setHasDemoData(true);
      toast.success(labels.loadSuccess);
      refreshStatistics();
    });
  };

  const clearDemo = () => {
    startTransition(async () => {
      const result = await clearDemoDataAction();
      if (!result.success) {
        toast.error(result.error ?? labels.clearError);
        return;
      }
      setHasDemoData(false);
      setStatistics(null);
      setClearOpen(false);
      toast.success(labels.clearSuccess);
    });
  };

  const resetAll = () => {
    startTransition(async () => {
      const result = await resetInventoryDataAction();
      if (!result.success) {
        toast.error(result.error ?? labels.resetError);
        return;
      }
      setHasDemoData(false);
      setStatistics(null);
      setResetOpen(false);
      toast.success(labels.resetSuccess);
    });
  };

  const exportDemo = () => {
    startTransition(async () => {
      const result = await exportDemoDataAction();
      if (!result.success) {
        toast.error(result.error ?? labels.exportError);
        return;
      }
      if (!result.data) {
        toast.error(labels.exportError);
        return;
      }
      const blob = new Blob([result.data], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `invento-demo-data-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success(labels.exportSuccess);
    });
  };

  const importDemo = (file: File) => {
    startTransition(async () => {
      const text = await file.text();
      const result = await importDemoDataAction(text);
      if (!result.success) {
        toast.error(result.error ?? labels.importError);
        return;
      }
      setHasDemoData(true);
      toast.success(labels.importSuccess);
      refreshStatistics();
    });
  };

  const loadedAtLabel =
    statistics?.loadedAt != null
      ? new Date(statistics.loadedAt).toLocaleString()
      : labels.notLoaded;

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="font-medium">{labels.loadTitle}</p>
            <p className="text-sm text-muted-foreground">{labels.loadDescription}</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            disabled={isPending || hasDemoData}
            onClick={loadDemo}
          >
            {labels.loadButton}
          </Button>
        </div>

        <div className="rounded-lg border p-4">
          <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium">{labels.statisticsTitle}</p>
              <p className="text-sm text-muted-foreground">
                {labels.loadedAt}: {loadedAtLabel}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending || !hasDemoData}
              onClick={exportDemo}
            >
              <Download className="mr-2 h-4 w-4" />
              {labels.exportButton}
            </Button>
          </div>
          <div className="mb-4 rounded-lg border border-dashed p-4">
            <p className="mb-2 font-medium">{labels.importTitle}</p>
            <p className="mb-3 text-sm text-muted-foreground">{labels.importDescription}</p>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <Button type="button" variant="secondary" size="sm" disabled={isPending || hasDemoData} asChild>
                <span>
                  <Upload className="mr-2 h-4 w-4" />
                  {labels.importButton}
                </span>
              </Button>
              <input
                type="file"
                accept="application/json,.json"
                className="hidden"
                disabled={isPending || hasDemoData}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) importDemo(file);
                  event.target.value = "";
                }}
              />
            </label>
          </div>
          {statistics ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <StatCell label={labels.stats.products} value={statistics.products} />
              <StatCell label={labels.stats.suppliers} value={statistics.suppliers} />
              <StatCell label={labels.stats.warehouses} value={statistics.warehouses} />
              <StatCell label={labels.stats.transactions} value={statistics.transactions} />
              <StatCell label={labels.stats.purchaseOrders} value={statistics.purchaseOrders} />
              <StatCell label={labels.stats.goodsReceipts} value={statistics.goodsReceipts} />
              <StatCell label={labels.stats.goodsIssues} value={statistics.goodsIssues} />
              <StatCell label={labels.stats.stockTransfers} value={statistics.stockTransfers} />
              <StatCell label={labels.stats.stockCounts} value={statistics.stockCounts} />
              <StatCell label={labels.stats.adjustments} value={statistics.adjustments} />
              <StatCell label={labels.stats.auditLogs} value={statistics.auditLogs} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{labels.notLoaded}</p>
          )}
          <p className="mt-4 text-sm text-muted-foreground">{labels.exportDescription}</p>
        </div>

        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
          <p className="mb-4 font-semibold text-destructive">{labels.dangerZone}</p>
          <div className="space-y-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <p className="font-medium">{labels.clearTitle}</p>
                <p className="text-sm text-muted-foreground">
                  {labels.clearDescription}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={isPending || !hasDemoData}
                onClick={() => setClearOpen(true)}
              >
                {labels.clearButton}
              </Button>
            </div>
            <div className="flex flex-col gap-4 border-t border-destructive/20 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <p className="font-medium">{labels.resetTitle}</p>
                <p className="text-sm text-muted-foreground">
                  {labels.resetDescription}
                </p>
              </div>
              <Button
                type="button"
                variant="destructive"
                disabled={isPending}
                onClick={() => setResetOpen(true)}
              >
                {labels.resetButton}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={clearOpen} onOpenChange={setClearOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{labels.confirmClearTitle}</DialogTitle>
            <DialogDescription>{labels.confirmClearDescription}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClearOpen(false)} disabled={isPending}>
              {labels.cancel}
            </Button>
            <Button variant="destructive" onClick={clearDemo} disabled={isPending}>
              {labels.confirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{labels.confirmResetTitle}</DialogTitle>
            <DialogDescription>{labels.confirmResetDescription}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetOpen(false)} disabled={isPending}>
              {labels.cancel}
            </Button>
            <Button variant="destructive" onClick={resetAll} disabled={isPending}>
              {labels.confirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
