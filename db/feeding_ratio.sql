-- =========================================================
-- 1) Horarios de comida por categoría de edad
-- =========================================================
CREATE TABLE IF NOT EXISTS meal_schedules (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  age_category_id   INT NOT NULL,
  meal_code         VARCHAR(40) NOT NULL,   -- 'desayuno','colacion','comida','merienda'
  meal_name         VARCHAR(80) NOT NULL,
  -- Dónde se sirve: 'cunero' (en sala) o 'comedor'
  location          ENUM('cunero','comedor','sala') NOT NULL DEFAULT 'comedor',
  start_time        TIME NOT NULL,
  end_time          TIME NOT NULL,
  is_active         TINYINT(1) NOT NULL DEFAULT 1,
  notes             VARCHAR(255) NULL,
  UNIQUE KEY uq_meal_schedule (age_category_id, meal_code),
  FOREIGN KEY (age_category_id) REFERENCES age_categories(id) ON DELETE CASCADE
);

-- Catálogo base (ajústalo a tu operación)
INSERT INTO meal_schedules
  (age_category_id, meal_code, meal_name, location, start_time, end_time)
SELECT id, 'desayuno', 'Desayuno', 'cunero', '09:00:00', '09:30:00'
FROM age_categories WHERE code = 'cunero'
ON DUPLICATE KEY UPDATE meal_name = VALUES(meal_name);

INSERT INTO meal_schedules
  (age_category_id, meal_code, meal_name, location, start_time, end_time)
SELECT id, 'colacion', 'Colación', 'cunero', '11:30:00', '11:45:00'
FROM age_categories WHERE code = 'cunero'
ON DUPLICATE KEY UPDATE meal_name = VALUES(meal_name);

INSERT INTO meal_schedules
  (age_category_id, meal_code, meal_name, location, start_time, end_time)
SELECT id, 'comida', 'Comida', 'cunero', '13:00:00', '13:30:00'
FROM age_categories WHERE code = 'cunero'
ON DUPLICATE KEY UPDATE meal_name = VALUES(meal_name);

INSERT INTO meal_schedules
  (age_category_id, meal_code, meal_name, location, start_time, end_time)
SELECT id, 'desayuno', 'Desayuno', 'comedor', '08:30:00', '09:15:00'
FROM age_categories WHERE code IN ('lactante','maternal','preescolar')
ON DUPLICATE KEY UPDATE meal_name = VALUES(meal_name);

INSERT INTO meal_schedules
  (age_category_id, meal_code, meal_name, location, start_time, end_time)
SELECT id, 'colacion', 'Colación', 'comedor', '11:00:00', '11:30:00'
FROM age_categories WHERE code IN ('lactante','maternal','preescolar')
ON DUPLICATE KEY UPDATE meal_name = VALUES(meal_name);

INSERT INTO meal_schedules
  (age_category_id, meal_code, meal_name, location, start_time, end_time)
SELECT id, 'comida', 'Comida', 'comedor', '13:00:00', '14:00:00'
FROM age_categories WHERE code IN ('lactante','maternal','preescolar')
ON DUPLICATE KEY UPDATE meal_name = VALUES(meal_name);


-- =========================================================
-- 2) Registro de alimentación por menor y por comida
-- =========================================================
CREATE TABLE IF NOT EXISTS meal_records (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  child_id        INT NOT NULL,
  classroom_id    INT NULL,
  cycle_id        INT NOT NULL,
  meal_schedule_id INT NOT NULL,
  meal_date       DATE NOT NULL,
  -- Estado de la ración
  ate             TINYINT(1) NOT NULL DEFAULT 1,   -- comió (sí/no)
  ate_full        TINYINT(1) NOT NULL DEFAULT 1,   -- terminó su ración
  asked_extra     TINYINT(1) NOT NULL DEFAULT 0,   -- pidió más ración
  extra_served    TINYINT(1) NOT NULL DEFAULT 0,   -- se le sirvió extra
  extra_quantity  INT NULL,                        -- cuántas raciones extra
  -- Restricción aplicada (si venía de receta)
  diet_restriction_id INT NULL,
  -- Notas del cuidador
  notes           TEXT NULL,
  registered_by   INT NOT NULL,
  registered_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (child_id)          REFERENCES children(id) ON DELETE CASCADE,
  FOREIGN KEY (classroom_id)      REFERENCES classrooms(id),
  FOREIGN KEY (cycle_id)          REFERENCES school_cycles(id),
  FOREIGN KEY (meal_schedule_id)  REFERENCES meal_schedules(id),
  FOREIGN KEY (diet_restriction_id) REFERENCES child_diet_restrictions(id) ON DELETE SET NULL,
  FOREIGN KEY (registered_by)     REFERENCES users(id),
  UNIQUE KEY uq_child_meal (child_id, meal_schedule_id, meal_date),
  INDEX idx_date (meal_date),
  INDEX idx_classroom_date (classroom_id, meal_date)
);


-- =========================================================
-- 3) Restricciones alimenticias (solo con receta médica)
-- =========================================================
CREATE TABLE IF NOT EXISTS child_diet_restrictions (
  id                 INT AUTO_INCREMENT PRIMARY KEY,
  child_id           INT NOT NULL,
  -- Qué se restringe
  restriction_type   VARCHAR(120) NOT NULL,   -- 'lactosa','azúcar','frutos secos', etc.
  description        TEXT NOT NULL,
  -- Sustituto / indicación operativa
  substitute         VARCHAR(255) NULL,       -- 'leche deslactosada','fruta en vez de postre'
  -- Receta médica (obligatoria)
  prescription_ref   VARCHAR(100) NOT NULL,
  prescription_date  DATE NOT NULL,
  valid_from         DATE NOT NULL,
  valid_to           DATE NOT NULL,
  -- Estado
  is_active          TINYINT(1) NOT NULL DEFAULT 1,
  created_by         INT NOT NULL,
  created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (child_id)   REFERENCES children(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX idx_child_active (child_id, is_active),
  INDEX idx_validity (valid_from, valid_to)
);


-- =========================================================
-- 4) Inventario del salón (leche, pañales, ropa, etc.)
-- =========================================================
CREATE TABLE IF NOT EXISTS classroom_supply_inventory (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  classroom_id    INT NOT NULL,
  supply_type_id  INT NOT NULL,
  quantity        INT NOT NULL DEFAULT 0,
  -- Aviso al padre cuando baja del mínimo
  min_quantity    INT NOT NULL DEFAULT 0,
  last_alert_at   DATETIME NULL,
  updated_by      INT NOT NULL,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_classroom_supply (classroom_id, supply_type_id),
  FOREIGN KEY (classroom_id)    REFERENCES classrooms(id) ON DELETE CASCADE,
  FOREIGN KEY (supply_type_id)  REFERENCES supply_types(id),
  FOREIGN KEY (updated_by)      REFERENCES users(id)
);