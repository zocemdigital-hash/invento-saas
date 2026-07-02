-- Normalize legacy Croatian defaults for marketplace English-first builds.
UPDATE "organizations"
SET "default_locale" = 'en'
WHERE "default_locale" = 'hr';

UPDATE "organizations"
SET "default_currency" = 'USD'
WHERE "default_currency" = 'EUR'
  AND "default_locale" = 'en';

UPDATE "user_profiles"
SET "locale" = 'en'
WHERE "locale" IS NULL;
