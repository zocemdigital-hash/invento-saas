"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { updateCurrencySettingsAction } from "@/actions/settings";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface CurrencySettingsProps {
  defaultCurrency: string;
  labels: {
    currency: string;
    save: string;
    success: string;
    error: string;
  };
}

export function CurrencySettings({ defaultCurrency, labels }: CurrencySettingsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  let currency = defaultCurrency;

  const save = () => {
    startTransition(async () => {
      const result = await updateCurrencySettingsAction(currency);
      if (!result.success) {
        toast.error(result.error ?? labels.error);
        return;
      }
      toast.success(labels.success);
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="max-w-sm space-y-2">
        <Label htmlFor="currency">{labels.currency}</Label>
        <Select
          defaultValue={defaultCurrency}
          onValueChange={(value) => {
            currency = value;
          }}
        >
          <SelectTrigger id="currency">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="EUR">EUR — Euro</SelectItem>
            <SelectItem value="USD">USD — US Dollar</SelectItem>
            <SelectItem value="GBP">GBP — British Pound</SelectItem>
            <SelectItem value="HRK">HRK — Croatian Kuna</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button type="button" onClick={save} disabled={isPending}>
        {labels.save}
      </Button>
    </div>
  );
}
