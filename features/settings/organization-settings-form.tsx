"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { updateOrganizationDetailsAction } from "@/actions/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { OrganizationSettings } from "@/services/organization.service";

interface OrganizationSettingsFormProps {
  organization: OrganizationSettings;
  labels: {
    name: string;
    address: string;
    vatId: string;
    phone: string;
    email: string;
    save: string;
    success: string;
    error: string;
  };
}

export function OrganizationSettingsForm({
  organization,
  labels,
}: OrganizationSettingsFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const save = (formData: FormData) => {
    startTransition(async () => {
      const result = await updateOrganizationDetailsAction({
        name: String(formData.get("name") ?? ""),
        address: String(formData.get("address") ?? ""),
        vatId: String(formData.get("vatId") ?? ""),
        phone: String(formData.get("phone") ?? ""),
        email: String(formData.get("email") ?? ""),
      });
      if (!result.success) {
        toast.error(result.error ?? labels.error);
        return;
      }
      toast.success(labels.success);
      router.refresh();
    });
  };

  return (
    <form action={save} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="org-name">{labels.name}</Label>
          <Input id="org-name" name="name" defaultValue={organization.name} required />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="org-address">{labels.address}</Label>
          <Textarea id="org-address" name="address" defaultValue={organization.address ?? ""} rows={2} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="org-vat">{labels.vatId}</Label>
          <Input id="org-vat" name="vatId" defaultValue={organization.vatId ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="org-phone">{labels.phone}</Label>
          <Input id="org-phone" name="phone" defaultValue={organization.phone ?? ""} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="org-email">{labels.email}</Label>
          <Input id="org-email" name="email" type="email" defaultValue={organization.email ?? ""} />
        </div>
      </div>
      <Button type="submit" disabled={isPending}>
        {labels.save}
      </Button>
    </form>
  );
}
