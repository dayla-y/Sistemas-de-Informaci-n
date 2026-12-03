-- migrations/002_supplies_and_categories.sql
CREATE TABLE IF NOT EXISTS supply_types (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,        -- 'leche', 'panal', 'ropa', 'toallitas'
  name VARCHAR(80) NOT NULL,
  description VARCHAR(255) NULL,
  applies_from_months INT NOT NULL DEFAULT 0,   -- p.ej. pañal aplica 0..24
  applies_to_months INT NULL,                   -- NULL = sin límite superior
  is_active TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS child_supplies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  child_id INT NOT NULL,
  supply_type_id INT NOT NULL,
  quantity_required INT NOT NULL DEFAULT 1,   -- p.ej. 5 cambios de ropa
  notes VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_child_supply (child_id, supply_type_id),
  FOREIGN KEY (child_id) REFERENCES children(id),
  FOREIGN KEY (supply_type_id) REFERENCES supply_types(id)
);

-- Snapshot de insumos entregados al momento del check-in
CREATE TABLE IF NOT EXISTS checkin_supplies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  checkin_id INT NOT NULL,
  supply_type_id INT NOT NULL,
  quantity_delivered INT NOT NULL DEFAULT 0,
  is_sufficient TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (checkin_id) REFERENCES checkins(id) ON DELETE CASCADE,
  FOREIGN KEY (supply_type_id) REFERENCES supply_types(id)
);