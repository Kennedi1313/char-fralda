CREATE TABLE family_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  gift_suggestion_url text
);
INSERT INTO family_settings (id) VALUES (true);
