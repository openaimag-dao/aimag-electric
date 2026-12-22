"use client";

import * as React from "react";
import { ArrowUp } from "lucide-react";

/** Round "Наверх" button after scrolling a long list — bottom-left, clear of the WhatsApp button. */
export function BackToTop({ threshold = 1600 }: { threshold?: number }) {
  const [visible, setVisible] = React.useState(false);
  React.useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > threshold);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);
  if (!visible) return null;
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Наверх"
      className="fixed bottom-5 left-4 z-40 inline-flex size-11 items-center justify-center rounded-full border border-border bg-card text-primary shadow-lg transition-colors hover:border-signal hover:bg-signal/10 sm:bottom-6 sm:left-6"
    >
      <ArrowUp className="size-5" aria-hidden />
    </button>
  );
}
