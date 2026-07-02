"use client";

import { AiCopilotProvider, type AiCopilotLabels } from "@/features/ai-copilot/ai-copilot-provider";
import { AiCopilotFab, AiCopilotPanel } from "@/features/ai-copilot/ai-copilot-panel";
import type { AiQuickAction } from "@/types/ai-copilot";

interface AiCopilotShellProps {
  labels: AiCopilotLabels;
  quickActions: AiQuickAction[];
  children: React.ReactNode;
}

export function AiCopilotShell({
  labels,
  quickActions,
  children,
}: AiCopilotShellProps) {
  return (
    <AiCopilotProvider labels={labels} quickActions={quickActions}>
      {children}
      <AiCopilotFab />
      <AiCopilotPanel />
    </AiCopilotProvider>
  );
}
