-- =========================================================
-- 1) Ampliar medications con lo que pide el transcript
-- =========================================================
ALTER TABLE medications
  ADD COLUMN prescription_ref VARCHAR(100) NULL AFTER name,
  ADD COLUMN dose_quantity   DECIMAL(8,2) NULL AFTER dose,   -- ej. 5.00
  ADD COLUMN dose_unit       VARCHAR(20)  NULL AFTER dose_quantity, -- 'ml','mg','gota'
  ADD COLUMN administration_route VARCHAR(40) NULL AFTER dose_unit, -- 'oral','tópica','inhalada'
  ADD COLUMN times_per_day   INT NULL AFTER schedule,
  ADD COLUMN schedule_times  VARCHAR(255) NULL AFTER times_per_day, -- '08:00,14:00,20:00'
  ADD COLUMN prescribed_by   VARCHAR(120) NULL AFTER end_date,
  ADD COLUMN is_active       TINYINT(1) NOT NULL DEFAULT 1 AFTER prescribed_by;

-- =========================================================
-- 2) Dosis programadas (una fila por día x horario)
--    Se generan al crear el medicamento y se pueden regenerar.
-- =========================================================
CREATE TABLE IF NOT EXISTS medication_doses (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  medication_id   INT NOT NULL,
  child_id        INT NOT NULL,
  dose_date       DATE NOT NULL,
  scheduled_time  TIME NOT NULL,
  -- Estado de la dosis
  status          ENUM('pendiente','administrada','omitida','rechazada') NOT NULL DEFAULT 'pendiente',
  administered_at DATETIME NULL,
  administered_by INT NULL,
  -- Notas / motivo
  notes           VARCHAR(255) NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (medication_id)   REFERENCES medications(id) ON DELETE CASCADE,
  FOREIGN KEY (child_id)        REFERENCES children(id) ON DELETE CASCADE,
  FOREIGN KEY (administered_by) REFERENCES users(id),
  UNIQUE KEY uq_dose (medication_id, dose_date, scheduled_time),
  INDEX idx_child_date (child_id, dose_date),
  INDEX idx_status (status)
);

-- =========================================================
-- 3) Eventos adversos / observaciones por dosis
--    (vómito, rechazo, reacción, etc.)
-- =========================================================
CREATE TABLE IF NOT EXISTS medication_events (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  dose_id       INT NOT NULL,
  child_id      INT NOT NULL,
  event_type    ENUM(
                  'vomito',
                  'rechazo',
                  'reaccion_adversa',
                  'somnolencia',
                  'fiebre',
                  'otro'
                ) NOT NULL,
  severity      ENUM('leve','moderada','grave') NOT NULL DEFAULT 'leve',
  description   TEXT NULL,
  -- Si requiere aviso a enfermería / padres
  reported_to_nursing TINYINT(1) NOT NULL DEFAULT 0,
  reported_at   DATETIME NULL,
  reported_by   INT NULL,
  created_by    INT NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (dose_id)     REFERENCES medication_doses(id) ON DELETE CASCADE,
  FOREIGN KEY (child_id)    REFERENCES children(id) ON DELETE CASCADE,
  FOREIGN KEY (reported_by) REFERENCES users(id),
  FOREIGN KEY (created_by)  REFERENCES users(id),
  INDEX idx_child (child_id),
  INDEX idx_type (event_type)
);

-- =========================================================
-- 4) Reportes a enfermería (síntoma detectado por cuidador)
-- =========================================================
CREATE TABLE IF NOT EXISTS nursing_reports (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  child_id      INT NOT NULL,
  classroom_id  INT NULL,
  -- Origen: cuidador detecta síntoma, o evento adverso de medicamento
  source        ENUM('cuidador','medicamento','otro') NOT NULL DEFAULT 'cuidador',
  medication_event_id INT NULL,
  symptoms      TEXT NOT NULL,
  severity      ENUM('leve','moderada','grave') NOT NULL DEFAULT 'leve',
  status        ENUM('pendiente','atendido','derivado_a_padres') NOT NULL DEFAULT 'pendiente',
  -- Enfermería
  attended_by   INT NULL,
  attended_at   DATETIME NULL,
  attention_notes TEXT NULL,
  -- Padres
  parents_notified TINYINT(1) NOT NULL DEFAULT 0,
  parents_notified_at DATETIME NULL,
  parents_pickup_required TINYINT(1) NOT NULL DEFAULT 0,
  created_by    INT NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (child_id)            REFERENCES children(id) ON DELETE CASCADE,
  FOREIGN KEY (classroom_id)        REFERENCES classrooms(id),
  FOREIGN KEY (medication_event_id) REFERENCES medication_events(id) ON DELETE SET NULL,
  FOREIGN KEY (attended_by)         REFERENCES users(id),
  FOREIGN KEY (created_by)          REFERENCES users(id),
  INDEX idx_status (status),
  INDEX idx_child (child_id)
);