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