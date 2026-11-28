CREATE OR REPLACE VIEW gift_stock AS
SELECT
  c.id,
  c.kind,
  c.name,
  c.brands,
  c.quantity,
  c.active,
  c.position,
  COALESCE(r.reserved, 0)::integer AS reserved,
  c.suggestion_url
FROM gift_catalog AS c
LEFT JOIN (
  SELECT id, count(*) AS reserved FROM (
    SELECT diaper AS id FROM participations
    UNION ALL
    SELECT gift FROM participations
  ) AS reservations
  GROUP BY id
) AS r ON r.id = c.id;
