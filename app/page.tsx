import { SiteHeader } from "@/components/site-header";
import { CtaSection } from "@/features/landing/cta-section";
import { FeaturesSection } from "@/features/landing/features-section";
import { HeroSection } from "@/features/landing/hero-section";
import { SiteFooter } from "@/features/landing/site-footer";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";

export default async function HomePage() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);

  return (
    <div className="relative flex min-h-screen flex-col">
      <SiteHeader dictionary={dictionary} />
      <main className="flex-1">
        <HeroSection dictionary={dictionary} />
        <FeaturesSection dictionary={dictionary} />
        <CtaSection dictionary={dictionary} />
      </main>
      <SiteFooter dictionary={dictionary} />
    </div>
  );
}
