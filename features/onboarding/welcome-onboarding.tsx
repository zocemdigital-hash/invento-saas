"use client";

import { useState, useTransition } from "react";
import { Check, Database, Sparkles } from "lucide-react";
import { toast } from "sonner";

import {
  startWithDemoDataAction,
  startWithEmptyDatabaseAction,
} from "@/actions/onboarding";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface WelcomeOnboardingProps {
  isOwner: boolean;
  labels: {
    title: string;
    subtitle: string;
    demoTitle: string;
    demoRecommended: string;
    demoIncludes: string;
    demoFeatureProducts: string;
    demoFeatureSuppliers: string;
    demoFeatureWarehouses: string;
    demoFeatureHistory: string;
    demoFeatureTransfers: string;
    demoFeatureOrders: string;
    demoButton: string;
    emptyTitle: string;
    emptyDescription: string;
    emptyButton: string;
    loading: string;
    demoError: string;
    emptyError: string;
    notOwnerTitle: string;
    notOwnerDescription: string;
  };
}

export function WelcomeOnboarding({ isOwner, labels }: WelcomeOnboardingProps) {
  const [isPending, startTransition] = useTransition();
  const [selected, setSelected] = useState<"demo" | "empty" | null>(null);

  const chooseDemo = () => {
    if (!isOwner || isPending) return;
    setSelected("demo");
    startTransition(async () => {
      const result = await startWithDemoDataAction();
      if (result && !result.success) {
        toast.error(result.error ?? labels.demoError);
        setSelected(null);
      }
    });
  };

  const chooseEmpty = () => {
    if (!isOwner || isPending) return;
    setSelected("empty");
    startTransition(async () => {
      const result = await startWithEmptyDatabaseAction();
      if (result && !result.success) {
        toast.error(result.error ?? labels.emptyError);
        setSelected(null);
      }
    });
  };

  if (!isOwner) {
    return (
      <div className="mx-auto max-w-lg text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          {labels.notOwnerTitle}
        </h1>
        <p className="mt-3 text-muted-foreground">{labels.notOwnerDescription}</p>
      </div>
    );
  }

  const demoFeatures = [
    labels.demoFeatureProducts,
    labels.demoFeatureSuppliers,
    labels.demoFeatureWarehouses,
    labels.demoFeatureHistory,
    labels.demoFeatureTransfers,
    labels.demoFeatureOrders,
  ];

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight">{labels.title}</h1>
        <p className="mt-2 text-lg text-muted-foreground">{labels.subtitle}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card
          className={cn(
            "relative cursor-pointer border-2 transition-all hover:border-emerald-500/50 hover:shadow-md",
            selected === "demo" && "border-emerald-500 ring-2 ring-emerald-500/20",
          )}
          onClick={chooseDemo}
        >
          <CardHeader className="pb-3">
            <div className="flex items-start gap-3">
              <span
                className="mt-1 size-3 shrink-0 rounded-full bg-emerald-500"
                aria-hidden
              />
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Sparkles className="size-4 text-emerald-600" />
                  {labels.demoTitle}
                </CardTitle>
                <CardDescription className="text-emerald-700 dark:text-emerald-400">
                  {labels.demoRecommended}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm font-medium text-muted-foreground">
              {labels.demoIncludes}
            </p>
            <ul className="space-y-2">
              {demoFeatures.map((feature) => (
                <li key={feature} className="flex items-center gap-2 text-sm">
                  <Check className="size-4 shrink-0 text-emerald-600" />
                  {feature}
                </li>
              ))}
            </ul>
            <Button
              type="button"
              className="w-full"
              disabled={isPending}
              onClick={(event) => {
                event.stopPropagation();
                chooseDemo();
              }}
            >
              {isPending && selected === "demo" ? labels.loading : labels.demoButton}
            </Button>
          </CardContent>
        </Card>

        <Card
          className={cn(
            "relative cursor-pointer border-2 transition-all hover:border-border hover:shadow-md",
            selected === "empty" && "border-primary ring-2 ring-primary/20",
          )}
          onClick={chooseEmpty}
        >
          <CardHeader className="pb-3">
            <div className="flex items-start gap-3">
              <span
                className="mt-1 size-3 shrink-0 rounded-full border-2 border-muted-foreground/40 bg-background"
                aria-hidden
              />
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Database className="size-4 text-muted-foreground" />
                  {labels.emptyTitle}
                </CardTitle>
                <CardDescription>{labels.emptyDescription}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex h-full flex-col justify-end pt-8">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={isPending}
              onClick={(event) => {
                event.stopPropagation();
                chooseEmpty();
              }}
            >
              {isPending && selected === "empty"
                ? labels.loading
                : labels.emptyButton}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
