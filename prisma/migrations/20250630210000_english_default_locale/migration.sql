-- Set English as the default locale and USD as default currency for new organizations.
ALTER TABLE "organizations" ALTER COLUMN "default_locale" SET DEFAULT 'en';
ALTER TABLE "organizations" ALTER COLUMN "default_currency" SET DEFAULT 'USD';

-- Existing organizations keep their preferences unless unset; normalize legacy Croatian defaults.
UPDATE "organizations"
SET "default_locale" = 'en'
WHERE "default_locale" = 'hr';

UPDATE "organizations"
SET "default_currency" = 'USD'
WHERE "default_currency" = 'EUR'
  AND "default_locale" = 'en';
