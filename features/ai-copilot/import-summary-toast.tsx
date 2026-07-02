"use client";

import { fetchImportSummaryAction } from "@/actions/ai-copilot";
import { useAiCopilot } from "@/features/ai-copilot/ai-copilot-provider";
import type { AiMessageBlock } from "@/types/ai-copilot";

export function useAiImportSummary() {
  const { setOpen, appendMessages } = useAiCopilot();

  return async (stats: {
    imported: number;
    newProducts: number;
    priceIncreases?: number;
    priceDecreases?: number;
  }) => {
    const result = await fetchImportSummaryAction(stats);
    if (!result.success || !result.data) return;

    const block: AiMessageBlock = {
      id: `import-${Date.now()}`,
      role: "assistant",
      title: result.data.lines[0],
      lines: [],
      bullets: result.data.bullets,
    };

    appendMessages([block]);
    setOpen(true);
  };
}
