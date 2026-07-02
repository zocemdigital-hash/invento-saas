"use client";

import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAiCopilot } from "@/features/ai-copilot/ai-copilot-provider";

interface AiAskButtonProps {
  queryId: string;
  label: string;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "lg";
}

export function AiAskButton({
  queryId,
  label,
  variant = "outline",
  size = "sm",
}: AiAskButtonProps) {
  const { openWithQuery } = useAiCopilot();

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className="gap-2"
      onClick={() => openWithQuery(queryId)}
    >
      <Sparkles className="size-4" />
      {label}
    </Button>
  );
}
