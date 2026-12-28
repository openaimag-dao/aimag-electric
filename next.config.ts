import type { NextConfig } from "next";
import legacyProductSlugs from "./src/config/legacy-product-slugs.json";

// Kept as a literal here (not imported from src/config/category-merges.ts)
// since next.config.ts runs outside the app's TS path-alias resolution —
// see that file for why these old category slugs redirect to the ones
// that absorbed them.
const MERGED_CATEGORY_SLUGS: Record<string, string> = {
  kabeli: "kabel-provod",
  provoda: "kabel-provod",
  izolyatory: "izolyatory-armatura",
  mufty: "kabelnaya-armatura",
};

// Old product slugs were bare numeric IDs (or, for a dozen, "kabeli-N-N")
// with no keyword value. legacy-product-slugs.json maps every one of them
// to the descriptive slug it was renamed to — generated once from the title
// (see gen-slug-map.mjs, run alongside the matching DB UPDATE) — so existing
// bookmarks, backlinks and indexed search results still resolve.
const LEGACY_PRODUCT_SLUGS: Record<string, string> = legacyProductSlugs;

const securityHeaders = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://mc.yandex.ru https://challenges.cloudflare.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: https:",
      "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://www.google.com https://stats.g.doubleclick.net https://mc.yandex.ru https://mc.yandex.kz https://mc.yandex.com https://challenges.cloudflare.com",
      // Cloudflare Turnstile draws its widget in a frame.
      "frame-src 'self' https://challenges.cloudflare.com",
      "object-src 'none'",
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  reactStrictMode: true,
  poweredByHeader: false,
  output: "standalone",
  // puppeteer-core/@sparticuz/chromium resolve native binaries at runtime —
  // let Node require() them directly instead of bundling through webpack.
  serverExternalPackages: ["puppeteer-core", "@sparticuz/chromium", "sharp"],
  experimental: {
    serverActions: {
      // Default is 1 MB, which rejected most real photos and datasheets.
      // Vercel's own ceiling is 4.5 MB; lib/uploads.ts stops at 4 MB.
      bodySizeLimit: "4.5mb",
      // A page opened on the bare domain posts to www after the redirect.
      allowedOrigins: ["www.aimag.kz", "aimag.kz"],
    },
  },
  // Vercel's free tier allows 5,000 image transformations a month, and every
  // unique (source, width, quality, format) combo — plus every re-transform
  // after the cache expires — counts. So: one output format instead of two,
  // a short list of widths (the srcset is built from imageSizes+deviceSizes),
  // a single quality, and a 31-day cache so the same photo isn't re-encoded
  // every minute (Next 15 defaults minimumCacheTTL to 60s).
  images: {
    formats: ["image/webp"],
    deviceSizes: [640, 828, 1200],
    imageSizes: [48, 96, 256, 384],
    qualities: [75],
    minimumCacheTTL: 2678400,
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  // Both PDF routes resolve @sparticuz/chromium's binary via a computed path
  // at runtime (not a plain require()), which the bundler's static file
  // tracer can't follow — make sure it ships with each function regardless.
  outputFileTracingIncludes: {
    "/kp/[token]/pdf": ["./node_modules/@sparticuz/chromium/bin/**"],
    "/admin/quotes/[id]/pdf": ["./node_modules/@sparticuz/chromium/bin/**"],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Old, now-consolidated category slugs still get direct hits from search
  // and old bookmarks — send them straight to the category that absorbed
  // them instead of a thin/duplicate listing. Extra query params beyond
  // `cat` are not preserved (destination replaces the query string), which
  // is an acceptable tradeoff for what's normally a bare category link.
  async redirects() {
    const categoryRedirects = Object.entries(MERGED_CATEGORY_SLUGS).map(([oldSlug, newSlug]) => ({
      source: "/catalog",
      has: [{ type: "query" as const, key: "cat", value: oldSlug }],
      destination: `/catalog?cat=${newSlug}`,
      permanent: true,
    }));
    const productRedirects = Object.entries(LEGACY_PRODUCT_SLUGS).map(([oldSlug, newSlug]) => ({
      source: `/catalog/${oldSlug}`,
      destination: `/catalog/${newSlug}`,
      permanent: true,
    }));
    return [...categoryRedirects, ...productRedirects];
  },
};

export default nextConfig;
