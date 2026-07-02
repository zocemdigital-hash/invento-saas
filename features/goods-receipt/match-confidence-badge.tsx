"use client";

import { cn } from "@/lib/utils";
import type { MatchConfidence } from "@/types/goods-receipts";

interface MatchConfidenceBadgeLabels {
  high: string;
  medium: string;
  low: string;
  none: string;
}

interface MatchConfidenceBadgeProps {
  confidence: MatchConfidence;
  score?: number;
  labels: MatchConfidenceBadgeLabels;
}

export function MatchConfidenceBadge({
  confidence,
  score,
  labels,
}: MatchConfidenceBadgeProps) {
  const labelMap = {
    high: labels.high,
    medium: labels.medium,
    low: labels.low,
    none: labels.none,
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        confidence === "high" && "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
        confidence === "medium" && "bg-amber-500/15 text-amber-700 dark:text-amber-400",
        confidence === "low" && "bg-red-500/15 text-red-700 dark:text-red-400",
        confidence === "none" && "bg-muted text-muted-foreground",
      )}
    >
      {labelMap[confidence]}
      {score != null && score > 0 && (
        <span className="ml-1 opacity-70">{Math.round(score * 100)}%</span>
      )}
    </span>
  );
}
