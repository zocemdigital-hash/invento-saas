import { SiteHeader } from "@/components/site-header";
import { WelcomeOnboarding } from "@/features/onboarding/welcome-onboarding";
import {
  OrganizationAccessError,
  requireOrganizationId,
  requireUserProfile,
} from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import { needsOnboarding } from "@/services/onboarding.service";
import { redirect } from "next/navigation";

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  return { title: t("onboarding.title") };
}

export default async function WelcomePage() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);

  try {
    const profile = await requireUserProfile();
    const organizationId = await requireOrganizationId();

    if (!(await needsOnboarding(organizationId))) {
      redirect("/dashboard");
    }

    const isOwner = profile.role === "OWNER";

    return (
      <div className="relative flex min-h-screen flex-col bg-muted/20">
        <SiteHeader dictionary={dictionary} />
        <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
          <WelcomeOnboarding
            isOwner={isOwner}
            labels={{
              title: t("onboarding.title"),
              subtitle: t("onboarding.subtitle"),
              demoTitle: t("onboarding.demo.title"),
              demoRecommended: t("onboarding.demo.recommended"),
              demoIncludes: t("onboarding.demo.includes"),
              demoFeatureProducts: t("onboarding.demo.features.products"),
              demoFeatureSuppliers: t("onboarding.demo.features.suppliers"),
              demoFeatureWarehouses: t("onboarding.demo.features.warehouses"),
              demoFeatureHistory: t("onboarding.demo.features.history"),
              demoFeatureTransfers: t("onboarding.demo.features.transfers"),
              demoFeatureOrders: t("onboarding.demo.features.orders"),
              demoButton: t("onboarding.demo.button"),
              emptyTitle: t("onboarding.empty.title"),
              emptyDescription: t("onboarding.empty.description"),
              emptyButton: t("onboarding.empty.button"),
              loading: t("onboarding.loading"),
              demoError: t("onboarding.errors.demoFailed"),
              emptyError: t("onboarding.errors.emptyFailed"),
              notOwnerTitle: t("onboarding.notOwner.title"),
              notOwnerDescription: t("onboarding.notOwner.description"),
            }}
          />
        </main>
      </div>
    );
  } catch (error) {
    if (error instanceof OrganizationAccessError) {
      redirect("/login");
    }
    throw error;
  }
}
