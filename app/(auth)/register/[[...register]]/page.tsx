import { SignUp } from "@clerk/nextjs";

import { clerkAppearance } from "@/lib/clerk/appearance";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);

  return {
    title: t("auth.register.title"),
  };
}

export default function RegisterPage() {
  return (
    <SignUp
      appearance={clerkAppearance}
      routing="path"
      path="/register"
      signInUrl="/login"
      forceRedirectUrl="/dashboard"
    />
  );
}
