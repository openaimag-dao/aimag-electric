-- Shared rate-limit counters (src/lib/security/shared-rate-limit.ts).
-- Additive only: creates one new table, touches nothing that exists.
-- Rollback: DROP TABLE "RateLimitBucket";  -- the app falls back to memory
CREATE TABLE IF NOT EXISTS "RateLimitBucket" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "resetAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "RateLimitBucket_pkey" PRIMARY KEY ("key")
);

CREATE INDEX IF NOT EXISTS "RateLimitBucket_resetAt_idx" ON "RateLimitBucket"("resetAt");

-- Same as the other tables on Supabase: no access through its public REST API.
ALTER TABLE "RateLimitBucket" ENABLE ROW LEVEL SECURITY;
