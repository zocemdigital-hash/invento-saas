import sharp from "sharp";

import {
  BUCKET,
  getPublicStorageUrl,
  getSupabaseAdmin,
  isSupabaseStorageConfigured,
} from "@/lib/storage/supabase";

const MAX_LOGO_SIZE = 2 * 1024 * 1024;
const THUMB_SIZE = 64;

export interface UploadedSupplierLogo {
  logoUrl: string;
  logoThumbnailUrl: string;
}

export async function uploadSupplierLogo(
  organizationId: string,
  supplierId: string,
  file: Buffer,
  mimeType: string,
): Promise<UploadedSupplierLogo> {
  if (file.length > MAX_LOGO_SIZE) {
    throw new Error("File too large");
  }

  const supabase = getSupabaseAdmin();
  if (!supabase || !isSupabaseStorageConfigured()) {
    throw new Error("Supabase storage is not configured");
  }

  const ext = mimeType.includes("png")
    ? "png"
    : mimeType.includes("webp")
      ? "webp"
      : "jpg";

  const basePath = `${organizationId}/${supplierId}`;
  const logoPath = `${basePath}/logo.${ext}`;
  const thumbPath = `${basePath}/logo-thumb.${ext}`;

  const thumbnail = await sharp(file)
    .resize(THUMB_SIZE, THUMB_SIZE, { fit: "cover" })
    .jpeg({ quality: 85 })
    .toBuffer();

  const optimized = await sharp(file)
    .resize(256, 256, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 90 })
    .toBuffer();

  const contentType =
    ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";

  const [logoUpload, thumbUpload] = await Promise.all([
    supabase.storage.from(BUCKET).upload(logoPath, optimized, {
      contentType,
      upsert: true,
    }),
    supabase.storage.from(BUCKET).upload(thumbPath, thumbnail, {
      contentType: "image/jpeg",
      upsert: true,
    }),
  ]);

  if (logoUpload.error) throw logoUpload.error;
  if (thumbUpload.error) throw thumbUpload.error;

  return {
    logoUrl: getPublicStorageUrl(logoPath),
    logoThumbnailUrl: getPublicStorageUrl(thumbPath),
  };
}

export async function deleteSupplierLogoFiles(
  organizationId: string,
  supplierId: string,
): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  const prefix = `${organizationId}/${supplierId}`;
  const { data: files } = await supabase.storage.from(BUCKET).list(prefix);
  if (!files?.length) return;

  await supabase.storage
    .from(BUCKET)
    .remove(files.map((f) => `${prefix}/${f.name}`));
}
