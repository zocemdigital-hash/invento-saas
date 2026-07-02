"use client";

import Link from "next/link";
import { Eye, Pencil, Truck } from "lucide-react";

import { SupplierAvatar } from "@/components/supplier-avatar";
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
import { DeleteSupplierDialog } from "@/features/suppliers/delete-supplier-dialog";
import type { SupplierListItem } from "@/types/suppliers";

interface SuppliersTableLabels {
  company: string;
  contact: string;
  location: string;
  products: string;
  status: string;
  active: string;
  inactive: string;
  actions: string;
  view: string;
  edit: string;
}

interface SuppliersTableProps {
  suppliers: SupplierListItem[];
  labels: SuppliersTableLabels;
  deleteLabels: {
    title: string;
    description: string;
    confirm: string;
    cancel: string;
    success: string;
    error: string;
  };
}

export function SuppliersTable({
  suppliers,
  labels,
  deleteLabels,
}: SuppliersTableProps) {
  return (
    <div className="rounded-xl border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">{labels.company}</TableHead>
            <TableHead className="hidden md:table-cell">{labels.contact}</TableHead>
            <TableHead className="hidden lg:table-cell">{labels.location}</TableHead>
            <TableHead>{labels.products}</TableHead>
            <TableHead>{labels.status}</TableHead>
            <TableHead className="pr-4 text-right">{labels.actions}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {suppliers.map((supplier) => (
            <TableRow key={supplier.id}>
              <TableCell className="pl-4">
                <div className="flex items-center gap-3">
                  <SupplierAvatar
                    companyName={supplier.companyName}
                    logoUrl={supplier.logoUrl}
                    logoThumbnailUrl={supplier.logoThumbnailUrl}
                    size="sm"
                  />
                  <div>
                    <p className="font-medium">{supplier.companyName}</p>
                    {supplier.vatNumber && (
                      <p className="text-xs text-muted-foreground">{supplier.vatNumber}</p>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <div className="text-sm">
                  {supplier.contactName && <p>{supplier.contactName}</p>}
                  {supplier.email && (
                    <p className="text-muted-foreground">{supplier.email}</p>
                  )}
                </div>
              </TableCell>
              <TableCell className="hidden lg:table-cell text-muted-foreground text-sm">
                {[supplier.city, supplier.country].filter(Boolean).join(", ") || "—"}
              </TableCell>
              <TableCell>{supplier.productCount ?? 0}</TableCell>
              <TableCell>
                <Badge variant={supplier.isActive ? "default" : "secondary"}>
                  {supplier.isActive ? labels.active : labels.inactive}
                </Badge>
              </TableCell>
              <TableCell className="pr-4">
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon" className="size-8" asChild>
                    <Link href={`/dashboard/suppliers/${supplier.id}`}>
                      <Eye className="size-4" />
                      <span className="sr-only">{labels.view}</span>
                    </Link>
                  </Button>
                  <Button variant="ghost" size="icon" className="size-8" asChild>
                    <Link href={`/dashboard/suppliers/${supplier.id}/edit`}>
                      <Pencil className="size-4" />
                      <span className="sr-only">{labels.edit}</span>
                    </Link>
                  </Button>
                  <DeleteSupplierDialog
                    supplierId={supplier.id}
                    supplierName={supplier.companyName}
                    labels={deleteLabels}
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function SuppliersTableEmpty({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-6 py-16 text-center">
      <span className="mb-4 flex size-12 items-center justify-center rounded-full border bg-background">
        <Truck className="size-5 text-muted-foreground" />
      </span>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
