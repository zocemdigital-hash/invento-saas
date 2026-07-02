import { Sparkles } from "lucide-react";

import type { AiDashboardInsight } from "@/types/ai-copilot";

interface DashboardAiInsightsProps {
  insights: AiDashboardInsight[];
  title: string;
}

export function DashboardAiInsights({
  insights,
  title,
}: DashboardAiInsightsProps) {
  if (insights.length === 0) return null;

  return (
    <section className="rounded-xl border bg-gradient-to-br from-primary/5 to-transparent p-4">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="size-4 text-primary" />
        <h2 className="text-sm font-semibold">{title}</h2>
      </div>
      <ul className="space-y-2">
        {insights.map((insight) => (
          <li
            key={insight.id}
            className="rounded-lg border bg-background/80 px-3 py-2 text-sm leading-relaxed"
          >
            {insight.text}
          </li>
        ))}
      </ul>
    </section>
  );
}
