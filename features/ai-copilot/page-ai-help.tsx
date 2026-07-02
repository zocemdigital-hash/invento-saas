"use client";

import { HelpCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAiCopilot } from "@/features/ai-copilot/ai-copilot-provider";

interface PageAiHelpProps {
  label: string;
  queryId?: string;
}

export function PageAiHelp({ label, queryId }: PageAiHelpProps) {
  const { setOpen, openWithQuery } = useAiCopilot();

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="gap-2 text-muted-foreground"
      onClick={() => {
        if (queryId) {
          openWithQuery(queryId);
        } else {
          setOpen(true);
        }
      }}
    >
      <HelpCircle className="size-4" />
      {label}
    </Button>
  );
}
