"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AppearanceSettingsProps {
  labels: {
    theme: string;
    light: string;
    dark: string;
    system: string;
  };
}

export function AppearanceSettings({ labels }: AppearanceSettingsProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  return (
    <div className="max-w-sm space-y-2">
      <Label htmlFor="theme-select">{labels.theme}</Label>
      <Select value={theme ?? "system"} onValueChange={setTheme}>
        <SelectTrigger id="theme-select">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="light">{labels.light}</SelectItem>
          <SelectItem value="dark">{labels.dark}</SelectItem>
          <SelectItem value="system">{labels.system}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
