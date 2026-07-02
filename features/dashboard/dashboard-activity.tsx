"use client";

import Link from "next/link";
import {
  Download,
  Package,
  PackagePlus,
  Settings2,
  Truck,
  UserPlus,
} from "lucide-react";

import type { ActivityTimelineItem } from "@/types/dashboard";

interface DashboardActivityTimelineProps {
  items: ActivityTimelineItem[];
  labels: Record<string, string>;
}

const typeIcons = {
  product_created: PackagePlus,
  receipt_completed: Truck,
  supplier_added: UserPlus,
  adjustment: Settings2,
  bulk_import: Download,
  goods_issued: Package,
};

export function DashboardActivityTimeline({
  items,
  labels,
}: DashboardActivityTimelineProps) {
  if (items.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        {labels.empty}
      </p>
    );
  }

  return (
    <div className="relative space-y-0">
      <div className="absolute left-4 top-2 bottom-2 w-px bg-border" />
      {items.map((item) => {
        const Icon = typeIcons[item.type];
        const content = (
          <div className="relative flex gap-4 pb-6 last:pb-0">
            <div className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border bg-background">
              <Icon className="size-4 text-primary" />
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-sm font-medium">{item.title}</p>
              <p className="text-xs text-muted-foreground">
                {labels[item.type] ?? item.description}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {new Date(item.createdAt).toLocaleString()}
              </p>
            </div>
          </div>
        );

        return item.href ? (
          <Link
            key={item.id}
            href={item.href}
            className="block rounded-lg transition-colors hover:bg-muted/40"
          >
            {content}
          </Link>
        ) : (
          <div key={item.id}>{content}</div>
        );
      })}
    </div>
  );
}
