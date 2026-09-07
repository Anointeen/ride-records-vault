/**
 * Canonical site identity, in one place.
 *
 * The production deployment is on Vercel. This used to be spelled out inline in
 * the root route, the landing route and the sitemap handler as the old Lovable
 * preview domain, which meant canonical URLs, og:url and the sitemap all pointed
 * search engines and social crawlers at a host that is not the real site. One
 * constant so the next domain change is a single edit.
 */
export const SITE_URL = "https://ride-records-vault.vercel.app";

export const SITE_NAME = "AutoCare";

/** Absolute URL for a site-relative path — what og:* and canonical both need. */
export const absoluteUrl = (path: string) =>
  `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
