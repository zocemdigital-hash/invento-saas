import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  // Keep dev (`.next`) separate from production (`.next-build`) so
  // `next build` / `next start` never share cache with `next dev`.
  // Uses NODE_ENV (set automatically by Next.js) so `npx next start` works
  // without a custom env flag.
  distDir: isProduction ? ".next-build" : ".next",
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co", pathname: "/storage/v1/object/public/**" },
      { protocol: "https", hostname: "ui-avatars.com", pathname: "/api/**" },
    ],
  },
};

export default nextConfig;
