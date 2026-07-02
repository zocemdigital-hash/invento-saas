"use client";

import type { SerializedAuditLog } from "@/types/audit";

interface EntityActivityTimelineLabels {
  title: string;
  empty: string;
  user: string;
  module: string;
  action: string;
}

interface EntityActivityTimelineProps {
  logs: SerializedAuditLog[];
  labels: EntityActivityTimelineLabels;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function EntityActivityTimeline({
  logs,
  labels,
}: EntityActivityTimelineProps) {
  if (logs.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        {labels.empty}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {logs.map((log) => (
        <div
          key={log.id}
          className="relative border-l-2 border-primary/30 pl-4 pb-1"
        >
          <div className="absolute -left-[5px] top-1.5 size-2 rounded-full bg-primary" />
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-sm font-medium">
                {log.action} · {log.module}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {labels.user}: {log.userName ?? log.userId}
              </p>
            </div>
            <time className="text-xs text-muted-foreground whitespace-nowrap">
              {formatDate(log.createdAt)}
            </time>
          </div>
        </div>
      ))}
    </div>
  );
}
