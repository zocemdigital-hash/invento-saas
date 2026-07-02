-- English-first marketplace: reset implicit Croatian locale preferences.
-- Users can re-select Croatian explicitly in Settings (profile.locale = 'hr').
UPDATE "user_profiles"
SET "locale" = 'en'
WHERE "locale" IS NULL OR "locale" = 'hr';

UPDATE "organizations"
SET "default_locale" = 'en'
WHERE "default_locale" = 'hr';
