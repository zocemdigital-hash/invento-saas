"use client";

import Link from "next/link";
import { Loader2, Sparkles, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAiCopilot } from "@/features/ai-copilot/ai-copilot-provider";

export function AiCopilotFab() {
  const { open, setOpen, labels } = useAiCopilot();

  if (open) return null;

  return (
    <Button
      type="button"
      size="lg"
      className="fixed bottom-6 right-6 z-40 h-12 gap-2 rounded-full px-5 shadow-lg"
      onClick={() => setOpen(true)}
    >
      <Sparkles className="size-4" />
      {labels.fab}
    </Button>
  );
}

export function AiCopilotPanel() {
  const {
    open,
    setOpen,
    labels,
    briefing,
    suggestionIds,
    quickActions,
    messages,
    isPending,
    ask,
    runQuickAction,
  } = useAiCopilot();

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/20 transition-opacity duration-200",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={() => setOpen(false)}
        aria-hidden={!open}
      />
      <aside
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l bg-background shadow-2xl transition-transform duration-300 ease-out",
          open ? "translate-x-0" : "translate-x-full",
        )}
        aria-hidden={!open}
        aria-label={labels.title}
      >
        <header className="flex items-start justify-between border-b px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="size-5 text-primary" />
              <h2 className="text-lg font-semibold">{labels.title}</h2>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{labels.subtitle}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setOpen(false)}
            aria-label={labels.close}
          >
            <X className="size-4" />
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
          {briefing && (
            <section className="rounded-xl border bg-muted/20 p-4">
              <p className="text-sm font-medium">{briefing.greeting}</p>
              <p className="mt-1 text-base font-semibold">{briefing.headline}</p>
              {briefing.recommendations.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {labels.recommendationsTitle}
                  </p>
                  <ul className="mt-2 space-y-2 text-sm">
                    {briefing.recommendations.map((line) => (
                      <li key={line} className="flex gap-2">
                        <span className="text-primary">•</span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {briefing.isEmpty && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {briefing.emptyActions.map((action) => (
                    <Button key={action.id} variant="outline" size="sm" asChild>
                      <Link href={action.href}>
                        {labels.quickActionLabels[action.id] ?? action.id}
                      </Link>
                    </Button>
                  ))}
                </div>
              )}
            </section>
          )}

          {suggestionIds.length > 0 && (
            <section>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {labels.suggestionsTitle}
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestionIds.map((id) => (
                  <Button
                    key={id}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-auto whitespace-normal text-left"
                    disabled={isPending}
                    onClick={() => ask(id)}
                  >
                    {labels.suggestionLabels[id] ?? id}
                  </Button>
                ))}
              </div>
            </section>
          )}

          {messages.length > 0 && (
            <section className="space-y-4">
              {messages.map((msg) => (
                <article
                  key={msg.id}
                  className={cn(
                    "rounded-xl border p-4 text-sm",
                    msg.role === "user"
                      ? "border-primary/20 bg-primary/5"
                      : "bg-background",
                  )}
                >
                  {msg.title && (
                    <h3 className="mb-2 font-semibold">{msg.title}</h3>
                  )}
                  {msg.lines.map((line) => (
                    <p key={line} className="leading-relaxed">
                      {line}
                    </p>
                  ))}
                  {msg.bullets && msg.bullets.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {msg.bullets.map((b) => (
                        <li key={b} className="flex gap-2">
                          <span className="text-muted-foreground">–</span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {msg.items && msg.items.length > 0 && (
                    <div className="mt-3 space-y-3">
                      {msg.items.map((item) => (
                        <div
                          key={`${item.label}-${item.value}`}
                          className="rounded-lg border bg-muted/10 p-3"
                        >
                          <p className="font-medium">{item.label}</p>
                          <p className="mt-1 text-muted-foreground">{item.value}</p>
                          {item.note && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              {item.note}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {msg.actions.map((action) => (
                        <Button
                          key={action.id}
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => runQuickAction(action)}
                        >
                          {labels.quickActionLabels[action.id] ?? action.id}
                        </Button>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </section>
          )}

          {isPending && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              {labels.thinking}
            </div>
          )}
        </div>

        <footer className="border-t px-5 py-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {labels.quickActionsTitle}
          </p>
          <div className="flex flex-wrap gap-2">
            {quickActions.slice(0, 6).map((action) => (
              <Button
                key={action.id}
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => runQuickAction(action)}
              >
                {labels.quickActionLabels[action.id] ?? action.id}
              </Button>
            ))}
          </div>
        </footer>
      </aside>
    </>
  );
}
