"use client";

import { useState, useTransition } from "react";
import { ChevronDown, ChevronUp, Eye, EyeOff, Settings2 } from "lucide-react";
import { toast } from "sonner";

import { saveDashboardLayoutAction } from "@/actions/dashboard";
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
import {
  DEFAULT_WIDGET_ORDER,
  type DashboardLayoutConfig,
  type DashboardWidgetId,
} from "@/types/dashboard";

const WIDGET_LABELS: Record<DashboardWidgetId, string> = {
  alerts: "Alerts",
  kpis: "KPI Cards",
  "quick-actions": "Quick Actions",
  charts: "Charts",
  "low-stock": "Low Stock & Widgets",
  "latest-receipts": "Latest Receipts",
  "recent-transactions": "Recent Transactions",
  "recent-suppliers": "Recent Suppliers",
  "activity-timeline": "Activity Timeline",
};

interface DashboardSettingsDialogProps {
  layout: DashboardLayoutConfig;
  labels: {
    title: string;
    description: string;
    save: string;
    cancel: string;
    show: string;
    hide: string;
    moveUp: string;
    moveDown: string;
    saved: string;
    error: string;
  };
  onLayoutChange: (layout: DashboardLayoutConfig) => void;
}

export function DashboardSettingsDialog({
  layout,
  labels,
  onLayoutChange,
}: DashboardSettingsDialogProps) {
  const [open, setOpen] = useState(false);
  const [local, setLocal] = useState(layout);
  const [isPending, startTransition] = useTransition();

  const order = local.widgetOrder.length
    ? local.widgetOrder
    : DEFAULT_WIDGET_ORDER;

  const toggleHidden = (id: DashboardWidgetId) => {
    setLocal((prev) => {
      const hidden = prev.hiddenWidgets.includes(id)
        ? prev.hiddenWidgets.filter((w) => w !== id)
        : [...prev.hiddenWidgets, id];
      return { ...prev, hiddenWidgets: hidden };
    });
  };

  const move = (id: DashboardWidgetId, direction: -1 | 1) => {
    setLocal((prev) => {
      const list = [...(prev.widgetOrder.length ? prev.widgetOrder : DEFAULT_WIDGET_ORDER)];
      const idx = list.indexOf(id);
      if (idx < 0) return prev;
      const newIdx = idx + direction;
      if (newIdx < 0 || newIdx >= list.length) return prev;
      [list[idx], list[newIdx]] = [list[newIdx], list[idx]];
      return { ...prev, widgetOrder: list };
    });
  };

  const save = () => {
    startTransition(async () => {
      const result = await saveDashboardLayoutAction(local);
      if (!result.success) {
        toast.error(labels.error);
        return;
      }
      onLayoutChange(local);
      toast.success(labels.saved);
      setOpen(false);
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) setLocal(layout);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Settings2 className="size-4" />
          {labels.title}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{labels.title}</DialogTitle>
          <DialogDescription>{labels.description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {order.map((id) => {
            const hidden = local.hiddenWidgets.includes(id);
            return (
              <div
                key={id}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <span className="text-sm font-medium">{WIDGET_LABELS[id]}</span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    onClick={() => move(id, -1)}
                    aria-label={labels.moveUp}
                  >
                    <ChevronUp className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    onClick={() => move(id, 1)}
                    aria-label={labels.moveDown}
                  >
                    <ChevronDown className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    onClick={() => toggleHidden(id)}
                    aria-label={hidden ? labels.show : labels.hide}
                  >
                    {hidden ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {labels.cancel}
          </Button>
          <Button onClick={save} disabled={isPending}>
            {labels.save}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
