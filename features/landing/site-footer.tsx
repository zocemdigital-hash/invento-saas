import { createTranslator } from "@/lib/i18n/translator";
import type { Dictionary } from "@/types/i18n";

interface SiteFooterProps {
  dictionary: Dictionary;
}

export function SiteFooter({ dictionary }: SiteFooterProps) {
  const t = createTranslator(dictionary);
  const year = new Date().getFullYear();

  return (
    <footer className="border-t px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
        <p className="text-sm text-muted-foreground">
          {t("landing.footer.copyright", { year })}
        </p>
      </div>
    </footer>
  );
}
