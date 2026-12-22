"use client";

import * as React from "react";

/**
 * Publishes the sticky header's live height as `--header-h` on <html>, so
 * other sticky bars (the catalog toolbar on phones) can sit right under it
 * whatever the header wraps to.
 */
export function HeaderHeightVar() {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const header = ref.current?.closest("header");
    if (!header) return;
    const root = document.documentElement;
    const apply = () => root.style.setProperty("--header-h", `${header.offsetHeight}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);
  return <span ref={ref} hidden />;
}
