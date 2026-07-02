/** Current locale cookie (v2). Replaces legacy `invento_locale` so stale HR cookies are ignored. */
export const LOCALE_COOKIE = "invento_lang";

/** Legacy cookie from pre-English-default builds; cleared in middleware. */
export const LEGACY_LOCALE_COOKIE = "invento_locale";
