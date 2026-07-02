"use client";

import { useRouter } from "next/navigation";
import { CheckCircle, Send, Trash2, XCircle } from "lucide-react";

import {
  cancelStockTransferAction,
  deleteStockTransferAction,
  receiveStockTransferAction,
  sendStockTransferAction,
} from "@/actions/stock-transfers";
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
import type { SerializedStockTransfer } from "@/types/stock-transfers";

interface StockTransferDetailLabels {
  transferNumber: string;
  source: string;
  destination: string;
  notes: string;
  status: string;
  products: string;
  product: string;
  quantity: string;
  unit: string;
  send: string;
  receive: string;
  cancel: string;
  delete: string;
  sendSuccess: string;
  receiveSuccess: string;
  cancelSuccess: string;
  deleteSuccess: string;
  error: string;
  statusDraft: string;
  statusSent: string;
  statusReceived: string;
  statusCancelled: string;
  sentAt: string;
  receivedAt: string;
}

interface StockTransferDetailProps {
  transfer: SerializedStockTransfer;
  labels: StockTransferDetailLabels;
  confirmLabels: ConfirmLabels;
}

export function StockTransferDetail({
  transfer,
  labels,
  confirmLabels,
}: StockTransferDetailProps) {
  const router = useRouter();

  const statusLabels: Record<string, string> = {
    DRAFT: labels.statusDraft,
    SENT: labels.statusSent,
    RECEIVED: labels.statusReceived,
    CANCELLED: labels.statusCancelled,
  };

  const canSend = transfer.status === "DRAFT";
  const canReceive = transfer.status === "SENT";
  const canCancel =
    transfer.status === "DRAFT" || transfer.status === "SENT";
  const canDelete = transfer.status === "DRAFT";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{labels.transferNumber}</p>
          <h2 className="text-2xl font-bold">{transfer.transferNumber}</h2>
          <Badge
            variant={
              transfer.status === "RECEIVED"
                ? "default"
                : transfer.status === "CANCELLED"
                  ? "destructive"
                  : "secondary"
            }
          >
            {statusLabels[transfer.status] ?? transfer.status}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2">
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
              onConfirm={() => sendStockTransferAction(transfer.id)}
              onSuccess={() => router.refresh()}
              successMessage={labels.sendSuccess}
              errorMessage={labels.error}
            />
          )}
          {canReceive && (
            <ConfirmActionButton
              trigger={
                <Button>
                  <CheckCircle className="size-4" />
                  {labels.receive}
                </Button>
              }
              title={confirmLabels.confirmReceiveTitle}
              description={confirmLabels.confirmReceiveDescription}
              confirmLabel={confirmLabels.confirm}
              cancelLabel={confirmLabels.cancel}
              variant="default"
              onConfirm={() => receiveStockTransferAction(transfer.id)}
              onSuccess={() => router.refresh()}
              successMessage={labels.receiveSuccess}
              errorMessage={labels.error}
            />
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
              onConfirm={() => cancelStockTransferAction(transfer.id)}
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
              onConfirm={() => deleteStockTransferAction(transfer.id)}
              onSuccess={() => {
                router.push("/dashboard/inventory/stock-transfers");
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
          <CardTitle>{labels.source}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-sm text-muted-foreground">{labels.source}</dt>
              <dd className="font-medium">{transfer.sourceLocationName}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">{labels.destination}</dt>
              <dd className="font-medium">{transfer.destinationLocationName}</dd>
            </div>
            {transfer.sentAt && (
              <div>
                <dt className="text-sm text-muted-foreground">{labels.sentAt}</dt>
                <dd className="font-medium">
                  {new Date(transfer.sentAt).toLocaleString()}
                </dd>
              </div>
            )}
            {transfer.receivedAt && (
              <div>
                <dt className="text-sm text-muted-foreground">{labels.receivedAt}</dt>
                <dd className="font-medium">
                  {new Date(transfer.receivedAt).toLocaleString()}
                </dd>
              </div>
            )}
            {transfer.notes && (
              <div className="sm:col-span-2">
                <dt className="text-sm text-muted-foreground">{labels.notes}</dt>
                <dd className="font-medium">{transfer.notes}</dd>
              </div>
            )}
          </dl>
        </CardContent>
      </Card>

      {transfer.items && transfer.items.length > 0 && (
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
                </TableRow>
              </TableHeader>
              <TableBody>
                {transfer.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.productName}</TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell>{item.unit}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
