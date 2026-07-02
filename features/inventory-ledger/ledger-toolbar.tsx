"use client";

import { useState, useTransition } from "react";
import { FileSpreadsheet, FileText, Filter } from "lucide-react";
import { toast } from "sonner";

import {
  exportInventoryLedgerExcelAction,
  exportInventoryLedgerPdfAction,
} from "@/actions/inventory-ledger";
import { Button } from "@/components/ui/button";
import { LedgerFilters } from "@/features/inventory-ledger/ledger-filters";

interface LocationOption {
  id: string;
  name: string;
}

interface LedgerToolbarLabels {
  exportExcel: string;
  exportPdf: string;
  filters: string;
  exportSuccess: string;
  exportFailed: string;
  filterLabels: React.ComponentProps<typeof LedgerFilters>["labels"];
}

interface LedgerToolbarProps {
  locations: LocationOption[];
  labels: LedgerToolbarLabels;
}

export function LedgerToolbar({ locations, labels }: LedgerToolbarProps) {
  const [showFilters, setShowFilters] = useState(false);
  const [isExporting, startExport] = useTransition();

  const handleExcelExport = () => {
    startExport(async () => {
      const result = await exportInventoryLedgerExcelAction();
      if (!result.success || !result.data) {
        toast.error(!result.success ? result.error : labels.exportFailed);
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

  const handlePdfExport = () => {
    startExport(async () => {
      const result = await exportInventoryLedgerPdfAction();
      if (!result.success || !result.data) {
        toast.error(!result.success ? result.error : labels.exportFailed);
        return;
      }
      const printWindow = window.open("", "_blank");
      if (!printWindow) {
        toast.error(labels.exportFailed);
        return;
      }
      printWindow.document.write(result.data.html);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      toast.success(labels.exportSuccess);
    });
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={handleExcelExport}
          disabled={isExporting}
        >
          <FileSpreadsheet className="size-4" />
          {labels.exportExcel}
        </Button>
        <Button
          variant="outline"
          onClick={handlePdfExport}
          disabled={isExporting}
        >
          <FileText className="size-4" />
          {labels.exportPdf}
        </Button>
        <Button variant="ghost" onClick={() => setShowFilters((v) => !v)}>
          <Filter className="size-4" />
          {labels.filters}
        </Button>
      </div>

      {showFilters && (
        <LedgerFilters locations={locations} labels={labels.filterLabels} />
      )}
    </>
  );
}
