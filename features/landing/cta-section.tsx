import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { createTranslator } from "@/lib/i18n/translator";
import type { Dictionary } from "@/types/i18n";

interface CtaSectionProps {
  dictionary: Dictionary;
}

export function CtaSection({ dictionary }: CtaSectionProps) {
  const t = createTranslator(dictionary);

  return (
    <section id="about" className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl rounded-2xl border bg-gradient-to-b from-muted/50 to-muted/20 px-6 py-16 text-center sm:px-12">
        <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          {t("landing.cta.title")}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
          {t("landing.cta.description")}
        </p>
        <Button size="lg" className="mt-8" asChild>
          <Link href="/register">
            {t("landing.cta.button")}
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
