"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle,
  FileText,
  PackageCheck,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import {
  cancelPurchaseOrderAction,
  deletePurchaseOrderAction,
  exportPurchaseOrderDetailPdfAction,
  receivePurchaseOrderAction,
  sendPurchaseOrderAction,
} from "@/actions/purchase-orders";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ConfirmLabels } from "@/lib/i18n/translator";
import {
  RECEIVABLE_PO_STATUSES,
  type SerializedPurchaseOrder,
} from "@/types/purchase-orders";

interface PurchaseOrderDetailLabels {
  orderNumber: string;
  supplier: string;
  warehouse: string;
  reference: string;
  expectedDelivery: string;
  notes: string;
  status: string;
  products: string;
  product: string;
  quantityOrdered: string;
  quantityReceived: string;
  quantityRemaining: string;
  unit: string;
  purchasePrice: string;
  lineTotal: string;
  subtotal: string;
  vatTotal: string;
  discountTotal: string;
  grandTotal: string;
  statusTimeline: string;
  timelineDraft: string;
  timelineSent: string;
  timelinePartial: string;
  timelineReceived: string;
  timelineCancelled: string;
  send: string;
  cancel: string;
  receive: string;
  delete: string;
  exportPdf: string;
  sendSuccess: string;
  cancelSuccess: string;
  receiveSuccess: string;
  deleteSuccess: string;
  exportSuccess: string;
  error: string;
  statusDraft: string;
  statusSent: string;
  statusPartiallyReceived: string;
  statusReceived: string;
  statusCancelled: string;
  receiveDialogTitle: string;
  receiveDialogDescription: string;
  receiveQuantity: string;
  receiveConfirm: string;
  receiveCancel: string;
}

interface PurchaseOrderDetailProps {
  order: SerializedPurchaseOrder;
  labels: PurchaseOrderDetailLabels;
  confirmLabels: ConfirmLabels;
}

function formatDateTime(value: string | Date | null) {
  if (!value) return null;
  return new Date(value).toLocaleString();
}

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString();
}

export function PurchaseOrderDetail({
  order,
  labels,
  confirmLabels,
}: PurchaseOrderDetailProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [receiveQuantities, setReceiveQuantities] = useState<
    Record<string, number>
  >({});

  const statusLabels: Record<string, string> = {
    DRAFT: labels.statusDraft,
    SENT: labels.statusSent,
    PARTIALLY_RECEIVED: labels.statusPartiallyReceived,
    RECEIVED: labels.statusReceived,
    CANCELLED: labels.statusCancelled,
  };

  const canSend = order.status === "DRAFT";
  const canReceive = RECEIVABLE_PO_STATUSES.includes(order.status);
  const canCancel =
    order.status === "DRAFT" ||
    order.status === "SENT" ||
    order.status === "PARTIALLY_RECEIVED";
  const canDelete = order.status === "DRAFT";

  const receivableItems = useMemo(
    () =>
      order.items?.filter((item) => item.quantityRemaining > 0) ?? [],
    [order.items],
  );

  const partialDate = useMemo(() => {
    if (order.status !== "PARTIALLY_RECEIVED") return null;
    const receipts = order.goodsReceipts ?? [];
    if (receipts.length === 0) return null;
    return receipts[0].createdAt;
  }, [order.status, order.goodsReceipts]);

  const timelineSteps = useMemo(() => {
    const steps: Array<{
      key: string;
      label: string;
      date: string | null;
      active: boolean;
    }> = [
      {
        key: "draft",
        label: labels.timelineDraft,
        date: formatDateTime(order.createdAt),
        active: true,
      },
      {
        key: "sent",
        label: labels.timelineSent,
        date: formatDateTime(order.sentAt),
        active: !!order.sentAt,
      },
      {
        key: "partial",
        label: labels.timelinePartial,
        date: formatDateTime(partialDate),
        active:
          order.status === "PARTIALLY_RECEIVED" ||
          (partialDate !== null && order.status !== "RECEIVED"),
      },
      {
        key: "received",
        label: labels.timelineReceived,
        date: formatDateTime(order.receivedAt),
        active: order.status === "RECEIVED",
      },
      {
        key: "cancelled",
        label: labels.timelineCancelled,
        date: formatDateTime(order.cancelledAt),
        active: order.status === "CANCELLED",
      },
    ];
    return steps;
  }, [order, labels, partialDate]);

  const openReceiveDialog = () => {
    const initial: Record<string, number> = {};
    for (const item of receivableItems) {
      initial[item.id] = 0;
    }
    setReceiveQuantities(initial);
    setReceiveOpen(true);
  };

  const handleExportPdf = () => {
    startTransition(async () => {
      const result = await exportPurchaseOrderDetailPdfAction(order.id);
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

  const handleReceive = () => {
    const items = receivableItems
      .filter((item) => (receiveQuantities[item.id] ?? 0) > 0)
      .map((item) => ({
        itemId: item.id,
        quantity: receiveQuantities[item.id] ?? 0,
      }));

    if (items.length === 0) {
      toast.error(labels.error);
      return;
    }

    for (const item of receivableItems) {
      const qty = receiveQuantities[item.id] ?? 0;
      if (qty > item.quantityRemaining) {
        toast.error(labels.error);
        return;
      }
    }

    startTransition(async () => {
      const result = await receivePurchaseOrderAction(order.id, items);
      if (!result.success) {
        toast.error(result.error ?? labels.error);
        return;
      }
      toast.success(labels.receiveSuccess);
      setReceiveOpen(false);
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{labels.orderNumber}</p>
          <h2 className="text-2xl font-bold">{order.orderNumber}</h2>
          <Badge
            variant={
              order.status === "RECEIVED"
                ? "default"
                : order.status === "CANCELLED"
                  ? "destructive"
                  : "secondary"
            }
          >
            {statusLabels[order.status] ?? order.status}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleExportPdf} disabled={isPending}>
            <FileText className="size-4" />
            {labels.exportPdf}
          </Button>
          {canSend && (
            <ConfirmActionButton
              trigger={
                <Button>
                  <Send className="size-4" />
                  {labels.send}
                </Button>
              }
              title={confirmLabels.confirmSendTitle}
              description={confirmLabels.confirmSendDescription}
              confirmLabel={confirmLabels.confirm}
              cancelLabel={confirmLabels.cancel}
              variant="default"
              onConfirm={() => sendPurchaseOrderAction(order.id)}
              onSuccess={() => router.refresh()}
              successMessage={labels.sendSuccess}
              errorMessage={labels.error}
            />
          )}
          {canReceive && receivableItems.length > 0 && (
            <Button onClick={openReceiveDialog} disabled={isPending}>
              <PackageCheck className="size-4" />
              {labels.receive}
            </Button>
          )}
          {canCancel && (
            <ConfirmActionButton
              trigger={
                <Button variant="outline">
                  <XCircle className="size-4" />
                  {labels.cancel}
                </Button>
              }
              title={confirmLabels.confirmCancelTitle}
              description={confirmLabels.confirmCancelDescription}
              confirmLabel={confirmLabels.confirm}
              cancelLabel={confirmLabels.cancel}
              variant="destructive"
              onConfirm={() => cancelPurchaseOrderAction(order.id)}
              onSuccess={() => router.refresh()}
              successMessage={labels.cancelSuccess}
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
              onConfirm={() => deletePurchaseOrderAction(order.id)}
              onSuccess={() => {
                router.push("/dashboard/inventory/purchase-orders");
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
          <CardTitle>{labels.supplier}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-sm text-muted-foreground">{labels.supplier}</dt>
              <dd className="font-medium">{order.supplierName}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">{labels.warehouse}</dt>
              <dd className="font-medium">{order.locationName}</dd>
            </div>
            {order.referenceNumber && (
              <div>
                <dt className="text-sm text-muted-foreground">{labels.reference}</dt>
                <dd className="font-medium">{order.referenceNumber}</dd>
              </div>
            )}
            <div>
              <dt className="text-sm text-muted-foreground">
                {labels.expectedDelivery}
              </dt>
              <dd className="font-medium">
                {formatDate(order.expectedDeliveryDate)}
              </dd>
            </div>
            {order.notes && (
              <div className="sm:col-span-2">
                <dt className="text-sm text-muted-foreground">{labels.notes}</dt>
                <dd className="font-medium">{order.notes}</dd>
              </div>
            )}
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{labels.statusTimeline}</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-4">
            {timelineSteps.map((step, index) => (
              <li key={step.key} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={`flex size-8 items-center justify-center rounded-full border text-sm ${
                      step.active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted-foreground/30 bg-muted text-muted-foreground"
                    }`}
                  >
                    {step.key === "received" && step.active ? (
                      <CheckCircle className="size-4" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  {index < timelineSteps.length - 1 && (
                    <span className="mt-1 h-full w-px bg-border min-h-4" />
                  )}
                </div>
                <div className="flex-1 pb-2">
                  <p
                    className={`font-medium ${
                      step.active ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {step.label}
                  </p>
                  {step.date && (
                    <p className="text-sm text-muted-foreground">{step.date}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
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
                <TableHead>{labels.quantityOrdered}</TableHead>
                <TableHead>{labels.quantityReceived}</TableHead>
                <TableHead>{labels.quantityRemaining}</TableHead>
                <TableHead>{labels.unit}</TableHead>
                <TableHead>{labels.purchasePrice}</TableHead>
                <TableHead className="text-right">{labels.lineTotal}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.items?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.productName}</TableCell>
                  <TableCell>{item.quantityOrdered}</TableCell>
                  <TableCell>{item.quantityReceived}</TableCell>
                  <TableCell>{item.quantityRemaining}</TableCell>
                  <TableCell>{item.unit}</TableCell>
                  <TableCell>{formatCurrency(item.purchasePrice)}</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(item.lineTotal)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="w-full sm:w-80 ml-auto py-4">
        <CardContent className="px-4 space-y-2 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>{labels.subtotal}</span>
            <span>{formatCurrency(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>{labels.vatTotal}</span>
            <span>{formatCurrency(order.vatTotal)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>{labels.discountTotal}</span>
            <span>{formatCurrency(order.discountTotal)}</span>
          </div>
          <div className="flex justify-between font-semibold text-lg pt-2 border-t">
            <span>{labels.grandTotal}</span>
            <span>{formatCurrency(order.grandTotal)}</span>
          </div>
        </CardContent>
      </Card>

      <Dialog open={receiveOpen} onOpenChange={setReceiveOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{labels.receiveDialogTitle}</DialogTitle>
            <DialogDescription>{labels.receiveDialogDescription}</DialogDescription>
          </DialogHeader>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{labels.product}</TableHead>
                  <TableHead>{labels.quantityRemaining}</TableHead>
                  <TableHead>{labels.receiveQuantity}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {receivableItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.productName}
                    </TableCell>
                    <TableCell>
                      {item.quantityRemaining} {item.unit}
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={0}
                        max={item.quantityRemaining}
                        step="any"
                        className="w-28"
                        value={receiveQuantities[item.id] ?? ""}
                        onChange={(e) =>
                          setReceiveQuantities((prev) => ({
                            ...prev,
                            [item.id]: Number(e.target.value),
                          }))
                        }
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReceiveOpen(false)}
              disabled={isPending}
            >
              {labels.receiveCancel}
            </Button>
            <Button onClick={handleReceive} disabled={isPending}>
              <PackageCheck className="size-4" />
              {labels.receiveConfirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
