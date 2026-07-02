"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import type { OrganizationType } from "@prisma/client";

import { updateBusinessProfileAction } from "@/actions/organization";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface BusinessProfileSettingProps {
  initialType: OrganizationType;
  labels: {
    title: string;
    description: string;
    typeLabel: string;
    success: string;
    error: string;
    types: Record<OrganizationType, string>;
  };
}

export function BusinessProfileSetting({
  initialType,
  labels,
}: BusinessProfileSettingProps) {
  const [type, setType] = useState<OrganizationType>(initialType);
  const [isPending, startTransition] = useTransition();

  const handleChange = (value: OrganizationType) => {
    setType(value);
    startTransition(async () => {
      const result = await updateBusinessProfileAction(value);
      if (!result.success) {
        toast.error(result.error ?? labels.error);
        setType(initialType);
        return;
      }
      toast.success(labels.success);
    });
  };

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-medium">{labels.title}</h3>
        <p className="text-sm text-muted-foreground">{labels.description}</p>
      </div>
      <div className="max-w-xs space-y-2">
        <Label htmlFor="business-type">{labels.typeLabel}</Label>
        <Select
          value={type}
          onValueChange={(v) => handleChange(v as OrganizationType)}
          disabled={isPending}
        >
          <SelectTrigger id="business-type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(labels.types) as OrganizationType[]).map((key) => (
              <SelectItem key={key} value={key}>
                {labels.types[key]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
