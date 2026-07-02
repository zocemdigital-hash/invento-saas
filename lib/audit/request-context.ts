import { headers } from "next/headers";

export async function getAuditRequestContext(): Promise<{
  ipAddress: string | null;
  userAgent: string | null;
}> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  const ipAddress = forwarded?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null;
  const userAgent = h.get("user-agent");
  return { ipAddress, userAgent };
}

export function parseUserAgent(userAgent: string | null): {
  device: string;
  browser: string;
} {
  if (!userAgent) return { device: "Unknown", browser: "Unknown" };
  const isMobile = /mobile|android|iphone|ipad/i.test(userAgent);
  let browser = "Unknown";
  if (/chrome/i.test(userAgent) && !/edg/i.test(userAgent)) browser = "Chrome";
  else if (/safari/i.test(userAgent) && !/chrome/i.test(userAgent)) browser = "Safari";
  else if (/firefox/i.test(userAgent)) browser = "Firefox";
  else if (/edg/i.test(userAgent)) browser = "Edge";
  return { device: isMobile ? "Mobile" : "Desktop", browser };
}
