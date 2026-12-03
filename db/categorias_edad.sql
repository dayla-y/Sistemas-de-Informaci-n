CREATE TABLE IF NOT EXISTS age_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,        -- 'cunero', 'lactante', 'maternal', 'preescolar'
  name VARCHAR(80) NOT NULL,
  min_months INT NOT NULL,
  max_months INT NOT NULL,                 -- inclusivo
  requires_crib TINYINT(1) NOT NULL DEFAULT 0,   -- cunero
  diaper_required TINYINT(1) NOT NULL DEFAULT 1,
  can_walk TINYINT(1) NOT NULL DEFAULT 0,
  can_feed_self TINYINT(1) NOT NULL DEFAULT 0,
  notes VARCHAR(255) NULL
);

CREATE TABLE IF NOT EXISTS age_category_capabilities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  age_category_id INT NOT NULL,
  capability_code VARCHAR(60) NOT NULL,   -- 'gatear', 'caminar', 'hablar', 'control_esfinteres'
  level ENUM('no','en_proceso','si') NOT NULL DEFAULT 'no',
  FOREIGN KEY (age_category_id) REFERENCES age_categories(id) ON DELETE CASCADE
);