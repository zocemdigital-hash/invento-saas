import type { MetadataRoute } from "next";

import { APP_NAME, APP_TAGLINE } from "@/lib/branding";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_NAME,
    description: APP_TAGLINE,
    start_url: "/",
    display: "standalone",
    background_color: "#fafafa",
    theme_color: "#171717",
  };
}
