"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { setLocaleAction } from "@/actions/locale";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { localeFlags, localeNames, locales, type Locale } from "@/lib/i18n/config";

interface LanguageSettingsProps {
  currentLocale: Locale;
  labels: {
    description: string;
    language: string;
    success: string;
    error: string;
  };
}

export function LanguageSettings({ currentLocale, labels }: LanguageSettingsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const changeLocale = (value: Locale) => {
    if (value === currentLocale) return;

    startTransition(async () => {
      const result = await setLocaleAction(value);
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
      <p className="text-sm text-muted-foreground">{labels.description}</p>
      <div className="max-w-sm space-y-2">
        <Label>{labels.language}</Label>
        <Select
          value={currentLocale}
          onValueChange={(v) => changeLocale(v as Locale)}
          disabled={isPending}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {locales.map((code) => (
              <SelectItem key={code} value={code}>
                {localeFlags[code]} {localeNames[code]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
