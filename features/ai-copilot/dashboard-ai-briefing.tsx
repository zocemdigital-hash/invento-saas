import { Sparkles } from "lucide-react";

import type { AiBriefing } from "@/types/ai-copilot";

interface DashboardAiBriefingProps {
  briefing: AiBriefing;
  recommendationsTitle: string;
}

export function DashboardAiBriefing({
  briefing,
  recommendationsTitle,
}: DashboardAiBriefingProps) {
  return (
    <section className="rounded-xl border bg-background p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
          <Sparkles className="size-5 text-primary" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">{briefing.greeting}</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">
            {briefing.headline}
          </h2>
          {briefing.recommendations.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {recommendationsTitle}
              </p>
              <ul className="mt-2 space-y-2">
                {briefing.recommendations.map((line) => (
                  <li key={line} className="flex gap-2 text-sm leading-relaxed">
                    <span className="text-primary">•</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
