-- CreateEnum
CREATE TYPE "GoodsIssueStatus" AS ENUM ('DRAFT', 'PENDING', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "GoodsIssueDepartment" AS ENUM ('KITCHEN', 'RESTAURANT', 'BAR', 'HOUSEKEEPING', 'SPA', 'MAINTENANCE');

-- AlterTable
ALTER TABLE "organizations" ADD COLUMN "allow_negative_stock" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "inventory_transactions" ADD COLUMN "goods_issue_id" TEXT;

-- CreateTable
CREATE TABLE "goods_issues" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "issue_number" VARCHAR(50) NOT NULL,
    "department" "GoodsIssueDepartment" NOT NULL,
    "employee_name" VARCHAR(255) NOT NULL,
    "issue_date" DATE NOT NULL,
    "notes" VARCHAR(2000),
    "status" "GoodsIssueStatus" NOT NULL DEFAULT 'DRAFT',
    "grand_total" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "created_by" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "goods_issues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goods_issue_items" (
    "id" TEXT NOT NULL,
    "goods_issue_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "quantity" DECIMAL(12,3) NOT NULL,
    "unit" VARCHAR(50) NOT NULL,
    "cost_price" DECIMAL(12,2) NOT NULL,
    "line_total" DECIMAL(14,2) NOT NULL,
    "stock_before" DECIMAL(12,3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "goods_issue_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "goods_issues_organization_id_issue_number_key" ON "goods_issues"("organization_id", "issue_number");

-- CreateIndex
CREATE INDEX "goods_issues_organization_id_idx" ON "goods_issues"("organization_id");

-- CreateIndex
CREATE INDEX "goods_issues_department_idx" ON "goods_issues"("department");

-- CreateIndex
CREATE INDEX "goods_issues_status_idx" ON "goods_issues"("status");

-- CreateIndex
CREATE INDEX "goods_issues_issue_date_idx" ON "goods_issues"("issue_date");

-- CreateIndex
CREATE INDEX "goods_issues_created_at_idx" ON "goods_issues"("created_at");

-- CreateIndex
CREATE INDEX "goods_issue_items_goods_issue_id_idx" ON "goods_issue_items"("goods_issue_id");

-- CreateIndex
CREATE INDEX "goods_issue_items_product_id_idx" ON "goods_issue_items"("product_id");

-- CreateIndex
CREATE INDEX "inventory_transactions_goods_issue_id_idx" ON "inventory_transactions"("goods_issue_id");

-- AddForeignKey
ALTER TABLE "goods_issues" ADD CONSTRAINT "goods_issues_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_issue_items" ADD CONSTRAINT "goods_issue_items_goods_issue_id_fkey" FOREIGN KEY ("goods_issue_id") REFERENCES "goods_issues"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_issue_items" ADD CONSTRAINT "goods_issue_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_transactions" ADD CONSTRAINT "inventory_transactions_goods_issue_id_fkey" FOREIGN KEY ("goods_issue_id") REFERENCES "goods_issues"("id") ON DELETE SET NULL ON UPDATE CASCADE;
