"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import { useRouter } from "next/navigation";
import { CheckCircle, Trash2 } from "lucide-react";

import {
  completeGoodsIssueAction,
  deleteGoodsIssueAction,
} from "@/actions/goods-issues";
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
import type { SerializedGoodsIssue } from "@/types/goods-issues";
import type { GoodsIssueDepartment } from "@prisma/client";

interface GoodsIssueDetailLabels {
  issueNumber: string;
  department: string;
  employee: string;
  issueDate: string;
  notes: string;
  status: string;
  products: string;
  product: string;
  quantity: string;
  unit: string;
  costPrice: string;
  total: string;
  stockBefore: string;
  currentStock: string;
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
  departments: Record<GoodsIssueDepartment, string>;
}

interface GoodsIssueDetailProps {
  issue: SerializedGoodsIssue;
  labels: GoodsIssueDetailLabels;
  confirmLabels: ConfirmLabels;
}

export function GoodsIssueDetail({
  issue,
  labels,
  confirmLabels,
}: GoodsIssueDetailProps) {
  const router = useRouter();

  const statusLabels: Record<string, string> = {
    DRAFT: labels.statusDraft,
    PENDING: labels.statusPending,
    COMPLETED: labels.statusCompleted,
    CANCELLED: labels.statusCancelled,
  };

  const canComplete =
    issue.status === "DRAFT" || issue.status === "PENDING";
  const canDelete = issue.status !== "COMPLETED";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{labels.issueNumber}</p>
          <h2 className="text-2xl font-bold">{issue.issueNumber}</h2>
          <Badge variant={issue.status === "COMPLETED" ? "default" : "secondary"}>
            {statusLabels[issue.status] ?? issue.status}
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
              onConfirm={() => completeGoodsIssueAction(issue.id)}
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
              onConfirm={() => deleteGoodsIssueAction(issue.id)}
              onSuccess={() => {
                router.push("/dashboard/inventory/goods-issue");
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
          <CardTitle>{labels.department}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-sm text-muted-foreground">{labels.department}</dt>
              <dd className="font-medium">
                {labels.departments[issue.department] ?? issue.department}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">{labels.employee}</dt>
              <dd className="font-medium">{issue.employeeName}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">{labels.issueDate}</dt>
              <dd className="font-medium">{issue.issueDate}</dd>
            </div>
            {issue.notes && (
              <div className="sm:col-span-2">
                <dt className="text-sm text-muted-foreground">{labels.notes}</dt>
                <dd className="font-medium">{issue.notes}</dd>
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
                <TableHead>{labels.quantity}</TableHead>
                <TableHead>{labels.unit}</TableHead>
                <TableHead>{labels.costPrice}</TableHead>
                <TableHead>{labels.stockBefore}</TableHead>
                <TableHead>{labels.currentStock}</TableHead>
                <TableHead className="text-right">{labels.total}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {issue.items?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.productName}</TableCell>
                  <TableCell>{item.quantity}</TableCell>
                  <TableCell>{item.unit}</TableCell>
                  <TableCell>{formatCurrency(item.costPrice)}</TableCell>
                  <TableCell>{item.stockBefore}</TableCell>
                  <TableCell>
                    {item.currentStock != null
                      ? `${item.currentStock} ${item.unit}`
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right font-medium">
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
            <span>{formatCurrency(issue.grandTotal)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
