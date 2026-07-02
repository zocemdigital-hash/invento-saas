import Link from "next/link";
import { Package2 } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);

  return (
    <div className="relative flex min-h-screen flex-col">
      <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Package2 className="size-4" />
          </span>
          <span className="hidden flex-col sm:flex">
            <span>{t("common.appName")}</span>
            <span className="text-xs font-normal text-muted-foreground">
              {t("common.appTagline")}
            </span>
          </span>
        </Link>
        <ThemeToggle label={t("common.toggleTheme")} />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-24">
        {children}
      </main>
    </div>
  );
}
