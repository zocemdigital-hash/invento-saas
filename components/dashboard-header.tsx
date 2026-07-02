import Link from "next/link";
import { Package2 } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { UserNav } from "@/components/user-nav";
import { cn } from "@/lib/utils";

interface DashboardHeaderLabels {
  appName: string;
  appTagline: string;
  toggleTheme: string;
  profile: string;
  signOut: string;
  menuLabel: string;
  dashboard: string;
  products: string;
  suppliers: string;
  goodsReceipt: string;
}

interface DashboardHeaderProps {
  labels: DashboardHeaderLabels;
  className?: string;
}

export function DashboardHeader({ labels, className }: DashboardHeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl",
        className,
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 font-semibold tracking-tight"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Package2 className="size-4" />
            </span>
            <span className="hidden flex-col sm:flex">
              <span>{labels.appName}</span>
              <span className="text-xs font-normal text-muted-foreground">
                {labels.appTagline}
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            <Link
              href="/dashboard"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {labels.dashboard}
            </Link>
            <Link
              href="/dashboard/products"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {labels.products}
            </Link>
            <Link
              href="/dashboard/suppliers"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground lg:hidden"
            >
              {labels.suppliers}
            </Link>
            <Link
              href="/dashboard/inventory/goods-receipt"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground lg:hidden"
            >
              {labels.goodsReceipt}
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle label={labels.toggleTheme} />
          <UserNav
            labels={{
              profile: labels.profile,
              signOut: labels.signOut,
              menuLabel: labels.menuLabel,
            }}
          />
        </div>
      </div>
    </header>
  );
}
