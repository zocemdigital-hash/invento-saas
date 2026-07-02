import { getSuggestionsForPage } from "@/lib/ai/resolve-page-context";
import type { AiCopilotLabels } from "@/features/ai-copilot/ai-copilot-provider";
import type { AiPageKind, AiQuickActionId } from "@/types/ai-copilot";

type Translator = (
  key: string,
  params?: Record<string, string | number>,
) => string;

const ALL_SUGGESTION_IDS = [
  ...new Set(
    (
      [
        "dashboard",
        "products",
        "product-detail",
        "suppliers",
        "supplier-detail",
        "goods-receipt",
        "goods-receipt-detail",
        "purchase-orders",
        "purchase-order-detail",
        "goods-issue",
        "stock-transfers",
        "stock-adjustments",
        "stock-count",
        "stock-count-detail",
        "low-stock",
        "audit-log",
        "settings",
        "unknown",
      ] as AiPageKind[]
    ).flatMap((kind) => getSuggestionsForPage(kind)),
  ),
];

const QUICK_ACTION_IDS: AiQuickActionId[] = [
  "generate-po",
  "create-receipt",
  "find-product",
  "open-suppliers",
  "show-inventory",
  "open-stock-count",
  "show-audit-log",
  "find-expensive",
  "find-dead-stock",
  "show-low-stock",
];

export function buildAiCopilotLabels(t: Translator): AiCopilotLabels {
  const suggestionLabels = Object.fromEntries(
    ALL_SUGGESTION_IDS.map((id) => [id, t(`aiCopilot.suggestions.${id}`)]),
  );
  const quickActionLabels = Object.fromEntries(
    QUICK_ACTION_IDS.map((id) => [id, t(`aiCopilot.quickActions.${id}`)]),
  );

  return {
    title: t("aiCopilot.title"),
    subtitle: t("aiCopilot.subtitle"),
    fab: t("aiCopilot.fab"),
    askPlaceholder: t("aiCopilot.askPlaceholder"),
    askButton: t("aiCopilot.askButton"),
    thinking: t("aiCopilot.thinking"),
    suggestionsTitle: t("aiCopilot.suggestionsTitle"),
    quickActionsTitle: t("aiCopilot.quickActionsTitle"),
    recommendationsTitle: t("aiCopilot.recommendationsTitle"),
    close: t("aiCopilot.close"),
    suggestionLabels,
    quickActionLabels,
  };
}
