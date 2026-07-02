import { APP_NAME, APP_TAGLINE } from "@/lib/branding";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function pdfBrandedStyles(): string {
  return `
.brand{font-size:11px;color:#71717a;margin-bottom:4px}
.brand strong{color:#18181b;font-size:13px}
`;
}

export function pdfBrandedHeader(title: string): string {
  return `
<div class="brand">
  <strong>${escapeHtml(APP_NAME)}</strong> — ${escapeHtml(APP_TAGLINE)}
</div>
<h1>${escapeHtml(title)}</h1>`;
}
