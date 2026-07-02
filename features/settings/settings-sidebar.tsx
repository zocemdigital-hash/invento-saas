"use client";

import { cn } from "@/lib/utils";

export type SettingsNavItem = {
  id: string;
  label: string;
  ownerOnly?: boolean;
};

interface SettingsSidebarProps {
  items: SettingsNavItem[];
  className?: string;
}

export function SettingsSidebar({ items, className }: SettingsSidebarProps) {
  return (
    <nav
      className={cn(
        "hidden w-56 shrink-0 lg:block",
        className,
      )}
      aria-label="Settings navigation"
    >
      <div className="sticky top-24 space-y-1">
        {items.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className="block rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {item.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
