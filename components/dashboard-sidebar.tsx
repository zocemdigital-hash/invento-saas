"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  ClipboardList,
  ClipboardPenLine,
  LayoutDashboard,
  Package2,
  PackagePlus,
  ScrollText,
  Settings,
  SlidersHorizontal,
  TriangleAlert,
  Truck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
  badge?: number;
}

interface DashboardSidebarLabels {
  dashboard: string;
  products: string;
  suppliers: string;
  inventory: string;
  goodsReceipt: string;
  purchaseOrders: string;
  goodsIssue: string;
  stockTransfers: string;
  stockAdjustments: string;
  stockCount: string;
  inventoryLedger: string;
  lowStock: string;
  auditLog: string;
  settings: string;
  comingSoon: string;
}

interface DashboardSidebarProps {
  labels: DashboardSidebarLabels;
  lowStockAlertCount?: number;
  className?: string;
}

export function DashboardSidebar({
  labels,
  lowStockAlertCount = 0,
  className,
}: DashboardSidebarProps) {
  const pathname = usePathname();

  const mainNav: NavItem[] = [
    { href: "/dashboard", label: labels.dashboard, icon: LayoutDashboard },
    { href: "/dashboard/products", label: labels.products, icon: Package2 },
    { href: "/dashboard/suppliers", label: labels.suppliers, icon: Truck },
  ];

  const inventoryNav: NavItem[] = [
    {
      href: "/dashboard/inventory/goods-receipt",
      label: labels.goodsReceipt,
      icon: PackagePlus,
    },
    {
      href: "/dashboard/inventory/purchase-orders",
      label: labels.purchaseOrders,
      icon: ClipboardPenLine,
    },
    {
      href: "/dashboard/inventory/goods-issue",
      label: labels.goodsIssue,
      icon: ArrowUpFromLine,
    },
    {
      href: "/dashboard/inventory/stock-transfers",
      label: labels.stockTransfers,
      icon: ArrowLeftRight,
    },
    {
      href: "/dashboard/inventory/stock-adjustments",
      label: labels.stockAdjustments,
      icon: SlidersHorizontal,
    },
    {
      href: "/dashboard/inventory/stock-count",
      label: labels.stockCount,
      icon: ClipboardList,
    },
    {
      href: "/dashboard/inventory/low-stock",
      label: labels.lowStock,
      icon: TriangleAlert,
      badge: lowStockAlertCount,
    },
    {
      href: "/dashboard/inventory/audit-log",
      label: labels.auditLog,
      icon: ScrollText,
    },
    {
      href: "/settings",
      label: labels.settings,
      icon: Settings,
    },
  ];

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/settings") return pathname.startsWith("/settings");
    return pathname.startsWith(href);
  };

  const renderLink = (item: NavItem) => {
    const Icon = item.icon;
    const active = isActive(item.href);

    if (item.disabled) {
      return (
        <div
          key={item.href}
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground/50 cursor-not-allowed"
          title={labels.comingSoon}
        >
          <Icon className="size-4 shrink-0" />
          <span className="truncate">{item.label}</span>
        </div>
      );
    }

    return (
      <Link
        key={item.href}
        href={item.href}
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
          active
            ? "bg-primary/10 text-primary font-medium"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
        )}
      >
        <Icon className="size-4 shrink-0" />
        <span className="truncate flex-1">{item.label}</span>
        {item.badge != null && item.badge > 0 ? (
          <Badge variant="destructive" className="ml-auto size-5 justify-center rounded-full p-0 text-[10px]">
            {item.badge > 99 ? "99+" : item.badge}
          </Badge>
        ) : null}
      </Link>
    );
  };

  return (
    <aside
      className={cn(
        "hidden lg:flex w-64 shrink-0 flex-col border-r border-border/40 bg-background/50",
        className,
      )}
    >
      <nav className="flex flex-1 flex-col gap-6 p-4">
        <div className="space-y-1">
          {mainNav.map(renderLink)}
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <ArrowDownToLine className="size-3.5" />
            {labels.inventory}
          </div>
          <div className="space-y-0.5">{inventoryNav.map(renderLink)}</div>
        </div>
      </nav>
    </aside>
  );
}
