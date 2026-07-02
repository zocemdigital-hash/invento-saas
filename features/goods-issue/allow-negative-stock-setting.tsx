"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { updateAllowNegativeStockAction } from "@/actions/goods-issues";
import { Label } from "@/components/ui/label";

interface AllowNegativeStockSettingProps {
  initialValue: boolean;
  labels: {
    title: string;
    description: string;
    success: string;
    error: string;
  };
}

export function AllowNegativeStockSetting({
  initialValue,
  labels,
}: AllowNegativeStockSettingProps) {
  const [isPending, startTransition] = useTransition();
  const [checked, setChecked] = useState(initialValue);

  const handleChange = (value: boolean) => {
    setChecked(value);
    startTransition(async () => {
      const result = await updateAllowNegativeStockAction(value);
      if (!result.success) {
        setChecked(!value);
        toast.error(result.error ?? labels.error);
        return;
      }
      toast.success(labels.success);
    });
  };

  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
      <div className="space-y-0.5">
        <Label htmlFor="allow-negative-stock">{labels.title}</Label>
        <p className="text-sm text-muted-foreground">{labels.description}</p>
      </div>
      <input
        id="allow-negative-stock"
        type="checkbox"
        checked={checked}
        onChange={(e) => handleChange(e.target.checked)}
        disabled={isPending}
        className="size-5 rounded border-input accent-primary cursor-pointer disabled:opacity-50"
      />
    </div>
  );
}
