import type { ArticleBlock } from "@/config/articles";

/** Building blocks shared by the English pages. */

export const READ = "How to read the designation";
export const ORDER = "What to include in your request";

export const h2 = (text: string): ArticleBlock => ({ kind: "h2", text });
export const p = (text: string): ArticleBlock => ({ kind: "p", text });
export const note = (text: string): ArticleBlock => ({ kind: "note", text });
export const list = (...items: string[]): ArticleBlock => ({ kind: "list", items });
export const table = (headers: string[], ...rows: string[][]): ArticleBlock => ({
  kind: "table",
  headers,
  rows,
});

/** Quote form texts; `message` prefills the form with the fields a manager needs. */
export const cta = (subject: string, ...fields: string[]) => ({
  title: "Need a price and lead time?",
  text: "Send a list of items or a specification and a manager will prepare a quote.",
  message: [
    `I need: ${subject}.`,
    ...[...fields, "Quantity", "Delivery city"].map((f) => `${f}: `),
  ].join("\n"),
});
