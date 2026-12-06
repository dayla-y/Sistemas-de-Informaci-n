CREATE TABLE IF NOT EXISTS daily_summary_pdfs (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  child_id        INT NOT NULL,
  checkin_id      INT NOT NULL,
  summary_date    DATE NOT NULL,
  status          ENUM('pendiente','generado','fallido') NOT NULL DEFAULT 'pendiente',
  file_path       VARCHAR(500) NULL,
  file_size       INT NULL,
  error_message   VARCHAR(500) NULL,
  requested_by    INT NOT NULL,
  generated_at    DATETIME NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (child_id)     REFERENCES children(id) ON DELETE CASCADE,
  FOREIGN KEY (checkin_id)   REFERENCES checkins(id) ON DELETE CASCADE,
  FOREIGN KEY (requested_by) REFERENCES users(id),
  UNIQUE KEY uq_child_day (child_id, summary_date),
  INDEX idx_status (status)
);


JOIN classroom_students cs
  ON cs.child_id = c.child_id AND cs.unassigned_at IS NULL
WHERE cs.classroom_id = ?

CREATE TABLE IF NOT EXISTS audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  action_type VARCHAR(50) NOT NULL, -- 'crear', 'actualizar', 'eliminar', 'aprobar', 'rechazar', 'login'
  entity_type VARCHAR(50) NOT NULL, -- 'niño', 'salón', 'usuario', 'asistencia', 'medicamento', etc.
  entity_id INT NULL,
  description TEXT NOT NULL,        -- "Aprobó el cambio de salón del niño Juan de G1 a G2"
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_date (created_at),
  INDEX idx_user (user_id)
);

-- 1. Borramos el candado que prohíbe más de 1 por día
ALTER TABLE daily_summary_pdfs DROP INDEX uq_child_day;

-- 2. Creamos el candado por Checkin (para que no se dupliquen PDFs del mismo turno)
ALTER TABLE daily_summary_pdfs ADD UNIQUE KEY uq_checkin (checkin_id);
SHOW CREATE TABLE daily_summary_pdfs;

DROP TABLE IF EXISTS daily_summary_pdfs;

CREATE TABLE daily_summary_pdfs (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  child_id        INT NOT NULL,
  checkin_id      INT NOT NULL,
  summary_date    DATE NOT NULL,
  status          ENUM('pendiente','generado','fallido') NOT NULL DEFAULT 'pendiente',
  file_path       VARCHAR(500) NULL,
  file_size       INT NULL,
  error_message   VARCHAR(500) NULL,
  requested_by    INT NOT NULL,
  generated_at    DATETIME NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (child_id)     REFERENCES children(id) ON DELETE CASCADE,
  FOREIGN KEY (checkin_id)   REFERENCES checkins(id) ON DELETE CASCADE,
  FOREIGN KEY (requested_by) REFERENCES users(id),
  UNIQUE KEY uq_checkin (checkin_id),  -- <- El nuevo candado
  INDEX idx_status (status)
);


SELECT id, child_id, checkin_id, summary_date, status, file_path 
FROM daily_summary_pdfs 
ORDER BY id DESC LIMIT 5;