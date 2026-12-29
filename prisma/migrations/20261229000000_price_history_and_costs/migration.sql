-- History of prices and stock, purchase prices, margin rules and approvals.
-- Additive only: creates new tables, touches nothing that exists.
-- Rollback: DROP TABLE "PriceApproval", "MarginRule", "VatRate",
--   "SupplierPrice", "Supplier", "StockHistory", "PriceHistory";
-- Without them the site works as before: no history, no margin check.

-- CreateTable
CREATE TABLE IF NOT EXISTS "PriceHistory" (
    "id" BIGSERIAL NOT NULL,
    "productId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "oldAmount" INTEGER,
    "newAmount" INTEGER,
    "source" TEXT NOT NULL,
    "batchId" TEXT,
    "actorEmail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PriceHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "StockHistory" (
    "id" BIGSERIAL NOT NULL,
    "productId" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "oldQuantity" DOUBLE PRECISION,
    "newQuantity" DOUBLE PRECISION,
    "source" TEXT NOT NULL,
    "batchId" TEXT,
    "actorEmail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Supplier" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "bin" TEXT,
    "vatPayer" BOOLEAN NOT NULL DEFAULT true,
    "contact" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "note" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "SupplierPrice" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "amountTiyn" INTEGER NOT NULL,
    "vatIncluded" BOOLEAN NOT NULL DEFAULT true,
    "extraTiyn" INTEGER NOT NULL DEFAULT 0,
    "validFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actorEmail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupplierPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "VatRate" (
    "effectiveFrom" DATE NOT NULL,
    "percent" DOUBLE PRECISION NOT NULL,
    "weArePayer" BOOLEAN NOT NULL DEFAULT true,
    "actorEmail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VatRate_pkey" PRIMARY KEY ("effectiveFrom")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "MarginRule" (
    "id" TEXT NOT NULL,
    "minPercent" DOUBLE PRECISION NOT NULL,
    "actorEmail" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MarginRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "PriceApproval" (
    "id" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "productId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "amountTiyn" INTEGER NOT NULL,
    "floorTiyn" INTEGER NOT NULL,
    "belowCost" BOOLEAN NOT NULL,
    "marginPercent" DOUBLE PRECISION NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "requestedById" TEXT NOT NULL,
    "requestedEmail" TEXT,
    "decidedEmail" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PriceApproval_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PriceHistory_productId_createdAt_idx" ON "PriceHistory"("productId", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PriceHistory_createdAt_idx" ON "PriceHistory"("createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PriceHistory_batchId_idx" ON "PriceHistory"("batchId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "StockHistory_productId_createdAt_idx" ON "StockHistory"("productId", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "StockHistory_createdAt_idx" ON "StockHistory"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Supplier_name_key" ON "Supplier"("name");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "SupplierPrice_productId_supplierId_validFrom_idx" ON "SupplierPrice"("productId", "supplierId", "validFrom");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "SupplierPrice_supplierId_idx" ON "SupplierPrice"("supplierId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PriceApproval_status_createdAt_idx" ON "PriceApproval"("status", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PriceApproval_productId_idx" ON "PriceApproval"("productId");

-- AddForeignKey
ALTER TABLE "SupplierPrice" ADD CONSTRAINT "SupplierPrice_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierPrice" ADD CONSTRAINT "SupplierPrice_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Same as the other tables on Supabase: no access through its public REST API.
ALTER TABLE "PriceHistory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StockHistory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Supplier" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SupplierPrice" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VatRate" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MarginRule" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PriceApproval" ENABLE ROW LEVEL SECURITY;
