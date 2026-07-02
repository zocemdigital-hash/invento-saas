import { PageHeader } from "@/components/page-header";
import {
  DashboardActivitySkeleton,
  DashboardChartsSkeleton,
  DashboardKpiSkeleton,
  DashboardWidgetsSkeleton,
} from "@/features/dashboard/dashboard-skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";

export default async function DashboardLoading() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title={t("dashboard.title")}
        description={t("dashboard.description")}
      />
      <Skeleton className="h-10 w-full max-w-md" />
      <Skeleton className="h-20 w-full rounded-xl" />
      <DashboardKpiSkeleton />
      <Skeleton className="h-24 w-full rounded-xl" />
      <DashboardChartsSkeleton />
      <DashboardWidgetsSkeleton />
      <DashboardActivitySkeleton />
    </div>
  );
}
