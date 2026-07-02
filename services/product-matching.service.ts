import type { Product } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import type {
  ExtractedInvoiceLine,
  MatchConfidence,
  MatchedInvoiceLine,
} from "@/types/goods-receipts";

type ProductMatchCandidate = Pick<
  Product,
  "id" | "name" | "sku" | "barcode" | "unit" | "purchasePrice"
>;

function normalize(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

function levenshtein(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      matrix[i][j] =
        b.charAt(i - 1) === a.charAt(j - 1)
          ? matrix[i - 1][j - 1]
          : Math.min(
              matrix[i - 1][j - 1] + 1,
              matrix[i][j - 1] + 1,
              matrix[i - 1][j] + 1,
            );
    }
  }
  return matrix[b.length][a.length];
}

function nameSimilarity(a: string, b: string): number {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  if (na.includes(nb) || nb.includes(na)) return 0.85;
  const maxLen = Math.max(na.length, nb.length);
  if (maxLen === 0) return 0;
  return 1 - levenshtein(na, nb) / maxLen;
}

function scoreToConfidence(score: number): MatchConfidence {
  if (score >= 0.9) return "high";
  if (score >= 0.65) return "medium";
  if (score > 0) return "low";
  return "none";
}

export function matchProduct(
  line: ExtractedInvoiceLine,
  products: ProductMatchCandidate[],
): {
  product: ProductMatchCandidate | null;
  score: number;
  confidence: MatchConfidence;
} {
  let best: ProductMatchCandidate | null = null;
  let bestScore = 0;

  const lineBarcode = normalize(line.barcode);
  const lineSku = normalize(line.sku);
  const lineName = line.name;

  for (const product of products) {
    let score = 0;

    if (lineBarcode && normalize(product.barcode) === lineBarcode) {
      score = 1;
    } else if (lineSku && normalize(product.sku) === lineSku) {
      score = 0.95;
    } else {
      score = nameSimilarity(lineName, product.name);
    }

    if (score > bestScore) {
      bestScore = score;
      best = product;
    }
  }

  const confidence = scoreToConfidence(bestScore);

  return {
    product: confidence === "none" ? null : best,
    score: bestScore,
    confidence,
  };
}

export async function matchInvoiceLines(
  organizationId: string,
  lines: ExtractedInvoiceLine[],
): Promise<MatchedInvoiceLine[]> {
  const products = await prisma.product.findMany({
    where: { organizationId },
    select: {
      id: true,
      name: true,
      sku: true,
      barcode: true,
      unit: true,
      purchasePrice: true,
    },
  });

  return lines.map((line) => {
    const { product, score, confidence } = matchProduct(line, products);

    let action: MatchedInvoiceLine["action"] = "create";
    if (confidence === "high" && product) {
      action = "auto";
    } else if (confidence === "medium" && product) {
      action = "confirm";
    } else if (confidence === "low" && product) {
      action = "map";
    }

    return {
      ...line,
      unit: line.unit ?? product?.unit ?? "pcs",
      vatRate: line.vatRate ?? 25,
      discount: line.discount ?? 0,
      matchConfidence: confidence,
      matchScore: score,
      matchedProductId: product?.id,
      matchedProductName: product?.name,
      mapToProductId: product?.id,
      action,
    };
  });
}

export async function matchSupplierByName(
  organizationId: string,
  supplierName?: string,
) {
  if (!supplierName?.trim()) return null;

  const normalized = supplierName.trim();

  const exact = await prisma.supplier.findFirst({
    where: {
      organizationId,
      deletedAt: null,
      companyName: { equals: normalized, mode: "insensitive" },
    },
    select: { id: true, companyName: true },
  });

  if (exact) return exact;

  return prisma.supplier.findFirst({
    where: {
      organizationId,
      deletedAt: null,
      companyName: { contains: normalized, mode: "insensitive" },
    },
    select: { id: true, companyName: true },
  });
}
