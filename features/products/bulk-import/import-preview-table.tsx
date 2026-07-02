"use client";

import { AlertTriangle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
import type { BulkImportErrorCode, BulkImportRow } from "@/types/product-import";
import type { BulkImportFormOptions } from "@/types/product-import";

export interface ImportPreviewTableLabels {
  row: string;
  name: string;
  sku: string;
  barcode: string;
  category: string;
  supplier: string;
  location: string;
  unit: string;
  purchasePrice: string;
  sellingPrice: string;
  stock: string;
  status: string;
  valid: string;
  invalid: string;
  existingMatch: string;
  selectPlaceholder: string;
  errors: Record<string, string>;
}

interface ImportPreviewTableProps {
  rows: BulkImportRow[];
  options: BulkImportFormOptions;
  labels: ImportPreviewTableLabels;
  onRowChange: (rowId: string, patch: Partial<BulkImportRow>) => void;
}

export function ImportPreviewTable({
  rows,
  options,
  labels,
  onRowChange,
}: ImportPreviewTableProps) {
  const errorLabel = (code: BulkImportErrorCode) =>
    labels.errors[code] ?? code;

  return (
    <div className="rounded-xl border overflow-x-auto max-h-[28rem]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">{labels.row}</TableHead>
            <TableHead>{labels.name}</TableHead>
            <TableHead>{labels.sku}</TableHead>
            <TableHead>{labels.barcode}</TableHead>
            <TableHead>{labels.category}</TableHead>
            <TableHead>{labels.supplier}</TableHead>
            <TableHead>{labels.location}</TableHead>
            <TableHead>{labels.unit}</TableHead>
            <TableHead>{labels.purchasePrice}</TableHead>
            <TableHead>{labels.sellingPrice}</TableHead>
            <TableHead>{labels.stock}</TableHead>
            <TableHead>{labels.status}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={row.rowId}
              className={
                row.errors.length > 0 ? "bg-destructive/5" : undefined
              }
            >
              <TableCell className="text-muted-foreground">
                {row.rowNumber}
              </TableCell>
              <TableCell>
                <Input
                  value={row.name}
                  className="min-w-32 h-8"
                  onChange={(e) =>
                    onRowChange(row.rowId, { name: e.target.value })
                  }
                />
              </TableCell>
              <TableCell>
                <Input
                  value={row.sku ?? ""}
                  className="min-w-24 h-8"
                  onChange={(e) =>
                    onRowChange(row.rowId, {
                      sku: e.target.value || undefined,
                    })
                  }
                />
              </TableCell>
              <TableCell>
                <Input
                  value={row.barcode ?? ""}
                  className="min-w-28 h-8"
                  onChange={(e) =>
                    onRowChange(row.rowId, {
                      barcode: e.target.value || undefined,
                    })
                  }
                />
              </TableCell>
              <TableCell>
                <Select
                  value={row.categoryId ?? ""}
                  onValueChange={(v) =>
                    onRowChange(row.rowId, { categoryId: v })
                  }
                >
                  <SelectTrigger className="min-w-28 h-8">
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
              </TableCell>
              <TableCell>
                <Select
                  value={row.supplierId ?? "none"}
                  onValueChange={(v) =>
                    onRowChange(row.rowId, {
                      supplierId: v === "none" ? undefined : v,
                    })
                  }
                >
                  <SelectTrigger className="min-w-28 h-8">
                    <SelectValue placeholder={labels.selectPlaceholder} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {options.suppliers.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.companyName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </TableCell>
              <TableCell>
                <Select
                  value={row.locationId ?? ""}
                  onValueChange={(v) =>
                    onRowChange(row.rowId, { locationId: v })
                  }
                >
                  <SelectTrigger className="min-w-28 h-8">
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
              </TableCell>
              <TableCell>
                <Input
                  value={row.unit}
                  className="min-w-16 h-8"
                  onChange={(e) =>
                    onRowChange(row.rowId, { unit: e.target.value })
                  }
                />
              </TableCell>
              <TableCell>
                <Input
                  type="number"
                  step="0.01"
                  value={row.purchasePrice}
                  className="min-w-20 h-8"
                  onChange={(e) =>
                    onRowChange(row.rowId, {
                      purchasePrice: Number(e.target.value) || 0,
                    })
                  }
                />
              </TableCell>
              <TableCell>
                <Input
                  type="number"
                  step="0.01"
                  value={row.sellingPrice}
                  className="min-w-20 h-8"
                  onChange={(e) =>
                    onRowChange(row.rowId, {
                      sellingPrice: Number(e.target.value) || 0,
                    })
                  }
                />
              </TableCell>
              <TableCell>
                <Input
                  type="number"
                  step="0.001"
                  value={row.currentStock}
                  className="min-w-16 h-8"
                  onChange={(e) =>
                    onRowChange(row.rowId, {
                      currentStock: Number(e.target.value) || 0,
                    })
                  }
                />
              </TableCell>
              <TableCell>
                {row.errors.length === 0 ? (
                  <div className="space-y-1">
                    <Badge variant="default">{labels.valid}</Badge>
                    {row.existingProductName && (
                      <p className="text-xs text-muted-foreground">
                        {labels.existingMatch.replace(
                          "{name}",
                          row.existingProductName,
                        )}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="flex items-start gap-1 max-w-40">
                    <AlertTriangle className="size-3.5 text-destructive shrink-0 mt-0.5" />
                    <div>
                      <Badge variant="destructive">{labels.invalid}</Badge>
                      <p className="text-xs text-destructive mt-1">
                        {row.errors.map(errorLabel).join(", ")}
                      </p>
                    </div>
                  </div>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
