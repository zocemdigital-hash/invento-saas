-- Repair migration: ensure units/tax_rates tables exist for environments
-- where organization_settings was partially applied or tables are missing.

CREATE TABLE IF NOT EXISTS "units" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "abbreviation" VARCHAR(20) NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "units_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "tax_rates" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "rate" DECIMAL(5,2) NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tax_rates_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "units_organization_id_abbreviation_key" ON "units"("organization_id", "abbreviation");
CREATE INDEX IF NOT EXISTS "units_organization_id_idx" ON "units"("organization_id");

CREATE UNIQUE INDEX IF NOT EXISTS "tax_rates_organization_id_name_key" ON "tax_rates"("organization_id", "name");
CREATE INDEX IF NOT EXISTS "tax_rates_organization_id_idx" ON "tax_rates"("organization_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'units_organization_id_fkey'
  ) THEN
    ALTER TABLE "units"
      ADD CONSTRAINT "units_organization_id_fkey"
      FOREIGN KEY ("organization_id") REFERENCES "organizations"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'tax_rates_organization_id_fkey'
  ) THEN
    ALTER TABLE "tax_rates"
      ADD CONSTRAINT "tax_rates_organization_id_fkey"
      FOREIGN KEY ("organization_id") REFERENCES "organizations"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
