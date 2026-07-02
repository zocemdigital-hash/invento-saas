export type BarcodeFormat = "EAN13" | "CODE128" | "QRCODE";

export function generateEAN13(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 12).padStart(12, "0");
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const n = Number(digits[i]);
    sum += i % 2 === 0 ? n : n * 3;
  }
  const check = (10 - (sum % 10)) % 10;
  return digits + String(check);
}

export function normalizeBarcodeValue(
  value: string,
  format: BarcodeFormat,
): string {
  const trimmed = value.trim();
  if (format === "EAN13") {
    if (/^\d{13}$/.test(trimmed)) return trimmed;
    return generateEAN13(trimmed || Date.now().toString());
  }
  return trimmed || `PRD-${Date.now()}`;
}

export async function renderBarcodeDataUrl(
  value: string,
  format: BarcodeFormat,
): Promise<string> {
  const normalized = normalizeBarcodeValue(value, format);

  if (format === "QRCODE") {
    const QRCode = (await import("qrcode")).default;
    return QRCode.toDataURL(normalized, { width: 256, margin: 1 });
  }

  const JsBarcode = (await import("jsbarcode")).default;
  const canvas = document.createElement("canvas");
  JsBarcode(canvas, normalized, {
    format: format === "EAN13" ? "EAN13" : "CODE128",
    displayValue: true,
    fontSize: 14,
    height: 80,
    margin: 10,
  });
  return canvas.toDataURL("image/png");
}

function playTone(frequency: number, durationSec: number, volume = 0.08): void {
  if (typeof window === "undefined") return;
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = frequency;
    gain.gain.value = volume;
    osc.start();
    osc.stop(ctx.currentTime + durationSec);
  } catch {
    // ignore audio failures
  }
}

export function playScanSuccessSound(): void {
  playTone(880, 0.12);
}

export function playScanErrorSound(): void {
  playTone(220, 0.2, 0.1);
}
