"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";

/** "Арт. 1234" that copies the article to the clipboard — buyers paste it into their own specs. */
export function CopySku({ sku }: { sku: string }) {
  const [copied, setCopied] = React.useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(sku);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked — the article stays visible to select by hand */
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      title="Скопировать артикул"
      aria-label={`Скопировать артикул ${sku}`}
      className="inline-flex min-h-9 items-center gap-1.5 rounded px-1.5 font-mono text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-primary"
    >
      Арт. {sku}
      {copied ? (
        <Check className="size-3.5 text-emerald-600" aria-hidden />
      ) : (
        <Copy className="size-3.5" aria-hidden />
      )}
      <span className="sr-only" aria-live="polite">
        {copied ? "Скопировано" : ""}
      </span>
    </button>
  );
}
