import type {
  Dictionary,
  TranslationDictionary,
  TranslationValue,
} from "@/types/i18n";

function getNestedValue(
  dictionary: TranslationDictionary,
  key: string,
): string | undefined {
  const parts = key.split(".");
  let current: TranslationValue = dictionary;

  for (const part of parts) {
    if (typeof current !== "object" || current === null || !(part in current)) {
      return undefined;
    }
    current = current[part];
  }

  return typeof current === "string" ? current : undefined;
}

function isDictionary(value: unknown): value is Dictionary {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function createTranslator(dictionary: Dictionary) {
  if (!isDictionary(dictionary)) {
    throw new Error(
      "createTranslator expected a dictionary object. Check getDictionary() loading.",
    );
  }

  return function t(key: string, params?: Record<string, string | number>): string {
    const value = getNestedValue(dictionary, key);

    if (!value) {
      if (process.env.NODE_ENV === "development") {
        console.warn(`Missing translation key: ${key}`);
      }
      return key;
    }

    if (!params) {
      return value;
    }

    return Object.entries(params).reduce(
      (result, [paramKey, paramValue]) =>
        result.replace(new RegExp(`\\{${paramKey}\\}`, "g"), String(paramValue)),
      value,
    );
  };
}

export type Translator = ReturnType<typeof createTranslator>;

export interface ConfirmLabels {
  confirm: string;
  cancel: string;
  confirmCompleteTitle: string;
  confirmCompleteDescription: string;
  confirmDeleteTitle: string;
  confirmDeleteDescription: string;
  confirmCancelTitle: string;
  confirmCancelDescription: string;
  confirmSendTitle: string;
  confirmSendDescription: string;
  confirmReceiveTitle: string;
  confirmReceiveDescription: string;
}

export function getConfirmLabels(t: Translator): ConfirmLabels {
  return {
    confirm: t("common.confirm"),
    cancel: t("common.cancel"),
    confirmCompleteTitle: t("common.confirmCompleteTitle"),
    confirmCompleteDescription: t("common.confirmCompleteDescription"),
    confirmDeleteTitle: t("common.confirmDeleteTitle"),
    confirmDeleteDescription: t("common.confirmDeleteDescription"),
    confirmCancelTitle: t("common.confirmCancelTitle"),
    confirmCancelDescription: t("common.confirmCancelDescription"),
    confirmSendTitle: t("common.confirmSendTitle"),
    confirmSendDescription: t("common.confirmSendDescription"),
    confirmReceiveTitle: t("common.confirmReceiveTitle"),
    confirmReceiveDescription: t("common.confirmReceiveDescription"),
  };
}
