"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { updateEmailNotificationsAction } from "@/actions/settings";
import { updateLowStockAlertsEnabledAction } from "@/actions/low-stock-alerts";
import { Label } from "@/components/ui/label";

interface NotificationsSettingsProps {
  lowStockAlertsEnabled: boolean;
  emailNotificationsEnabled: boolean;
  labels: {
    lowStockTitle: string;
    lowStockDescription: string;
    emailTitle: string;
    emailDescription: string;
    lowStockSuccess: string;
    emailSuccess: string;
    error: string;
  };
}

export function NotificationsSettings({
  lowStockAlertsEnabled,
  emailNotificationsEnabled,
  labels,
}: NotificationsSettingsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const toggleLowStock = (checked: boolean) => {
    startTransition(async () => {
      const result = await updateLowStockAlertsEnabledAction(checked);
      if (!result.success) {
        toast.error(result.error ?? labels.error);
        return;
      }
      toast.success(labels.lowStockSuccess);
      router.refresh();
    });
  };

  const toggleEmail = (checked: boolean) => {
    startTransition(async () => {
      const result = await updateEmailNotificationsAction(checked);
      if (!result.success) {
        toast.error(result.error ?? labels.error);
        return;
      }
      toast.success(labels.emailSuccess);
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 rounded-lg border p-4">
        <div className="space-y-0.5">
          <Label htmlFor="low-stock-alerts">{labels.lowStockTitle}</Label>
          <p className="text-sm text-muted-foreground">{labels.lowStockDescription}</p>
        </div>
        <input
          id="low-stock-alerts"
          type="checkbox"
          checked={lowStockAlertsEnabled}
          disabled={isPending}
          onChange={(event) => toggleLowStock(event.target.checked)}
          className="size-5 rounded border-input accent-primary cursor-pointer disabled:opacity-50"
        />
      </div>
      <div className="flex items-start justify-between gap-4 rounded-lg border p-4">
        <div className="space-y-0.5">
          <Label htmlFor="email-notifications">{labels.emailTitle}</Label>
          <p className="text-sm text-muted-foreground">{labels.emailDescription}</p>
        </div>
        <input
          id="email-notifications"
          type="checkbox"
          checked={emailNotificationsEnabled}
          disabled={isPending}
          onChange={(event) => toggleEmail(event.target.checked)}
          className="size-5 rounded border-input accent-primary cursor-pointer disabled:opacity-50"
        />
      </div>
    </div>
  );
}
