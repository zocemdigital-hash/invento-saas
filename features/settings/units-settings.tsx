"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  createUnitAction,
  deleteUnitAction,
  updateUnitAction,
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

type UnitItem = {
  id: string;
  name: string;
  abbreviation: string;
  isDefault: boolean;
};

interface UnitsSettingsProps {
  items: UnitItem[];
  labels: {
    add: string;
    edit: string;
    delete: string;
    name: string;
    abbreviation: string;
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

export function UnitsSettings({ items, labels }: UnitsSettingsProps) {
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editing, setEditing] = useState<UnitItem | null>(null);
  const [name, setName] = useState("");
  const [abbreviation, setAbbreviation] = useState("");

  const openCreate = () => {
    setEditing(null);
    setName("");
    setAbbreviation("");
    setOpen(true);
  };

  const openEdit = (item: UnitItem) => {
    setEditing(item);
    setName(item.name);
    setAbbreviation(item.abbreviation);
    setOpen(true);
  };

  const save = () => {
    if (!name.trim() || !abbreviation.trim()) return;
    startTransition(async () => {
      const payload = { name: name.trim(), abbreviation: abbreviation.trim() };
      const result = editing
        ? await updateUnitAction(editing.id, payload)
        : await createUnitAction(payload);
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
      const result = await deleteUnitAction(deleteId);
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
            <TableHead>{labels.abbreviation}</TableHead>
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
              <TableCell>{item.abbreviation}</TableCell>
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
              <Label htmlFor="unit-name">{labels.name}</Label>
              <Input id="unit-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="unit-abbr">{labels.abbreviation}</Label>
              <Input
                id="unit-abbr"
                value={abbreviation}
                onChange={(e) => setAbbreviation(e.target.value)}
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
