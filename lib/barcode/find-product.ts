export interface BarcodeLookupProduct {
  id: string;
  barcode: string | null;
  sku?: string | null;
}

export function normalizeScannedBarcode(value: string): string {
  return value.trim();
}

export function findProductByBarcode<T extends BarcodeLookupProduct>(
  products: T[],
  rawBarcode: string,
): T | undefined {
  const code = normalizeScannedBarcode(rawBarcode).toLowerCase();
  if (!code) return undefined;

  const byBarcode = products.find(
    (p) => p.barcode?.toLowerCase() === code,
  );
  if (byBarcode) return byBarcode;

  return products.find((p) => p.sku?.toLowerCase() === code);
}
