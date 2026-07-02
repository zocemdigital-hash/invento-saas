/**
 * AI Copilot entry point.
 * Swap `copilot.service` internals for OpenAI/Anthropic when ready.
 */
export {
  askAiCopilot,
  getAiDashboardInsights,
  getAiHomeBriefing,
  getAiPageSuggestions,
  getAiQuickActions,
  suggestPurchaseOrder,
  summarizeReceiptImport,
} from "@/services/ai/copilot.service";

export { buildAiOrgSnapshot } from "@/services/ai/build-context";
