import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { defaultLocale, isValidLocale } from "@/lib/i18n/config";
import {
  LEGACY_LOCALE_COOKIE,
  LOCALE_COOKIE,
} from "@/lib/i18n/locale-cookie";

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/welcome",
  "/profile(.*)",
  "/settings(.*)",
]);

const isAuthRoute = createRouteMatcher(["/login(.*)", "/register(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  const { userId } = await auth();

  if (isProtectedRoute(req)) {
    await auth.protect();
  }

  if (isAuthRoute(req) && userId) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-invento-locale", defaultLocale);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  const localeCookie = req.cookies.get(LOCALE_COOKIE)?.value;

  if (req.cookies.get(LEGACY_LOCALE_COOKIE)) {
    response.cookies.delete(LEGACY_LOCALE_COOKIE);
  }

  // Clear stale Croatian cookies — locale is resolved from user profile on the server.
  if (localeCookie === "hr" || localeCookie === "hr-HR") {
    response.cookies.set(LOCALE_COOKIE, defaultLocale, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  } else if (!localeCookie || !isValidLocale(localeCookie)) {
    response.cookies.set(LOCALE_COOKIE, defaultLocale, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }

  return response;
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
