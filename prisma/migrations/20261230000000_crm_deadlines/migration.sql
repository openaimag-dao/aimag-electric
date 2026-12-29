-- Names and time limits of deal stages, their history, and reply deadlines.
-- Additive only: creates new tables, touches nothing that exists.
-- Rollback: DROP TABLE "CrmSetting", "QuoteReply", "DealStageChange", "DealStageSetting";
-- Without them the site works as before: fixed stages, a day to reply.

-- CreateTable
CREATE TABLE IF NOT EXISTS "DealStageSetting" (
    "stage" "DealStage" NOT NULL,
    "label" TEXT NOT NULL,
    "probability" INTEGER,
    "maxDays" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DealStageSetting_pkey" PRIMARY KEY ("stage")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "DealStageChange" (
    "id" BIGSERIAL NOT NULL,
    "dealId" TEXT NOT NULL,
    "from" "DealStage",
    "to" "DealStage" NOT NULL,
    "reason" TEXT,
    "actorEmail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DealStageChange_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "QuoteReply" (
    "quoteId" TEXT NOT NULL,
    "actorEmail" TEXT,
    "repliedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuoteReply_pkey" PRIMARY KEY ("quoteId")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "CrmSetting" (
    "id" TEXT NOT NULL,
    "replyHours" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CrmSetting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "DealStageChange_dealId_id_idx" ON "DealStageChange"("dealId", "id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "QuoteReply_repliedAt_idx" ON "QuoteReply"("repliedAt");

-- AddForeignKey
ALTER TABLE "DealStageChange" ADD CONSTRAINT "DealStageChange_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuoteReply" ADD CONSTRAINT "QuoteReply_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Same as the other tables on Supabase: no access through its public REST API.
ALTER TABLE "DealStageSetting" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DealStageChange" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "QuoteReply" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CrmSetting" ENABLE ROW LEVEL SECURITY;
