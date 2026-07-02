"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useTransition,
} from "react";
import { usePathname, useRouter } from "next/navigation";

import {
  askAiCopilotAction,
  fetchAiBriefingAction,
  fetchAiSuggestionsAction,
} from "@/actions/ai-copilot";
import type {
  AiBriefing,
  AiMessageBlock,
  AiQuickAction,
} from "@/types/ai-copilot";

export type AiCopilotLabels = {
  title: string;
  subtitle: string;
  fab: string;
  askPlaceholder: string;
  askButton: string;
  thinking: string;
  suggestionsTitle: string;
  quickActionsTitle: string;
  recommendationsTitle: string;
  close: string;
  suggestionLabels: Record<string, string>;
  quickActionLabels: Record<string, string>;
};

type AiCopilotContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  openWithQuery: (queryId: string) => void;
  messages: AiMessageBlock[];
  briefing: AiBriefing | null;
  suggestionIds: string[];
  quickActions: AiQuickAction[];
  isPending: boolean;
  labels: AiCopilotLabels;
  ask: (queryId: string) => void;
  refreshBriefing: () => void;
  runQuickAction: (action: AiQuickAction) => void;
  appendMessages: (blocks: AiMessageBlock[]) => void;
};

const AiCopilotContext = createContext<AiCopilotContextValue | null>(null);

export function useAiCopilot() {
  const ctx = useContext(AiCopilotContext);
  if (!ctx) {
    throw new Error("useAiCopilot must be used within AiCopilotProvider");
  }
  return ctx;
}

interface AiCopilotProviderProps {
  labels: AiCopilotLabels;
  quickActions: AiQuickAction[];
  children: React.ReactNode;
}

export function AiCopilotProvider({
  labels,
  quickActions,
  children,
}: AiCopilotProviderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<AiMessageBlock[]>([]);
  const [briefing, setBriefing] = useState<AiBriefing | null>(null);
  const [suggestionIds, setSuggestionIds] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  const loadContext = useCallback(() => {
    startTransition(async () => {
      const [briefingRes, suggestionsRes] = await Promise.all([
        fetchAiBriefingAction(),
        fetchAiSuggestionsAction(pathname),
      ]);
      if (briefingRes.success && briefingRes.data) {
        setBriefing(briefingRes.data);
      }
      if (suggestionsRes.success && suggestionsRes.data) {
        setSuggestionIds(suggestionsRes.data.map((s) => s.id));
      }
    });
  }, [pathname]);

  const ask = useCallback(
    (queryId: string) => {
      startTransition(async () => {
        const result = await askAiCopilotAction({ queryId, pathname });
        if (result.success && result.data) {
          setMessages((prev) => [...prev, ...result.data!]);
        }
      });
    },
    [pathname],
  );

  const openWithQuery = useCallback(
    (queryId: string) => {
      setOpen(true);
      loadContext();
      ask(queryId);
    },
    [ask, loadContext],
  );

  const handleSetOpen = useCallback(
    (value: boolean) => {
      setOpen(value);
      if (value) {
        loadContext();
      }
    },
    [loadContext],
  );

  const runQuickAction = useCallback(
    (action: AiQuickAction) => {
      if (action.query) {
        openWithQuery(action.query);
        return;
      }
      setOpen(false);
      router.push(action.href);
    },
    [openWithQuery, router],
  );

  const appendMessages = useCallback((blocks: AiMessageBlock[]) => {
    setMessages((prev) => [...prev, ...blocks]);
  }, []);

  const value = useMemo(
    () => ({
      open,
      setOpen: handleSetOpen,
      openWithQuery,
      messages,
      briefing,
      suggestionIds,
      quickActions,
      isPending,
      labels,
      ask,
      refreshBriefing: loadContext,
      runQuickAction,
      appendMessages,
    }),
    [
      open,
      handleSetOpen,
      openWithQuery,
      messages,
      briefing,
      suggestionIds,
      quickActions,
      isPending,
      labels,
      ask,
      loadContext,
      runQuickAction,
      appendMessages,
    ],
  );

  return (
    <AiCopilotContext.Provider value={value as AiCopilotContextValue}>
      {children}
    </AiCopilotContext.Provider>
  );
}
