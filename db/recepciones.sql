-- migrations/001_checkins.sql
CREATE TABLE IF NOT EXISTS checkins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  child_id INT NOT NULL,
  checked_in_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  checked_in_by INT NOT NULL,             -- user id (quien recibe)
  dropped_off_by VARCHAR(120) NOT NULL,   -- nombre de quien entrega
  dropped_off_relationship VARCHAR(60) NOT NULL,
  dropped_off_id_number VARCHAR(60) NULL,
  age_months_at_checkin INT NOT NULL,     -- snapshot de la edad
  status ENUM('recibido','rechazado') NOT NULL DEFAULT 'recibido',
  rejection_reason VARCHAR(255) NULL,
  has_visible_injuries TINYINT(1) NOT NULL DEFAULT 0,
  injuries_notes TEXT NULL,
  checked_out_at DATETIME NULL,
  checked_out_by INT NULL,
  picked_up_by VARCHAR(120) NULL,
  notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (child_id) REFERENCES children(id),
  FOREIGN KEY (checked_in_by) REFERENCES users(id),
  INDEX idx_child_date (child_id, checked_in_at)
);

CREATE TABLE IF NOT EXISTS checkin_injuries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  checkin_id INT NOT NULL,
  body_zone VARCHAR(80) NOT NULL,      -- 'brazo derecho', 'frente', etc.
  injury_type VARCHAR(80) NOT NULL,    -- 'raspadura', 'moretón', etc.
  severity ENUM('leve','moderada','grave') NOT NULL DEFAULT 'leve',
  description TEXT NULL,
  photo_url VARCHAR(255) NULL,         -- simulación: ruta local / placeholder
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (checkin_id) REFERENCES checkins(id) ON DELETE CASCADE
);