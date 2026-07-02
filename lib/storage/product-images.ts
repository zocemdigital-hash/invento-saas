import sharp from "sharp";

import {
  BUCKET,
  getPublicStorageUrl,
  getSupabaseAdmin,
  isSupabaseStorageConfigured,
} from "@/lib/storage/supabase";
import { buildProductImagePlaceholder } from "@/types/product-import";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const THUMB_SIZE = 64;

export interface ProductImageUrls {
  imageUrl: string;
  imageThumbnailUrl: string;
}

export async function resolveProductImageUrls(
  organizationId: string,
  productId: string,
  productName: string,
  sourceUrl?: string,
): Promise<ProductImageUrls> {
  if (sourceUrl?.trim()) {
    const downloaded = await tryDownloadAndUpload(
      organizationId,
      productId,
      sourceUrl.trim(),
    );
    if (downloaded) return downloaded;
    if (sourceUrl.startsWith("http")) {
      return {
        imageUrl: sourceUrl,
        imageThumbnailUrl: sourceUrl,
      };
    }
  }

  const placeholder = buildProductImagePlaceholder(productName);
  return { imageUrl: placeholder, imageThumbnailUrl: placeholder };
}

async function tryDownloadAndUpload(
  organizationId: string,
  productId: string,
  url: string,
): Promise<ProductImageUrls | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase || !isSupabaseStorageConfigured()) return null;

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(15000),
      headers: { "User-Agent": "Invento/1.0" },
    });
    if (!response.ok) return null;

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length === 0 || buffer.length > MAX_IMAGE_SIZE) return null;

    const basePath = `${organizationId}/products/${productId}`;
    const logoPath = `${basePath}/image.jpg`;
    const thumbPath = `${basePath}/thumb.jpg`;

    const thumbnail = await sharp(buffer)
      .resize(THUMB_SIZE, THUMB_SIZE, { fit: "cover" })
      .jpeg({ quality: 85 })
      .toBuffer();

    const optimized = await sharp(buffer)
      .resize(512, 512, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 90 })
      .toBuffer();

    const [logoUpload, thumbUpload] = await Promise.all([
      supabase.storage.from(BUCKET).upload(logoPath, optimized, {
        contentType: "image/jpeg",
        upsert: true,
      }),
      supabase.storage.from(BUCKET).upload(thumbPath, thumbnail, {
        contentType: "image/jpeg",
        upsert: true,
      }),
    ]);

    if (logoUpload.error || thumbUpload.error) return null;

    return {
      imageUrl: getPublicStorageUrl(logoPath),
      imageThumbnailUrl: getPublicStorageUrl(thumbPath),
    };
  } catch {
    return null;
  }
}
