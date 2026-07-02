export const clerkAppearance = {
  elements: {
    rootBox: "mx-auto w-full",
    cardBox: "shadow-none",
    card: "shadow-none border border-border bg-card rounded-xl",
    headerTitle: "text-foreground font-semibold",
    headerSubtitle: "text-muted-foreground",
    socialButtonsBlockButton:
      "border border-input bg-background text-foreground hover:bg-accent",
    formButtonPrimary:
      "bg-primary text-primary-foreground hover:bg-primary/90 normal-case text-sm",
    formFieldInput:
      "border-input bg-background text-foreground rounded-md",
    formFieldLabel: "text-foreground",
    footerActionLink: "text-primary hover:text-primary/90",
    identityPreviewEditButton: "text-primary",
    formResendCodeLink: "text-primary",
    navbar: "hidden",
    footer: "hidden",
  },
  variables: {
    colorPrimary: "var(--primary)",
    colorText: "var(--foreground)",
    colorTextSecondary: "var(--muted-foreground)",
    colorBackground: "var(--background)",
    colorInputBackground: "var(--background)",
    colorInputText: "var(--foreground)",
    borderRadius: "0.625rem",
  },
} as const;
