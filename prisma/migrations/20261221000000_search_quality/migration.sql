-- Documentation only (this DB has no _prisma_migrations history, see
-- 20260907140000_catalog_search_trgm). Every statement below is also run
-- automatically and idempotently by the app on first use:
--   SearchLog.page          → server/repositories/search-log-repository.ts
--   SearchSynonym           → server/repositories/search-synonym-repository.ts
--   ProductReviewFlag       → lib/review-flag-ddl.ts (admin /admin/search, scripts)
-- so a deploy needs no manual step; running this file by hand is also safe.

ALTER TABLE "SearchLog" ADD COLUMN IF NOT EXISTS "page" TEXT;

CREATE TABLE IF NOT EXISTS "SearchSynonym" (
  "id" TEXT NOT NULL,
  "phrases" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SearchSynonym_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ProductReviewFlag" (
  "id" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "rule" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "resolvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProductReviewFlag_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ProductReviewFlag_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "ProductReviewFlag_productId_rule_key" ON "ProductReviewFlag"("productId", "rule");
CREATE INDEX IF NOT EXISTS "ProductReviewFlag_resolvedAt_idx" ON "ProductReviewFlag"("resolvedAt");
