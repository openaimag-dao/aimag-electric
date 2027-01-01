"use client";

import { useEffect } from "react";
import { useReportWebVitals } from "next/web-vitals";

const WANTED = new Set(["LCP", "INP", "CLS", "TTFB"]);
let values: Record<string, number> = {};
/** A page shown again reports a grown value under the same id: count a visit once. */
const sent = new Set<string>();
let ids: string[] = [];

// Outside the component: a new function on each render would subscribe again.
function collect(metric: { id: string; name: string; value: number }) {
  if (!WANTED.has(metric.name) || sent.has(metric.id)) return;
  values[metric.name] = metric.value;
  ids.push(metric.id);
}

function send() {
  if (document.visibilityState !== "hidden" || ids.length === 0) return;
  // The page that was loaded; links inside the site do not load a new one.
  const [entry] = performance.getEntriesByType("navigation");
  const path = entry?.name ? new URL(entry.name).pathname : location.pathname;
  const phone = matchMedia("(max-width: 767px)").matches;
  navigator.sendBeacon?.("/api/vitals", JSON.stringify({ path, phone, values }));
  ids.forEach((id) => sent.add(id));
  values = {};
  ids = [];
}

/** Sends the real speed of a visit to /admin/quality. No cookies, no visitor id. */
export function WebVitals() {
  useReportWebVitals(collect);
  useEffect(() => {
    if (navigator.webdriver) return;
    // On window: the library finishes its values on document, which comes first.
    window.addEventListener("visibilitychange", send);
    return () => window.removeEventListener("visibilitychange", send);
  }, []);
  return null;
}
