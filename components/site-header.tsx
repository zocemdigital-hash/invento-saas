import Link from "next/link";
import { Package2 } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { createTranslator } from "@/lib/i18n/translator";
import type { Dictionary } from "@/types/i18n";
import { cn } from "@/lib/utils";

interface SiteHeaderProps {
  dictionary: Dictionary;
  className?: string;
}

export function SiteHeader({ dictionary, className }: SiteHeaderProps) {
  const t = createTranslator(dictionary);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl",
        className,
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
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

        <nav className="hidden items-center gap-8 md:flex">
          <Link
            href="#features"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            {t("landing.nav.features")}
          </Link>
          <Link
            href="#about"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            {t("landing.nav.about")}
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle label={t("common.toggleTheme")} />
          <Button variant="ghost" size="sm" asChild>
            <Link href="/login">{t("common.login")}</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/register">{t("common.signUp")}</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
