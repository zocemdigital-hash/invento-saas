"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  Download,
  FileSpreadsheet,
  Filter,
  Plus,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { exportGoodsReceiptsAction } from "@/actions/goods-receipts";
import { Button } from "@/components/ui/button";
import { ExcelImportDialog } from "@/features/goods-receipt/excel-import-dialog";
import { GoodsReceiptFilters } from "@/features/goods-receipt/goods-receipt-filters";
import { InvoiceImportDialog } from "@/features/goods-receipt/invoice-import-dialog";

interface SupplierOption {
  id: string;
  companyName: string;
}

interface CategoryOption {
  id: string;
  name: string;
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
}

interface GoodsReceiptToolbarLabels {
  newReceipt: string;
  importInvoice: string;
  importExcel: string;
  export: string;
  filters: string;
  exportSuccess: string;
  exportFailed: string;
  filterLabels: React.ComponentProps<typeof GoodsReceiptFilters>["labels"];
  invoiceLabels: React.ComponentProps<typeof InvoiceImportDialog>["labels"];
  excelLabels: React.ComponentProps<typeof ExcelImportDialog>["labels"];
}

interface GoodsReceiptToolbarProps {
  suppliers: SupplierOption[];
  locations: LocationOption[];
  categories: CategoryOption[];
  products: ProductOption[];
  labels: GoodsReceiptToolbarLabels;
}

export function GoodsReceiptToolbar({
  suppliers,
  locations,
  categories,
  products,
  labels,
}: GoodsReceiptToolbarProps) {
  const [showFilters, setShowFilters] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const [showExcel, setShowExcel] = useState(false);
  const [isExporting, startExport] = useTransition();

  const handleExport = () => {
    startExport(async () => {
      const result = await exportGoodsReceiptsAction();
      if (!result.success || !result.data) {
        toast.error(
          !result.success ? result.error : labels.exportFailed,
        );
        return;
      }
      const blob = new Blob([result.data.csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = result.data.fileName;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(labels.exportSuccess);
    });
  };

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/dashboard/inventory/goods-receipt/new">
              <Plus className="size-4" />
              {labels.newReceipt}
            </Link>
          </Button>
          <Button variant="outline" onClick={() => setShowInvoice(true)}>
            <Sparkles className="size-4" />
            {labels.importInvoice}
          </Button>
          <Button variant="outline" onClick={() => setShowExcel(true)}>
            <FileSpreadsheet className="size-4" />
            {labels.importExcel}
          </Button>
          <Button
            variant="outline"
            onClick={handleExport}
            disabled={isExporting}
          >
            <Download className="size-4" />
            {labels.export}
          </Button>
          <Button
            variant="ghost"
            onClick={() => setShowFilters((v) => !v)}
          >
            <Filter className="size-4" />
            {labels.filters}
          </Button>
        </div>
      </div>

      {showFilters && (
        <GoodsReceiptFilters suppliers={suppliers} labels={labels.filterLabels} />
      )}

      <InvoiceImportDialog
        open={showInvoice}
        onOpenChange={setShowInvoice}
        suppliers={suppliers}
        locations={locations}
        categories={categories}
        products={products}
        labels={labels.invoiceLabels}
      />

      <ExcelImportDialog
        open={showExcel}
        onOpenChange={setShowExcel}
        suppliers={suppliers}
        locations={locations}
        categories={categories}
        labels={labels.excelLabels}
      />
    </>
  );
}
