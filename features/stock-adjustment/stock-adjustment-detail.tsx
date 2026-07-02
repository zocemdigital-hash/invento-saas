"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import { useRouter } from "next/navigation";
import { CheckCircle, Trash2 } from "lucide-react";

import {
  completeStockAdjustmentAction,
  deleteStockAdjustmentAction,
} from "@/actions/stock-adjustments";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ConfirmLabels } from "@/lib/i18n/translator";
import type { SerializedStockAdjustment } from "@/types/stock-adjustments";
import type { StockAdjustmentReason } from "@prisma/client";

interface StockAdjustmentDetailLabels {
  adjustmentNumber: string;
  location: string;
  reason: string;
  employee: string;
  notes: string;
  status: string;
  products: string;
  product: string;
  quantityChange: string;
  quantityBefore: string;
  unit: string;
  lineTotal: string;
  grandTotal: string;
  complete: string;
  delete: string;
  completeSuccess: string;
  deleteSuccess: string;
  error: string;
  statusDraft: string;
  statusCompleted: string;
  statusCancelled: string;
  reasons: Record<StockAdjustmentReason, string>;
}

interface StockAdjustmentDetailProps {
  adjustment: SerializedStockAdjustment;
  labels: StockAdjustmentDetailLabels;
  confirmLabels: ConfirmLabels;
}

export function StockAdjustmentDetail({
  adjustment,
  labels,
  confirmLabels,
}: StockAdjustmentDetailProps) {
  const router = useRouter();

  const statusLabels: Record<string, string> = {
    DRAFT: labels.statusDraft,
    COMPLETED: labels.statusCompleted,
    CANCELLED: labels.statusCancelled,
  };

  const canComplete = adjustment.status === "DRAFT";
  const canDelete = adjustment.status !== "COMPLETED";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{labels.adjustmentNumber}</p>
          <h2 className="text-2xl font-bold">{adjustment.adjustmentNumber}</h2>
          <Badge
            variant={
              adjustment.status === "COMPLETED" ? "default" : "secondary"
            }
          >
            {statusLabels[adjustment.status] ?? adjustment.status}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2">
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
              onConfirm={() => completeStockAdjustmentAction(adjustment.id)}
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
              onConfirm={() => deleteStockAdjustmentAction(adjustment.id)}
              onSuccess={() => {
                router.push("/dashboard/inventory/stock-adjustments");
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
              <dd className="font-medium">{adjustment.locationName}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">{labels.reason}</dt>
              <dd className="font-medium">
                {labels.reasons[adjustment.reason] ?? adjustment.reason}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">{labels.employee}</dt>
              <dd className="font-medium">{adjustment.employeeName}</dd>
            </div>
            {adjustment.notes && (
              <div className="sm:col-span-2">
                <dt className="text-sm text-muted-foreground">{labels.notes}</dt>
                <dd className="font-medium">{adjustment.notes}</dd>
              </div>
            )}
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{labels.products}</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{labels.product}</TableHead>
                <TableHead>{labels.quantityChange}</TableHead>
                <TableHead>{labels.quantityBefore}</TableHead>
                <TableHead>{labels.unit}</TableHead>
                <TableHead className="text-right">{labels.lineTotal}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {adjustment.items?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.productName}</TableCell>
                  <TableCell>
                    <span
                      className={
                        item.quantityChange > 0
                          ? "text-green-600"
                          : item.quantityChange < 0
                            ? "text-destructive"
                            : ""
                      }
                    >
                      {item.quantityChange > 0
                        ? `+${item.quantityChange}`
                        : item.quantityChange}
                    </span>
                  </TableCell>
                  <TableCell>{item.quantityBefore}</TableCell>
                  <TableCell>{item.unit}</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(item.lineTotal)}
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
            <span>{labels.grandTotal}</span>
            <span>{formatCurrency(adjustment.grandTotal)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
