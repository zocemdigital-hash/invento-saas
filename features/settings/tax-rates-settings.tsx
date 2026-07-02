"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  createTaxRateAction,
  deleteTaxRateAction,
  updateTaxRateAction,
} from "@/actions/settings";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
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

type TaxRateItem = {
  id: string;
  name: string;
  rate: number | { toNumber?: () => number };
  isDefault: boolean;
};

interface TaxRatesSettingsProps {
  items: TaxRateItem[];
  labels: {
    add: string;
    edit: string;
    delete: string;
    name: string;
    rate: string;
    default: string;
    save: string;
    cancel: string;
    confirmDelete: string;
    createSuccess: string;
    updateSuccess: string;
    deleteSuccess: string;
    error: string;
  };
}

function toRate(value: TaxRateItem["rate"]): number {
  if (typeof value === "number") return value;
  return Number(value);
}

export function TaxRatesSettings({ items, labels }: TaxRatesSettingsProps) {
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editing, setEditing] = useState<TaxRateItem | null>(null);
  const [name, setName] = useState("");
  const [rate, setRate] = useState("25");

  const openCreate = () => {
    setEditing(null);
    setName("");
    setRate("25");
    setOpen(true);
  };

  const openEdit = (item: TaxRateItem) => {
    setEditing(item);
    setName(item.name);
    setRate(String(toRate(item.rate)));
    setOpen(true);
  };

  const save = () => {
    const parsedRate = Number(rate);
    if (!name.trim() || Number.isNaN(parsedRate)) return;
    startTransition(async () => {
      const payload = { name: name.trim(), rate: parsedRate };
      const result = editing
        ? await updateTaxRateAction(editing.id, payload)
        : await createTaxRateAction(payload);
      if (!result.success) {
        toast.error(result.error ?? labels.error);
        return;
      }
      toast.success(editing ? labels.updateSuccess : labels.createSuccess);
      setOpen(false);
    });
  };

  const confirmDelete = () => {
    if (!deleteId) return;
    startTransition(async () => {
      const result = await deleteTaxRateAction(deleteId);
      if (!result.success) {
        toast.error(result.error ?? labels.error);
        return;
      }
      toast.success(labels.deleteSuccess);
      setDeleteId(null);
    });
  };

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button type="button" size="sm" onClick={openCreate} disabled={isPending}>
          <Plus className="mr-2 h-4 w-4" />
          {labels.add}
        </Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{labels.name}</TableHead>
            <TableHead>{labels.rate}</TableHead>
            <TableHead className="w-24" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="font-medium">
                {item.name}
                {item.isDefault ? (
                  <span className="ml-2 text-xs text-muted-foreground">({labels.default})</span>
                ) : null}
              </TableCell>
              <TableCell>{toRate(item.rate)}%</TableCell>
              <TableCell>
                <div className="flex justify-end gap-1">
                  <Button type="button" variant="ghost" size="icon" onClick={() => openEdit(item)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleteId(item.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? labels.edit : labels.add}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="tax-name">{labels.name}</Label>
              <Input id="tax-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tax-rate">{labels.rate}</Label>
              <Input
                id="tax-rate"
                type="number"
                min={0}
                max={100}
                step={0.01}
                value={rate}
                onChange={(e) => setRate(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
              {labels.cancel}
            </Button>
            <Button onClick={save} disabled={isPending}>
              {labels.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteId != null} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{labels.delete}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{labels.confirmDelete}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)} disabled={isPending}>
              {labels.cancel}
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={isPending}>
              {labels.delete}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
