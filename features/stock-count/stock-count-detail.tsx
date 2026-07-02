"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, FileText, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  completeStockCountAction,
  deleteStockCountAction,
  exportStockCountDetailPdfAction,
} from "@/actions/stock-counts";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ConfirmLabels } from "@/lib/i18n/translator";
import type { SerializedStockCount } from "@/types/stock-counts";

interface StockCountDetailLabels {
  countNumber: string;
  location: string;
  employee: string;
  notes: string;
  status: string;
  products: string;
  product: string;
  expected: string;
  counted: string;
  difference: string;
  variance: string;
  unit: string;
  totalVariance: string;
  complete: string;
  edit: string;
  delete: string;
  exportPdf: string;
  signature: string;
  signatureHint: string;
  completeSuccess: string;
  deleteSuccess: string;
  exportSuccess: string;
  error: string;
  statusDraft: string;
  statusInProgress: string;
  statusCompleted: string;
}

interface StockCountDetailProps {
  count: SerializedStockCount;
  labels: StockCountDetailLabels;
  confirmLabels: ConfirmLabels;
}

export function StockCountDetail({
  count,
  labels,
  confirmLabels,
}: StockCountDetailProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [signature, setSignature] = useState(count.employeeSignature ?? "");

  const statusLabels: Record<string, string> = {
    DRAFT: labels.statusDraft,
    IN_PROGRESS: labels.statusInProgress,
    COMPLETED: labels.statusCompleted,
  };

  const canComplete =
    count.status === "DRAFT" || count.status === "IN_PROGRESS";
  const canEdit = canComplete;
  const canDelete = count.status !== "COMPLETED";

  const handleExportPdf = () => {
    startTransition(async () => {
      const result = await exportStockCountDetailPdfAction(count.id);
      if (!result.success || !result.data) {
        toast.error(!result.success ? result.error : labels.error);
        return;
      }
      const printWindow = window.open("", "_blank");
      if (!printWindow) {
        toast.error(labels.error);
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{labels.countNumber}</p>
          <h2 className="text-2xl font-bold">{count.countNumber}</h2>
          <Badge
            variant={count.status === "COMPLETED" ? "default" : "secondary"}
          >
            {statusLabels[count.status] ?? count.status}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleExportPdf} disabled={isPending}>
            <FileText className="size-4" />
            {labels.exportPdf}
          </Button>
          {canEdit && (
            <Button variant="outline" asChild>
              <Link href={`/dashboard/inventory/stock-count/${count.id}/edit`}>
                <Pencil className="size-4" />
                {labels.edit}
              </Link>
            </Button>
          )}
          {canComplete && (
            <ConfirmActionButton
              trigger={
                <Button>
                  <CheckCircle className="size-4" />
                  {labels.complete}
                </Button>
              }
              title={confirmLabels.confirmCompleteTitle}
              description={confirmLabels.confirmCompleteDescription}
              confirmLabel={confirmLabels.confirm}
              cancelLabel={confirmLabels.cancel}
              variant="default"
              onConfirm={() => completeStockCountAction(count.id, signature)}
              onSuccess={() => router.refresh()}
              successMessage={labels.completeSuccess}
              errorMessage={labels.error}
            />
          )}
          {canDelete && (
            <ConfirmActionButton
              trigger={
                <Button variant="destructive">
                  <Trash2 className="size-4" />
                  {labels.delete}
                </Button>
              }
              title={confirmLabels.confirmDeleteTitle}
              description={confirmLabels.confirmDeleteDescription}
              confirmLabel={confirmLabels.confirm}
              cancelLabel={confirmLabels.cancel}
              onConfirm={() => deleteStockCountAction(count.id)}
              onSuccess={() => {
                router.push("/dashboard/inventory/stock-count");
                router.refresh();
              }}
              successMessage={labels.deleteSuccess}
              errorMessage={labels.error}
            />
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{labels.location}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-sm text-muted-foreground">{labels.location}</dt>
              <dd className="font-medium">{count.locationName}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">{labels.employee}</dt>
              <dd className="font-medium">{count.employeeName}</dd>
            </div>
            {count.completedAt && (
              <div>
                <dt className="text-sm text-muted-foreground">{labels.status}</dt>
                <dd className="font-medium">
                  {new Date(count.completedAt).toLocaleString()}
                </dd>
              </div>
            )}
            {count.notes && (
              <div className="sm:col-span-2">
                <dt className="text-sm text-muted-foreground">{labels.notes}</dt>
                <dd className="font-medium">{count.notes}</dd>
              </div>
            )}
            {count.employeeSignature && (
              <div>
                <dt className="text-sm text-muted-foreground">{labels.signature}</dt>
                <dd className="font-medium">{count.employeeSignature}</dd>
              </div>
            )}
          </dl>
        </CardContent>
      </Card>

      {canComplete && !count.employeeSignature && (
        <Card>
          <CardHeader>
            <CardTitle>{labels.signature}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm text-muted-foreground">{labels.signatureHint}</p>
            <Input
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              placeholder={labels.signature}
            />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{labels.products}</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{labels.product}</TableHead>
                <TableHead>{labels.expected}</TableHead>
                <TableHead>{labels.counted}</TableHead>
                <TableHead>{labels.difference}</TableHead>
                <TableHead>{labels.unit}</TableHead>
                <TableHead className="text-right">{labels.variance}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {count.items?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.productName}</TableCell>
                  <TableCell>{item.expectedQuantity}</TableCell>
                  <TableCell>{item.countedQuantity ?? "—"}</TableCell>
                  <TableCell>
                    {item.difference != null ? (
                      <span
                        className={
                          item.difference !== 0 ? "font-medium text-amber-600" : ""
                        }
                      >
                        {item.difference > 0 ? `+${item.difference}` : item.difference}
                      </span>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>{item.unit}</TableCell>
                  <TableCell className="text-right">
                    {item.varianceValue != null
                      ? formatCurrency(item.varianceValue)
                      : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="w-full sm:w-72 ml-auto py-4">
        <CardContent className="px-4">
          <div className="flex justify-between font-semibold text-lg">
            <span>{labels.totalVariance}</span>
            <span>{formatCurrency(count.totalVarianceValue)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}