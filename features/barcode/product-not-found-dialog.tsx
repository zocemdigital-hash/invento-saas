"use client";

import Link from "next/link";
import { PackagePlus, ScanLine } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ProductNotFoundDialogProps {
  open: boolean;
  barcode: string;
  onOpenChange: (open: boolean) => void;
  onScanAgain: () => void;
  labels: {
    title: string;
    description: string;
    createProduct: string;
    scanAgain: string;
  };
}

export function ProductNotFoundDialog({
  open,
  barcode,
  onOpenChange,
  onScanAgain,
  labels,
}: ProductNotFoundDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{labels.title}</DialogTitle>
          <DialogDescription>
            {labels.description.replace("{barcode}", barcode)}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col gap-2 sm:flex-row">
          <Button variant="outline" onClick={onScanAgain}>
            <ScanLine className="size-4" />
            {labels.scanAgain}
          </Button>
          <Button asChild>
            <Link
              href={`/dashboard/products/new?barcode=${encodeURIComponent(barcode)}`}
            >
              <PackagePlus className="size-4" />
              {labels.createProduct}
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
