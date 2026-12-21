/**
 * DDL for ProductReviewFlag — this DB has no migration history (see
 * lib/db-self-heal.ts), so the admin page and the CLI scripts create the
 * table themselves on first use. Idempotent.
 */
export const REVIEW_FLAG_DDL = [
  `CREATE TABLE IF NOT EXISTS "ProductReviewFlag" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "rule" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProductReviewFlag_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ProductReviewFlag_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "ProductReviewFlag_productId_rule_key" ON "ProductReviewFlag"("productId", "rule")`,
  `CREATE INDEX IF NOT EXISTS "ProductReviewFlag_resolvedAt_idx" ON "ProductReviewFlag"("resolvedAt")`,
];
