-- Speed of real visits (Core Web Vitals), as counters per day.
-- Additive only: creates one new table, touches nothing that exists.
-- Rollback: DROP TABLE "WebVitalCount"; without it the site works as before.

-- CreateTable
CREATE TABLE IF NOT EXISTS "WebVitalCount" (
    "day" DATE NOT NULL,
    "page" TEXT NOT NULL,
    "device" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "bucket" INTEGER NOT NULL,
    "count" INTEGER NOT NULL,

    CONSTRAINT "WebVitalCount_pkey" PRIMARY KEY ("day", "page", "device", "metric", "bucket")
);

-- Same as the other tables on Supabase: no access through its public REST API.
ALTER TABLE "WebVitalCount" ENABLE ROW LEVEL SECURITY;
