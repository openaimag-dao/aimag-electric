import { cn } from "@/lib/utils";
import Link from "next/link";
import type { ArticleBlock } from "@/config/articles";

/** Renders a block of long-form SEO/editorial content — shared by blog articles, category landing copy, and standalone SEO pages. */
export function ContentBlocks({ blocks }: { blocks: ArticleBlock[] }) {
  return (
    <>
      {blocks.map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </>
  );
}

function Block({ block }: { block: ArticleBlock }) {
  switch (block.kind) {
    case "links":
      return (
        <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed">
          {block.items.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="text-signal-700 underline underline-offset-4">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      );
    case "h2":
      return <h2 className="mt-8 font-display text-xl font-semibold text-primary">{block.text}</h2>;
    case "p":
      return <p className="mt-4 leading-relaxed text-foreground">{block.text}</p>;
    case "list":
      return (
        <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-foreground">
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      );
    case "table": {
      // Numeric tables fit a phone screen; only tables with prose need to scroll sideways.
      const compact = block.rows.every((row) => row.every((cell) => cell.length <= 12));
      const cellPadding = compact ? "px-2 py-2 sm:px-3" : "px-3 py-2";
      return (
        <div className="mt-4 overflow-x-auto rounded-lg border border-border">
          <table className={cn("w-full text-left text-sm", !compact && "min-w-[480px]")}>
            <thead className="bg-secondary/60">
              <tr>
                {block.headers.map((h, i) => (
                  <th key={i} className={cn("font-medium text-primary", cellPadding)}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {block.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td
                      key={j}
                      className={cn(
                        "text-muted-foreground",
                        cellPadding,
                        compact && "whitespace-nowrap"
                      )}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    case "note":
      return (
        <p className="mt-4 rounded-lg border border-border bg-secondary/40 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
          {block.text}
        </p>
      );
  }
}
