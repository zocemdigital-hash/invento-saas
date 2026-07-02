"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import { useRouter } from "next/navigation";
import { CheckCircle, Trash2 } from "lucide-react";

import {
  completeGoodsReceiptAction,
  deleteGoodsReceiptAction,
} from "@/actions/goods-receipts";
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
import type { SerializedGoodsReceipt } from "@/types/goods-receipts";

interface GoodsReceiptDetailLabels {
  receiptNumber: string;
  supplier: string;
  noSupplier: string;
  location: string;
  invoiceNumber: string;
  invoiceDate: string;
  deliveryDate: string;
  notes: string;
  status: string;
  source: string;
  products: string;
  product: string;
  quantity: string;
  unit: string;
  price: string;
  vat: string;
  discount: string;
  total: string;
  subtotal: string;
  vatTotal: string;
  grandTotal: string;
  complete: string;
  delete: string;
  completeSuccess: string;
  deleteSuccess: string;
  error: string;
  statusDraft: string;
  statusPending: string;
  statusCompleted: string;
  statusCancelled: string;
  sourceManual: string;
  sourceAi: string;
  sourceExcel: string;
}

interface GoodsReceiptDetailProps {
  receipt: SerializedGoodsReceipt;
  labels: GoodsReceiptDetailLabels;
  confirmLabels: ConfirmLabels;
}

export function GoodsReceiptDetail({
  receipt,
  labels,
  confirmLabels,
}: GoodsReceiptDetailProps) {
  const router = useRouter();

  const statusLabels: Record<string, string> = {
    DRAFT: labels.statusDraft,
    PENDING: labels.statusPending,
    COMPLETED: labels.statusCompleted,
    CANCELLED: labels.statusCancelled,
  };

  const sourceLabels: Record<string, string> = {
    MANUAL: labels.sourceManual,
    AI_INVOICE: labels.sourceAi,
    EXCEL: labels.sourceExcel,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">{receipt.receiptNumber}</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge>{statusLabels[receipt.status] ?? receipt.status}</Badge>
            <Badge variant="outline">
              {sourceLabels[receipt.source] ?? receipt.source}
            </Badge>
          </div>
        </div>
        <div className="flex gap-2">
          {receipt.status === "DRAFT" && (
            <>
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
                onConfirm={() => completeGoodsReceiptAction(receipt.id)}
                onSuccess={() => router.refresh()}
                successMessage={labels.completeSuccess}
                errorMessage={labels.error}
              />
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
                onConfirm={() => deleteGoodsReceiptAction(receipt.id)}
                onSuccess={() => {
                  router.push("/dashboard/inventory/goods-receipt");
                  router.refresh();
                }}
                successMessage={labels.deleteSuccess}
                errorMessage={labels.error}
              />
            </>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="grid gap-4 pt-6 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-sm text-muted-foreground">{labels.supplier}</p>
            <p className="font-medium">{receipt.supplierName ?? labels.noSupplier}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{labels.location}</p>
            <p className="font-medium">{receipt.locationName}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{labels.invoiceNumber}</p>
            <p className="font-medium">{receipt.invoiceNumber ?? "—"}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{labels.invoiceDate}</p>
            <p className="font-medium">{receipt.invoiceDate ?? "—"}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{labels.deliveryDate}</p>
            <p className="font-medium">{receipt.deliveryDate ?? "—"}</p>
          </div>
          {receipt.notes && (
            <div className="sm:col-span-2 lg:col-span-3">
              <p className="text-sm text-muted-foreground">{labels.notes}</p>
              <p className="font-medium">{receipt.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {receipt.items && receipt.items.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{labels.products}</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{labels.product}</TableHead>
                  <TableHead>{labels.quantity}</TableHead>
                  <TableHead>{labels.unit}</TableHead>
                  <TableHead>{labels.price}</TableHead>
                  <TableHead>{labels.vat}</TableHead>
                  <TableHead>{labels.discount}</TableHead>
                  <TableHead className="text-right">{labels.total}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {receipt.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.productName}</TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell>{item.unit}</TableCell>
                    <TableCell>{formatCurrency(item.purchasePrice)}</TableCell>
                    <TableCell>{item.vatRate}%</TableCell>
                    <TableCell>{formatCurrency(item.discount)}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(item.lineTotal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Card className="w-full sm:ml-auto sm:max-w-xs">
        <CardContent className="space-y-2 pt-6">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{labels.subtotal}</span>
            <span>{formatCurrency(receipt.subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{labels.vatTotal}</span>
            <span>{formatCurrency(receipt.vatTotal)}</span>
          </div>
          <div className="flex justify-between border-t pt-2 font-semibold">
            <span>{labels.grandTotal}</span>
            <span>{formatCurrency(receipt.grandTotal)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
