import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Building2,
  Package,
  Truck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createTranslator } from "@/lib/i18n/translator";
import type { Dictionary } from "@/types/i18n";

interface FeaturesSectionProps {
  dictionary: Dictionary;
}

const featureIcons: Record<string, LucideIcon> = {
  inventory: Package,
  movements: ArrowLeftRight,
  suppliers: Truck,
  reporting: BarChart3,
  multiLocation: Building2,
  alerts: AlertTriangle,
};

const featureKeys = [
  "inventory",
  "movements",
  "suppliers",
  "reporting",
  "multiLocation",
  "alerts",
] as const;

export function FeaturesSection({ dictionary }: FeaturesSectionProps) {
  const t = createTranslator(dictionary);

  return (
    <section id="features" className="border-t bg-muted/20 px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
            {t("landing.features.title")}
          </h2>
          <p className="mt-4 text-pretty text-muted-foreground">
            {t("landing.features.description")}
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featureKeys.map((key) => {
            const Icon = featureIcons[key];

            return (
              <Card
                key={key}
                className="border-border/60 bg-card/80 backdrop-blur-sm transition-shadow hover:shadow-md"
              >
                <CardHeader>
                  <span className="mb-2 flex size-10 items-center justify-center rounded-lg border bg-muted/50">
                    <Icon className="size-5 text-foreground" />
                  </span>
                  <CardTitle className="text-base">
                    {t(`landing.features.items.${key}.title`)}
                  </CardTitle>
                  <CardDescription>
                    {t(`landing.features.items.${key}.description`)}
                  </CardDescription>
                </CardHeader>
                <CardContent />
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
