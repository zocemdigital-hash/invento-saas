import { Badge } from "@/components/ui/badge";
import type { StockLevel } from "@/lib/stock-status";

interface StockLevelBadgeProps {
  level: StockLevel;
  labels: {
    healthy: string;
    low: string;
    critical: string;
  };
}

export function StockLevelBadge({ level, labels }: StockLevelBadgeProps) {
  const variant =
    level === "critical"
      ? "destructive"
      : level === "low"
        ? "warning"
        : "success";

  const label =
    level === "critical"
      ? labels.critical
      : level === "low"
        ? labels.low
        : labels.healthy;

  return <Badge variant={variant}>{label}</Badge>;
}
