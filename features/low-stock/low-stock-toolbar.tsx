"use client";

import { useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { FileSpreadsheet, FileText } from "lucide-react";
import { toast } from "sonner";

import {
  exportLowStockExcelAction,
  exportLowStockPdfAction,
} from "@/actions/low-stock-alerts";
import { Button } from "@/components/ui/button";

interface LowStockToolbarLabels {
  exportExcel: string;
  exportPdf: string;
  exportSuccess: string;
  exportFailed: string;
}

interface LowStockToolbarProps {
  labels: LowStockToolbarLabels;
}

export function LowStockToolbar({ labels }: LowStockToolbarProps) {
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [exportType, setExportType] = useState<"excel" | "pdf" | null>(null);

  const getParams = () => ({
    q: searchParams.get("q") ?? undefined,
    location: searchParams.get("location") ?? undefined,
    category: searchParams.get("category") ?? undefined,
    supplier: searchParams.get("supplier") ?? undefined,
  });

  const exportExcel = () => {
    setExportType("excel");
    startTransition(async () => {
      const result = await exportLowStockExcelAction(getParams());
      setExportType(null);
      if (!result.success) {
        toast.error(result.error ?? labels.exportFailed);
        return;
      }
      if (!result.data) {
        toast.error(labels.exportFailed);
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

  const exportPdf = () => {
    setExportType("pdf");
    startTransition(async () => {
      const result = await exportLowStockPdfAction(getParams());
      setExportType(null);
      if (!result.success) {
        toast.error(result.error ?? labels.exportFailed);
        return;
      }
      if (!result.data) {
        toast.error(labels.exportFailed);
        return;
      }
      const w = window.open("", "_blank");
      if (w) {
        w.document.write(result.data.html);
        w.document.close();
        w.focus();
        w.print();
      }
      toast.success(labels.exportSuccess);
    });
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={exportExcel}
        disabled={isPending && exportType === "excel"}
      >
        <FileSpreadsheet className="size-4" />
        {labels.exportExcel}
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={exportPdf}
        disabled={isPending && exportType === "pdf"}
      >
        <FileText className="size-4" />
        {labels.exportPdf}
      </Button>
    </div>
  );
}
