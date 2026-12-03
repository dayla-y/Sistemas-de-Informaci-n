-- migrations/005_attendance_and_justifications.sql

-- Configuración por ciclo: cuántos justificantes se permiten (por defecto 3)
ALTER TABLE school_cycles
  ADD COLUMN max_justifications_per_year INT NOT NULL DEFAULT 3;

-- Asistencia diaria del menor
CREATE TABLE IF NOT EXISTS attendance (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  child_id        INT NOT NULL,
  classroom_id    INT NULL,                 -- salón al que asistió ese día (snapshot)
  cycle_id        INT NOT NULL,
  attendance_date DATE NOT NULL,
  status          ENUM(
                    'presente',
                    'ausente_justificado',
                    'ausente_injustificado',
                    'retardo',
                    'salida_tarde'          -- recogido después de las 16:00
                  ) NOT NULL DEFAULT 'presente',
  -- Aviso previo del familiar
  notified_in_advance TINYINT(1) NOT NULL DEFAULT 0,
  notification_method ENUM('telefono','whatsapp','correo','presencial','otro') NULL,
  notified_at     DATETIME NULL,
  -- Si no hubo aviso, se marca para reporte a autoridad
  report_to_authority TINYINT(1) NOT NULL DEFAULT 0,
  reported_at     DATETIME NULL,
  reported_by     INT NULL,
  -- Horarios reales (para retardos / salidas tarde)
  checkin_at      DATETIME NULL,
  checkout_at     DATETIME NULL,
  minutes_late    INT NULL,                 -- minutos después de las 16:00
  notes           TEXT NULL,
  registered_by   INT NOT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (child_id)     REFERENCES children(id) ON DELETE CASCADE,
  FOREIGN KEY (classroom_id) REFERENCES classrooms(id),
  FOREIGN KEY (cycle_id)     REFERENCES school_cycles(id),
  FOREIGN KEY (reported_by)  REFERENCES users(id),
  FOREIGN KEY (registered_by) REFERENCES users(id),
  UNIQUE KEY uq_child_day (child_id, attendance_date),
  INDEX idx_date (attendance_date),
  INDEX idx_status (status)
);

-- Justificantes (máx. 3 por niño por ciclo)
CREATE TABLE IF NOT EXISTS justifications (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  child_id        INT NOT NULL,
  cycle_id        INT NOT NULL,
  attendance_id   INT NULL,                 -- falta/retardo que justifica (opcional si cubre varios días)
  justification_date DATE NOT NULL,         -- fecha del justificante
  reason          TEXT NOT NULL,
  -- Métodos de justificación (las 3 opciones mencionadas)
  method          ENUM('medica','familiar','institucional') NOT NULL,
  -- Soporte
  document_url    VARCHAR(255) NULL,        -- receta / comprobante
  valid_from      DATE NULL,
  valid_to        DATE NULL,
  status          ENUM('pendiente','aprobada','rechazada') NOT NULL DEFAULT 'pendiente',
  reviewed_by     INT NULL,
  reviewed_at     DATETIME NULL,
  rejection_reason VARCHAR(255) NULL,
  created_by      INT NOT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (child_id)      REFERENCES children(id) ON DELETE CASCADE,
  FOREIGN KEY (cycle_id)      REFERENCES school_cycles(id),
  FOREIGN KEY (attendance_id) REFERENCES attendance(id) ON DELETE SET NULL,
  FOREIGN KEY (reviewed_by)   REFERENCES users(id),
  FOREIGN KEY (created_by)    REFERENCES users(id),
  INDEX idx_child_cycle (child_id, cycle_id),
  INDEX idx_status (status)
);

-- Contador de justificantes aprobados por niño/ciclo (para validar el límite de 3)
CREATE OR REPLACE VIEW v_justification_counts AS
SELECT child_id, cycle_id,
       SUM(status = 'aprobada') AS approved_count,
       SUM(status = 'pendiente') AS pending_count
FROM justifications
GROUP BY child_id, cycle_id;








-- Trigger de ejemplo: bloquear más de N justificantes aprobados por ciclo
DELIMITER //
CREATE TRIGGER trg_justification_limit
BEFORE INSERT ON justifications
FOR EACH ROW
BEGIN
  DECLARE max_allowed INT;
  DECLARE current_count INT;

  SELECT max_justifications_per_year INTO max_allowed
  FROM school_cycles WHERE id = NEW.cycle_id;

  SELECT COUNT(*) INTO current_count
  FROM justifications
  WHERE child_id = NEW.child_id
    AND cycle_id = NEW.cycle_id
    AND status = 'aprobada';

  IF current_count >= max_allowed THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Límite de justificantes alcanzado para este ciclo';
  END IF;
END//
DELIMITER ;

ALTER TABLE daily_summary_pdfs ADD UNIQUE KEY uq_checkin_pdf (checkin_id);