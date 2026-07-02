"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

import { deleteSupplierAction } from "@/actions/suppliers";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface DeleteSupplierDialogProps {
  supplierId: string;
  supplierName: string;
  labels: {
    title: string;
    description: string;
    confirm: string;
    cancel: string;
    success: string;
    error: string;
  };
}

export function DeleteSupplierDialog({
  supplierId,
  supplierName,
  labels,
}: DeleteSupplierDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      const result = await deleteSupplierAction(supplierId);
      if (result.success) {
        toast.success(labels.success);
        setOpen(false);
        router.refresh();
        return;
      }
      toast.error(!result.success ? result.error : labels.error);
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 text-destructive hover:text-destructive"
        >
          <Trash2 className="size-4" />
          <span className="sr-only">{labels.confirm}</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{labels.title}</DialogTitle>
          <DialogDescription>
            {labels.description.replace("{name}", supplierName)}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
            {labels.cancel}
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={isPending}>
            {labels.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
