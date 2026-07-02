"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { updateGeneralSettingsAction } from "@/actions/settings";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { OrganizationSettings } from "@/services/organization.service";
import { localeFlags, localeNames, locales } from "@/lib/i18n/config";

interface GeneralSettingsProps {
  organization: OrganizationSettings;
  labels: {
    locale: string;
    dateFormat: string;
    timeFormat: string;
    timezone: string;
    save: string;
    success: string;
    error: string;
  };
}

export function GeneralSettings({ organization, labels }: GeneralSettingsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [defaultLocale, setDefaultLocale] = useState(organization.defaultLocale);
  const [dateFormat, setDateFormat] = useState(organization.dateFormat);
  const [timeFormat, setTimeFormat] = useState(organization.timeFormat);
  const [timezone, setTimezone] = useState(organization.timezone);

  const save = () => {
    startTransition(async () => {
      const result = await updateGeneralSettingsAction({
        defaultLocale,
        dateFormat,
        timeFormat,
        timezone,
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
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>{labels.locale}</Label>
          <Select value={defaultLocale} onValueChange={setDefaultLocale}>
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
        <div className="space-y-2">
          <Label>{labels.dateFormat}</Label>
          <Select value={dateFormat} onValueChange={setDateFormat}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="dd.MM.yyyy">31.12.2026</SelectItem>
              <SelectItem value="MM/dd/yyyy">12/31/2026</SelectItem>
              <SelectItem value="yyyy-MM-dd">2026-12-31</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>{labels.timeFormat}</Label>
          <Select value={timeFormat} onValueChange={setTimeFormat}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="HH:mm">24h (14:30)</SelectItem>
              <SelectItem value="h:mm a">12h (2:30 PM)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>{labels.timezone}</Label>
          <Select value={timezone} onValueChange={setTimezone}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Europe/Zagreb">Europe/Zagreb</SelectItem>
              <SelectItem value="Europe/London">Europe/London</SelectItem>
              <SelectItem value="Europe/Berlin">Europe/Berlin</SelectItem>
              <SelectItem value="America/New_York">America/New_York</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button type="button" onClick={save} disabled={isPending}>
        {labels.save}
      </Button>
    </div>
  );
}
