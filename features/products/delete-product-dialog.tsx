"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

import { deleteProductAction } from "@/actions/products";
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

interface DeleteProductDialogProps {
  productId: string;
  productName: string;
  labels: {
    title: string;
    description: string;
    confirm: string;
    cancel: string;
    success: string;
    error: string;
  };
  redirectOnSuccess?: boolean;
  showLabel?: boolean;
}

export function DeleteProductDialog({
  productId,
  productName,
  labels,
  redirectOnSuccess = false,
  showLabel = false,
}: DeleteProductDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      const result = await deleteProductAction(productId);

      if (result.success) {
        toast.success(labels.success);
        setOpen(false);
        if (redirectOnSuccess) {
          router.push("/dashboard/products");
        } else {
          router.refresh();
        }
        return;
      }

      toast.error(result.error || labels.error);
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {showLabel ? (
          <Button variant="destructive" size="sm">
            <Trash2 className="size-4" />
            {labels.confirm}
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-destructive hover:text-destructive"
          >
            <Trash2 className="size-4" />
            <span className="sr-only">{labels.confirm}</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{labels.title}</DialogTitle>
          <DialogDescription>
            {labels.description.replace("{name}", productName)}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isPending}
          >
            {labels.cancel}
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isPending}
          >
            {labels.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
