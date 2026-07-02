"use client";

import { createContext, useContext } from "react";
import type { Translator } from "@/lib/i18n/translator";

const I18nContext = createContext<Translator | null>(null);

export function I18nProvider({
  translator,
  children,
}: {
  translator: Translator;
  children: React.ReactNode;
}) {
  return (
    <I18nContext.Provider value={translator}>{children}</I18nContext.Provider>
  );
}

export function useTranslations(): Translator {
  const translator = useContext(I18nContext);

  if (!translator) {
    throw new Error("useTranslations must be used within an I18nProvider");
  }

  return translator;
}
