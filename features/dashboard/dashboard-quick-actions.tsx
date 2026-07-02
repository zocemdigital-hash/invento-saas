"use client";

import Link from "next/link";
import {
  ClipboardList,
  Package,
  PackagePlus,
  Truck,
  Upload,
  UserPlus,
} from "lucide-react";

import { Button } from "@/components/ui/button";

interface QuickAction {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
}

interface DashboardQuickActionsProps {
  labels: Record<string, string>;
}

export function DashboardQuickActions({ labels }: DashboardQuickActionsProps) {
  const actions: QuickAction[] = [
    { href: "/dashboard/products/new", label: labels.newProduct, icon: PackagePlus },
    {
      href: "/dashboard/inventory/goods-receipt/new",
      label: labels.goodsReceipt,
      icon: Truck,
    },
    {
      href: "/dashboard/inventory/goods-issue/new",
      label: labels.goodsIssue,
      icon: Package,
    },
    {
      href: "/dashboard/products/import",
      label: labels.bulkImport,
      icon: Upload,
    },
    {
      href: "/dashboard/inventory/stock-count/new",
      label: labels.inventoryCount,
      icon: ClipboardList,
    },
    {
      href: "/dashboard/suppliers/new",
      label: labels.newSupplier,
      icon: UserPlus,
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {actions.map((action) => {
        const Icon = action.icon;
        if (action.disabled) {
          return (
            <Button
              key={action.label}
              variant="outline"
              className="h-auto flex-col gap-2 py-4 opacity-50"
              disabled
            >
              <Icon className="size-5" />
              <span className="text-xs">{action.label}</span>
            </Button>
          );
        }
        return (
          <Button
            key={action.label}
            variant="outline"
            className="h-auto flex-col gap-2 py-4 transition-all hover:border-primary hover:bg-primary/5 hover:shadow-sm"
            asChild
          >
            <Link href={action.href}>
              <Icon className="size-5 text-primary" />
              <span className="text-xs font-medium">{action.label}</span>
            </Link>
          </Button>
        );
      })}
    </div>
  );
}
