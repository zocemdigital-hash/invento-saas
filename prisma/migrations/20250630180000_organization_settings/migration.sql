-- Organization settings and catalog configuration models

ALTER TABLE "organizations" ADD COLUMN IF NOT EXISTS "vat_id" VARCHAR(50);
ALTER TABLE "organizations" ADD COLUMN IF NOT EXISTS "default_currency" VARCHAR(3) NOT NULL DEFAULT 'EUR';
ALTER TABLE "organizations" ADD COLUMN IF NOT EXISTS "default_locale" VARCHAR(5) NOT NULL DEFAULT 'hr';
ALTER TABLE "organizations" ADD COLUMN IF NOT EXISTS "date_format" VARCHAR(20) NOT NULL DEFAULT 'dd.MM.yyyy';
ALTER TABLE "organizations" ADD COLUMN IF NOT EXISTS "time_format" VARCHAR(20) NOT NULL DEFAULT 'HH:mm';
ALTER TABLE "organizations" ADD COLUMN IF NOT EXISTS "timezone" VARCHAR(50) NOT NULL DEFAULT 'Europe/Zagreb';
ALTER TABLE "organizations" ADD COLUMN IF NOT EXISTS "email_notifications_enabled" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "user_profiles" ADD COLUMN IF NOT EXISTS "locale" VARCHAR(5);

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
