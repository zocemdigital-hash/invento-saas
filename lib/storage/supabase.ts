import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const BUCKET = "supplier-logos";

function getSupabaseUrl(): string | undefined {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return process.env.NEXT_PUBLIC_SUPABASE_URL;
  }
  const dbUrl = process.env.DATABASE_URL ?? "";
  const match = dbUrl.match(/postgres\.([a-z0-9]+):/i);
  if (match?.[1]) {
    return `https://${match[1]}.supabase.co`;
  }
  return undefined;
}

export function isSupabaseStorageConfigured(): boolean {
  return Boolean(getSupabaseUrl() && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = getSupabaseUrl();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getPublicStorageUrl(path: string): string {
  const url = getSupabaseUrl();
  if (!url) return path;
  return `${url}/storage/v1/object/public/${BUCKET}/${path}`;
}

export { BUCKET };
