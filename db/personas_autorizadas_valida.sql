-- =========================================================
-- 1) Restricciones de acercamiento
-- =========================================================
CREATE TABLE IF NOT EXISTS restraining_orders (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  child_id          INT NOT NULL,
  -- Quién NO puede acercarse
  restricted_person_name  VARCHAR(120) NOT NULL,
  restricted_person_id    VARCHAR(60)  NULL,   -- identificación oficial
  relationship            VARCHAR(60)  NULL,   -- "padre", "tío", etc.
  -- Orden legal
  order_number      VARCHAR(80) NOT NULL,       -- folio de la orden
  order_issued_by   VARCHAR(120) NOT NULL,      -- juzgado / autoridad
  order_date        DATE NOT NULL,
  valid_from        DATE NOT NULL,
  valid_to          DATE NULL,                  -- NULL = indefinida
  -- Estado
  is_active         TINYINT(1) NOT NULL DEFAULT 1,
  notes             TEXT NULL,
  created_by        INT NOT NULL,
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (child_id)   REFERENCES children(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX idx_child_active (child_id, is_active),
  INDEX idx_person (restricted_person_name)
);

-- =========================================================
-- 2) Ampliar checkins con método de salida (ESP32 / NFC / huella)
-- =========================================================
ALTER TABLE checkins
  ADD COLUMN pickup_method ENUM(
    'manual',      -- el cajero escribió el nombre
    'nfc',         -- ESP32 con lector NFC
    'huella',      -- lector de huella (futuro)
    'qr',          -- QR (futuro)
    'otro'
  ) NOT NULL DEFAULT 'manual' AFTER picked_up_by,
  ADD COLUMN pickup_token VARCHAR(120) NULL AFTER pickup_method,
  ADD COLUMN pickup_authorized TINYINT(1) NOT NULL DEFAULT 0 AFTER pickup_token,
  ADD COLUMN pickup_authorized_person_id INT NULL AFTER pickup_authorized,
  ADD FOREIGN KEY (pickup_authorized_person_id)
    REFERENCES authorized_persons(id) ON DELETE SET NULL;

-- =========================================================
-- 3) Log de intentos de salida (exitosos y rechazados)
--    Sirve para auditar quién intentó recoger y por qué se rechazó.
-- =========================================================
CREATE TABLE IF NOT EXISTS pickup_attempts (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  child_id          INT NOT NULL,
  checkin_id        INT NULL,                   -- se llena si el niño está dentro
  method            ENUM('manual','nfc','huella','qr','otro') NOT NULL DEFAULT 'manual',
  token             VARCHAR(120) NULL,          -- UID del NFC, hash de huella, etc.
  -- Datos de quien intenta
  person_name       VARCHAR(120) NULL,
  person_id_number  VARCHAR(60)  NULL,
  -- Resultado
  result            ENUM(
                      'autorizado',
                      'rechazado_no_autorizado',
                      'rechazado_restriccion',
                      'rechazado_ya_salio',
                      'rechazado_no_esta_dentro',
                      'rechazado_otro'
                    ) NOT NULL,
  reason            VARCHAR(255) NULL,
  matched_authorized_person_id INT NULL,
  matched_restraining_order_id INT NULL,
  created_by        INT NULL,                   -- user que autorizó (si manual)
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (child_id)   REFERENCES children(id) ON DELETE CASCADE,
  FOREIGN KEY (checkin_id) REFERENCES checkins(id) ON DELETE SET NULL,
  FOREIGN KEY (matched_authorized_person_id) REFERENCES authorized_persons(id) ON DELETE SET NULL,
  FOREIGN KEY (matched_restraining_order_id) REFERENCES restraining_orders(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX idx_child_date (child_id, created_at),
  INDEX idx_result (result)
);