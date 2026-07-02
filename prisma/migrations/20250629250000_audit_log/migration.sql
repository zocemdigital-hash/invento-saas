-- CreateEnum
CREATE TYPE "AuditModule" AS ENUM ('PRODUCT', 'SUPPLIER', 'GOODS_RECEIPT', 'GOODS_ISSUE', 'STOCK_TRANSFER', 'STOCK_ADJUSTMENT', 'STOCK_COUNT', 'PURCHASE_ORDER', 'AUTH');

-- CreateEnum
CREATE TYPE "AuditActionType" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'RECEIVE', 'ISSUE', 'TRANSFER', 'ADJUST', 'COUNT', 'SEND', 'CANCEL', 'COMPLETE', 'LOGIN', 'LOGOUT');

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "user_id" VARCHAR(255) NOT NULL,
    "user_name" VARCHAR(255),
    "module" "AuditModule" NOT NULL,
    "action" "AuditActionType" NOT NULL,
    "entity_type" VARCHAR(100),
    "entity_id" VARCHAR(255),
    "entity_label" VARCHAR(500),
    "old_value" JSONB,
    "new_value" JSONB,
    "metadata" JSONB,
    "ip_address" VARCHAR(45),
    "user_agent" VARCHAR(500),
    "location_id" TEXT,
    "product_id" TEXT,
    "supplier_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "audit_logs_organization_id_idx" ON "audit_logs"("organization_id");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_idx" ON "audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "audit_logs_module_idx" ON "audit_logs"("module");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_product_id_idx" ON "audit_logs"("product_id");

-- CreateIndex
CREATE INDEX "audit_logs_supplier_id_idx" ON "audit_logs"("supplier_id");

-- CreateIndex
CREATE INDEX "audit_logs_location_id_idx" ON "audit_logs"("location_id");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
