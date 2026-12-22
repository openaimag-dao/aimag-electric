import { siteConfig } from "@/config/site";

/**
 * The site-wide share image (app/opengraph-image.tsx). A page that sets its own
 * `openGraph` object replaces the inherited one — image included — so it has to
 * list this explicitly or its links are shared with no picture.
 */
export const defaultOgImages = [
  { url: `${siteConfig.url}/opengraph-image`, width: 1200, height: 630, alt: siteConfig.name },
];
