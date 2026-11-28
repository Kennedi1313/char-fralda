ALTER TABLE gift_catalog ADD COLUMN suggestion_url text;

UPDATE gift_catalog AS item
SET suggestion_url = settings.gift_suggestion_url
FROM family_settings AS settings
WHERE settings.id = true
  AND item.kind = 'gift'
  AND NULLIF(BTRIM(settings.gift_suggestion_url), '') IS NOT NULL;
