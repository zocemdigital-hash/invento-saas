"use client";
import { formatCurrency, formatNumber } from "@/lib/i18n/client-format";

import Link from "next/link";
import { Eye } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { SerializedGoodsIssue } from "@/types/goods-issues";
import type { GoodsIssueDepartment } from "@prisma/client";

interface GoodsIssuesTableLabels {
  issueNumber: string;
  department: string;
  employee: string;
  status: string;
  items: string;
  total: string;
  issueDate: string;
  actions: string;
  view: string;
  statusDraft: string;
  statusPending: string;
  statusCompleted: string;
  statusCancelled: string;
  departments: Record<GoodsIssueDepartment, string>;
}

interface GoodsIssuesTableProps {
  issues: SerializedGoodsIssue[];
  labels: GoodsIssuesTableLabels;
}

function statusVariant(status: string) {
  switch (status) {
    case "COMPLETED":
      return "default" as const;
    case "DRAFT":
    case "PENDING":
      return "secondary" as const;
    case "CANCELLED":
      return "destructive" as const;
    default:
      return "outline" as const;
  }
}

export function GoodsIssuesTable({ issues, labels }: GoodsIssuesTableProps) {
  const statusLabels: Record<string, string> = {
    DRAFT: labels.statusDraft,
    PENDING: labels.statusPending,
    COMPLETED: labels.statusCompleted,
    CANCELLED: labels.statusCancelled,
  };

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{labels.issueNumber}</TableHead>
            <TableHead>{labels.department}</TableHead>
            <TableHead className="hidden md:table-cell">{labels.employee}</TableHead>
            <TableHead>{labels.status}</TableHead>
            <TableHead className="hidden lg:table-cell">{labels.items}</TableHead>
            <TableHead className="text-right">{labels.total}</TableHead>
            <TableHead className="hidden md:table-cell">{labels.issueDate}</TableHead>
            <TableHead className="text-right">{labels.actions}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {issues.map((issue) => (
            <TableRow key={issue.id}>
              <TableCell className="font-medium">{issue.issueNumber}</TableCell>
              <TableCell>
                {labels.departments[issue.department] ?? issue.department}
              </TableCell>
              <TableCell className="hidden md:table-cell max-w-[140px] truncate">
                {issue.employeeName}
              </TableCell>
              <TableCell>
                <Badge variant={statusVariant(issue.status)}>
                  {statusLabels[issue.status] ?? issue.status}
                </Badge>
              </TableCell>
              <TableCell className="hidden lg:table-cell">{issue.itemCount}</TableCell>
              <TableCell className="text-right font-medium">
                {formatCurrency(issue.grandTotal)}
              </TableCell>
              <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                {issue.issueDate}
              </TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/dashboard/inventory/goods-issue/${issue.id}`}>
                    <Eye className="size-4" />
                    <span className="sr-only">{labels.view}</span>
                  </Link>
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function GoodsIssuesTableEmpty({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed bg-muted/30 px-6 py-16 text-center">
      <p className="text-muted-foreground">{message}</p>
    </div>
  );
}
