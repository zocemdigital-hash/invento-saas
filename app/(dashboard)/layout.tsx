import { AuthAuditTracker } from "@/features/audit/auth-audit-tracker";
import { AiCopilotShell } from "@/features/ai-copilot/ai-copilot-shell";
import { DashboardHeader } from "@/components/dashboard-header";
import { DashboardSidebar } from "@/components/dashboard-sidebar";
import { getCurrentUserProfile } from "@/lib/auth/session";
import { buildAiCopilotLabels } from "@/lib/ai/copilot-labels";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import { getAiQuickActions } from "@/services/ai/copilot.service";
import { getLowStockAlertCount } from "@/services/low-stock-alerts.service";
import { ensureDemoDataIfNeeded } from "@/services/demo-data.service";
import { needsOnboarding } from "@/services/onboarding.service";
import { redirect } from "next/navigation";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const profile = await getCurrentUserProfile();
  if (profile) {
    await ensureDemoDataIfNeeded({
      organizationId: profile.organizationId,
      userId: profile.userId,
      userName: profile.userId,
    }).catch(() => undefined);
  }
  if (profile && (await needsOnboarding(profile.organizationId))) {
    redirect("/welcome");
  }
  const lowStockAlertCount = profile
    ? await getLowStockAlertCount(profile.organizationId).catch(() => 0)
    : 0;
  const aiLabels = buildAiCopilotLabels(t);
  const aiQuickActions = getAiQuickActions();

  return (
    <AiCopilotShell labels={aiLabels} quickActions={aiQuickActions}>
      <div className="relative flex min-h-screen flex-col">
        <DashboardHeader
        labels={{
          appName: t("common.appName"),
          appTagline: t("common.appTagline"),
          toggleTheme: t("common.toggleTheme"),
          profile: t("auth.nav.profile"),
          signOut: t("auth.nav.signOut"),
          menuLabel: t("auth.nav.menuLabel"),
          dashboard: t("dashboard.title"),
          products: t("products.title"),
          suppliers: t("suppliers.title"),
          goodsReceipt: t("goodsReceipt.title"),
        }}
        />
        <div className="flex flex-1">
          <DashboardSidebar
          lowStockAlertCount={lowStockAlertCount}
          labels={{
            dashboard: t("dashboard.title"),
            products: t("products.title"),
            suppliers: t("suppliers.title"),
            inventory: t("nav.inventory"),
            goodsReceipt: t("goodsReceipt.title"),
            purchaseOrders: t("purchaseOrder.title"),
            goodsIssue: t("nav.goodsIssue"),
            stockTransfers: t("nav.stockTransfers"),
            stockAdjustments: t("nav.stockAdjustments"),
            stockCount: t("nav.stockCount"),
            inventoryLedger: t("nav.inventoryLedger"),
            lowStock: t("lowStockAlerts.title"),
            auditLog: t("auditLog.title"),
            settings: t("auth.nav.settings"),
            comingSoon: t("nav.comingSoon"),
          }}
          />
          <main className="flex-1 overflow-x-hidden">
            <AuthAuditTracker />
            {children}
          </main>
        </div>
      </div>
    </AiCopilotShell>
  );
}
