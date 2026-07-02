"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Plus,
} from "lucide-react";
import { toast } from "sonner";

import {
  exportGoodsIssuesExcelAction,
  exportGoodsIssuesPdfAction,
} from "@/actions/goods-issues";
import { Button } from "@/components/ui/button";
import { GoodsIssueFilters } from "@/features/goods-issue/goods-issue-filters";

interface GoodsIssueToolbarLabels {
  newIssue: string;
  exportExcel: string;
  exportPdf: string;
  filters: string;
  exportSuccess: string;
  exportFailed: string;
  filterLabels: React.ComponentProps<typeof GoodsIssueFilters>["labels"];
}

interface GoodsIssueToolbarProps {
  labels: GoodsIssueToolbarLabels;
  availableDepartments: React.ComponentProps<
    typeof GoodsIssueFilters
  >["availableDepartments"];
}

export function GoodsIssueToolbar({
  labels,
  availableDepartments,
}: GoodsIssueToolbarProps) {
  const [showFilters, setShowFilters] = useState(false);
  const [isExporting, startExport] = useTransition();

  const handleExcelExport = () => {
    startExport(async () => {
      const result = await exportGoodsIssuesExcelAction();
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
      const result = await exportGoodsIssuesPdfAction();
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
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/dashboard/inventory/goods-issue/new">
              <Plus className="size-4" />
              {labels.newIssue}
            </Link>
          </Button>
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
      </div>

      {showFilters && (
        <GoodsIssueFilters
          labels={labels.filterLabels}
          availableDepartments={availableDepartments}
        />
      )}
    </>
  );
}
