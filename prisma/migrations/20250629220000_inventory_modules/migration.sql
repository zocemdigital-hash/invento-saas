-- CreateEnum
CREATE TYPE "StockCountStatus" AS ENUM ('DRAFT', 'IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "StockTransferStatus" AS ENUM ('DRAFT', 'SENT', 'RECEIVED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "StockAdjustmentReason" AS ENUM ('INVENTORY_DIFFERENCE', 'DAMAGE', 'EXPIRED', 'THEFT', 'MANUAL_CORRECTION', 'OTHER');

-- CreateEnum
CREATE TYPE "StockAdjustmentStatus" AS ENUM ('DRAFT', 'COMPLETED', 'CANCELLED');

-- AlterTable inventory_transactions
ALTER TABLE "inventory_transactions" ADD COLUMN "location_id" TEXT;
ALTER TABLE "inventory_transactions" ADD COLUMN "stock_count_id" TEXT;
ALTER TABLE "inventory_transactions" ADD COLUMN "stock_transfer_id" TEXT;
ALTER TABLE "inventory_transactions" ADD COLUMN "stock_adjustment_id" TEXT;
ALTER TABLE "inventory_transactions" ADD COLUMN "quantity_in" DECIMAL(12,3);
ALTER TABLE "inventory_transactions" ADD COLUMN "quantity_out" DECIMAL(12,3);
ALTER TABLE "inventory_transactions" ADD COLUMN "balance_after" DECIMAL(12,3);
ALTER TABLE "inventory_transactions" ADD COLUMN "reference_number" VARCHAR(50);

-- CreateTable stock_counts
CREATE TABLE "stock_counts" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "location_id" TEXT NOT NULL,
    "count_number" VARCHAR(50) NOT NULL,
    "status" "StockCountStatus" NOT NULL DEFAULT 'DRAFT',
    "employee_name" VARCHAR(255) NOT NULL,
    "notes" VARCHAR(2000),
    "employee_signature" VARCHAR(500),
    "total_variance_value" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "completed_at" TIMESTAMP(3),
    "created_by" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_counts_pkey" PRIMARY KEY ("id")
);

-- CreateTable stock_count_items
CREATE TABLE "stock_count_items" (
    "id" TEXT NOT NULL,
    "stock_count_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "expected_quantity" DECIMAL(12,3) NOT NULL,
    "counted_quantity" DECIMAL(12,3),
    "difference" DECIMAL(12,3),
    "unit" VARCHAR(50) NOT NULL,
    "cost_price" DECIMAL(12,2) NOT NULL,
    "variance_value" DECIMAL(14,2),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_count_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable stock_transfers
CREATE TABLE "stock_transfers" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "transfer_number" VARCHAR(50) NOT NULL,
    "source_location_id" TEXT NOT NULL,
    "destination_location_id" TEXT NOT NULL,
    "status" "StockTransferStatus" NOT NULL DEFAULT 'DRAFT',
    "notes" VARCHAR(2000),
    "sent_at" TIMESTAMP(3),
    "received_at" TIMESTAMP(3),
    "created_by" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable stock_transfer_items
CREATE TABLE "stock_transfer_items" (
    "id" TEXT NOT NULL,
    "stock_transfer_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "quantity" DECIMAL(12,3) NOT NULL,
    "unit" VARCHAR(50) NOT NULL,
    "cost_price" DECIMAL(12,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_transfer_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable stock_adjustments
CREATE TABLE "stock_adjustments" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "location_id" TEXT NOT NULL,
    "adjustment_number" VARCHAR(50) NOT NULL,
    "reason" "StockAdjustmentReason" NOT NULL,
    "status" "StockAdjustmentStatus" NOT NULL DEFAULT 'DRAFT',
    "employee_name" VARCHAR(255) NOT NULL,
    "notes" VARCHAR(2000),
    "grand_total" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "created_by" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_adjustments_pkey" PRIMARY KEY ("id")
);

-- CreateTable stock_adjustment_items
CREATE TABLE "stock_adjustment_items" (
    "id" TEXT NOT NULL,
    "stock_adjustment_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "quantity_change" DECIMAL(12,3) NOT NULL,
    "quantity_before" DECIMAL(12,3) NOT NULL,
    "unit" VARCHAR(50) NOT NULL,
    "cost_price" DECIMAL(12,2) NOT NULL,
    "line_total" DECIMAL(14,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_adjustment_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "stock_counts_organization_id_count_number_key" ON "stock_counts"("organization_id", "count_number");
CREATE INDEX "stock_counts_organization_id_idx" ON "stock_counts"("organization_id");
CREATE INDEX "stock_counts_location_id_idx" ON "stock_counts"("location_id");
CREATE INDEX "stock_counts_status_idx" ON "stock_counts"("status");
CREATE INDEX "stock_counts_created_at_idx" ON "stock_counts"("created_at");

CREATE INDEX "stock_count_items_stock_count_id_idx" ON "stock_count_items"("stock_count_id");
CREATE INDEX "stock_count_items_product_id_idx" ON "stock_count_items"("product_id");

CREATE UNIQUE INDEX "stock_transfers_organization_id_transfer_number_key" ON "stock_transfers"("organization_id", "transfer_number");
CREATE INDEX "stock_transfers_organization_id_idx" ON "stock_transfers"("organization_id");
CREATE INDEX "stock_transfers_source_location_id_idx" ON "stock_transfers"("source_location_id");
CREATE INDEX "stock_transfers_destination_location_id_idx" ON "stock_transfers"("destination_location_id");
CREATE INDEX "stock_transfers_status_idx" ON "stock_transfers"("status");
CREATE INDEX "stock_transfers_created_at_idx" ON "stock_transfers"("created_at");

CREATE INDEX "stock_transfer_items_stock_transfer_id_idx" ON "stock_transfer_items"("stock_transfer_id");
CREATE INDEX "stock_transfer_items_product_id_idx" ON "stock_transfer_items"("product_id");

CREATE UNIQUE INDEX "stock_adjustments_organization_id_adjustment_number_key" ON "stock_adjustments"("organization_id", "adjustment_number");
CREATE INDEX "stock_adjustments_organization_id_idx" ON "stock_adjustments"("organization_id");
CREATE INDEX "stock_adjustments_location_id_idx" ON "stock_adjustments"("location_id");
CREATE INDEX "stock_adjustments_reason_idx" ON "stock_adjustments"("reason");
CREATE INDEX "stock_adjustments_status_idx" ON "stock_adjustments"("status");
CREATE INDEX "stock_adjustments_created_at_idx" ON "stock_adjustments"("created_at");

CREATE INDEX "stock_adjustment_items_stock_adjustment_id_idx" ON "stock_adjustment_items"("stock_adjustment_id");
CREATE INDEX "stock_adjustment_items_product_id_idx" ON "stock_adjustment_items"("product_id");

CREATE INDEX "inventory_transactions_location_id_idx" ON "inventory_transactions"("location_id");
CREATE INDEX "inventory_transactions_stock_count_id_idx" ON "inventory_transactions"("stock_count_id");
CREATE INDEX "inventory_transactions_stock_transfer_id_idx" ON "inventory_transactions"("stock_transfer_id");
CREATE INDEX "inventory_transactions_stock_adjustment_id_idx" ON "inventory_transactions"("stock_adjustment_id");

-- AddForeignKey
ALTER TABLE "inventory_transactions" ADD CONSTRAINT "inventory_transactions_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "storage_locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "inventory_transactions" ADD CONSTRAINT "inventory_transactions_stock_count_id_fkey" FOREIGN KEY ("stock_count_id") REFERENCES "stock_counts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "inventory_transactions" ADD CONSTRAINT "inventory_transactions_stock_transfer_id_fkey" FOREIGN KEY ("stock_transfer_id") REFERENCES "stock_transfers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "inventory_transactions" ADD CONSTRAINT "inventory_transactions_stock_adjustment_id_fkey" FOREIGN KEY ("stock_adjustment_id") REFERENCES "stock_adjustments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "stock_counts" ADD CONSTRAINT "stock_counts_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "stock_counts" ADD CONSTRAINT "stock_counts_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "storage_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "stock_count_items" ADD CONSTRAINT "stock_count_items_stock_count_id_fkey" FOREIGN KEY ("stock_count_id") REFERENCES "stock_counts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "stock_count_items" ADD CONSTRAINT "stock_count_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_source_location_id_fkey" FOREIGN KEY ("source_location_id") REFERENCES "storage_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_destination_location_id_fkey" FOREIGN KEY ("destination_location_id") REFERENCES "storage_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "stock_transfer_items" ADD CONSTRAINT "stock_transfer_items_stock_transfer_id_fkey" FOREIGN KEY ("stock_transfer_id") REFERENCES "stock_transfers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "stock_transfer_items" ADD CONSTRAINT "stock_transfer_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "storage_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "stock_adjustment_items" ADD CONSTRAINT "stock_adjustment_items_stock_adjustment_id_fkey" FOREIGN KEY ("stock_adjustment_id") REFERENCES "stock_adjustments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "stock_adjustment_items" ADD CONSTRAINT "stock_adjustment_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
