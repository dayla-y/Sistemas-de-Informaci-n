-- Categorías base (ajústalas según tu operación)
INSERT INTO age_categories (code, name, min_months, max_months, requires_crib, diaper_required, can_walk, can_feed_self)
VALUES
  ('cunero',     'Cunero',     1,  11, 1, 1, 0, 0),
  ('lactante',   'Lactante',  12,  23, 0, 1, 0, 0),
  ('maternal',   'Maternal',  24,  35, 0, 0, 1, 1),
  ('preescolar', 'Preescolar',36,  48, 0, 0, 1, 1)
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO supply_types (code, name, applies_from_months, applies_to_months)
VALUES
  ('leche',     'Leche / fórmula',      0, NULL),
  ('panal',     'Pañales',              0, 24),
  ('ropa',      'Cambios de ropa',      0, NULL),
  ('toallitas', 'Toallitas húmedas',    0, 24)
ON DUPLICATE KEY UPDATE name = VALUES(name);