"use client";

import { useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { FileSpreadsheet, FileText, Sheet } from "lucide-react";
import { toast } from "sonner";

import {
  exportAuditCsvAction,
  exportAuditExcelAction,
  exportAuditPdfAction,
} from "@/actions/audit";
import { Button } from "@/components/ui/button";

interface AuditLogToolbarLabels {
  exportExcel: string;
  exportCsv: string;
  exportPdf: string;
  exportSuccess: string;
  exportFailed: string;
  todayActivities: string;
  activeUsers: string;
}

interface AuditLogToolbarProps {
  stats: { todayCount: number; activeUsersToday: number };
  labels: AuditLogToolbarLabels;
}

export function AuditLogToolbar({ stats, labels }: AuditLogToolbarProps) {
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [exportType, setExportType] = useState<"excel" | "csv" | "pdf" | null>(
    null,
  );

  const getParams = (): Record<string, string | undefined> => ({
    q: searchParams.get("q") ?? undefined,
    dateFrom: searchParams.get("dateFrom") ?? undefined,
    dateTo: searchParams.get("dateTo") ?? undefined,
    user: searchParams.get("user") ?? undefined,
    module: searchParams.get("module") ?? undefined,
    action: searchParams.get("action") ?? undefined,
    location: searchParams.get("location") ?? undefined,
    product: searchParams.get("product") ?? undefined,
    supplier: searchParams.get("supplier") ?? undefined,
  });

  const exportExcel = () => {
    setExportType("excel");
    startTransition(async () => {
      const result = await exportAuditExcelAction(getParams());
      setExportType(null);
      if (!result.success || !result.data) {
        toast.error(result.success ? labels.exportFailed : result.error);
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
      toast.success(labels.exportSuccess);
    });
  };

  const exportCsv = () => {
    setExportType("csv");
    startTransition(async () => {
      const result = await exportAuditCsvAction(getParams());
      setExportType(null);
      if (!result.success || !result.data) {
        toast.error(result.success ? labels.exportFailed : result.error);
        return;
      }
      const blob = new Blob([result.data.csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = result.data.fileName;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(labels.exportSuccess);
    });
  };

  const exportPdf = () => {
    setExportType("pdf");
    startTransition(async () => {
      const result = await exportAuditPdfAction(getParams());
      setExportType(null);
      if (!result.success || !result.data) {
        toast.error(result.success ? labels.exportFailed : result.error);
        return;
      }
      const w = window.open("", "_blank");
      if (w) {
        w.document.write(result.data.html);
        w.document.close();
        w.print();
      }
      toast.success(labels.exportSuccess);
    });
  };

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex gap-4 text-sm">
        <div>
          <span className="text-muted-foreground">{labels.todayActivities}: </span>
          <span className="font-semibold">{stats.todayCount}</span>
        </div>
        <div>
          <span className="text-muted-foreground">{labels.activeUsers}: </span>
          <span className="font-semibold">{stats.activeUsersToday}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={exportExcel}
        >
          <FileSpreadsheet className="size-4" />
          {exportType === "excel" ? "…" : labels.exportExcel}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={exportCsv}
        >
          <Sheet className="size-4" />
          {exportType === "csv" ? "…" : labels.exportCsv}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={exportPdf}
        >
          <FileText className="size-4" />
          {exportType === "pdf" ? "…" : labels.exportPdf}
        </Button>
      </div>
    </div>
  );
}
