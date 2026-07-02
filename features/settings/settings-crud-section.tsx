"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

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

type CrudItem = {
  id: string;
  name: string;
  description?: string | null;
  productCount?: number;
};

interface SettingsCrudSectionProps {
  items: CrudItem[];
  labels: {
    add: string;
    edit: string;
    delete: string;
    name: string;
    description: string;
    products: string;
    save: string;
    cancel: string;
    confirmDelete: string;
    createSuccess: string;
    updateSuccess: string;
    deleteSuccess: string;
    error: string;
  };
  onCreate: (data: { name: string; description?: string }) => Promise<{ success: boolean; error?: string }>;
  onUpdate: (id: string, data: { name: string; description?: string }) => Promise<{ success: boolean; error?: string }>;
  onDelete: (id: string) => Promise<{ success: boolean; error?: string }>;
}

export function SettingsCrudSection({
  items,
  labels,
  onCreate,
  onUpdate,
  onDelete,
}: SettingsCrudSectionProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editing, setEditing] = useState<CrudItem | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setOpen(true);
  };

  const openEdit = (item: CrudItem) => {
    setEditing(item);
    setName(item.name);
    setDescription(item.description ?? "");
    setOpen(true);
  };

  const save = () => {
    if (!name.trim()) return;
    startTransition(async () => {
      const payload = { name: name.trim(), description: description.trim() || undefined };
      const result = editing
        ? await onUpdate(editing.id, payload)
        : await onCreate(payload);
      if (!result.success) {
        toast.error(result.error ?? labels.error);
        return;
      }
      toast.success(editing ? labels.updateSuccess : labels.createSuccess);
      setOpen(false);
      router.refresh();
    });
  };

  const confirmDelete = () => {
    if (!deleteId) return;
    startTransition(async () => {
      const result = await onDelete(deleteId);
      if (!result.success) {
        toast.error(result.error ?? labels.error);
        return;
      }
      toast.success(labels.deleteSuccess);
      setDeleteId(null);
      router.refresh();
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
            <TableHead>{labels.description}</TableHead>
            {items.some((i) => i.productCount != null) ? (
              <TableHead className="text-right">{labels.products}</TableHead>
            ) : null}
            <TableHead className="w-24" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="font-medium">{item.name}</TableCell>
              <TableCell className="text-muted-foreground">
                {item.description || "—"}
              </TableCell>
              {items.some((i) => i.productCount != null) ? (
                <TableCell className="text-right tabular-nums">
                  {item.productCount ?? 0}
                </TableCell>
              ) : null}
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
              <Label htmlFor="crud-name">{labels.name}</Label>
              <Input id="crud-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="crud-desc">{labels.description}</Label>
              <Input
                id="crud-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
              {labels.cancel}
            </Button>
            <Button onClick={save} disabled={isPending || !name.trim()}>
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
