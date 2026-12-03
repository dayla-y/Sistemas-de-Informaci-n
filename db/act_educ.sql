-- migrations/006_educational_activities.sql

-- Catálogo de tipos de actividad (música, colores, motricidad, etc.)
CREATE TABLE IF NOT EXISTS activity_types (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  code        VARCHAR(40) NOT NULL UNIQUE,   -- 'musica', 'colores', 'motricidad'
  name        VARCHAR(80) NOT NULL,
  description VARCHAR(255) NULL,
  is_active   TINYINT(1) NOT NULL DEFAULT 1
);

INSERT INTO activity_types (code, name) VALUES
  ('musica',      'Música'),
  ('colores',     'Colores / pintura'),
  ('motricidad',  'Motricidad gruesa'),
  ('cuentos',     'Cuentos y lectura'),
  ('juego',       'Juego libre')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Actividad programada por salón (la asigna el encargado)
CREATE TABLE IF NOT EXISTS activities (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  classroom_id    INT NOT NULL,
  cycle_id        INT NOT NULL,
  activity_type_id INT NOT NULL,
  title           VARCHAR(120) NOT NULL,
  description     TEXT NULL,
  scheduled_date  DATE NOT NULL,
  start_time      TIME NULL,
  end_time        TIME NULL,
  -- Si requiere materiales / insumos
  requires_supplies TINYINT(1) NOT NULL DEFAULT 0,
  supplies_notes  VARCHAR(255) NULL,
  status          ENUM('programada','realizada','cancelada') NOT NULL DEFAULT 'programada',
  created_by      INT NOT NULL,            -- encargado que la programa
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (classroom_id)     REFERENCES classrooms(id) ON DELETE CASCADE,
  FOREIGN KEY (cycle_id)         REFERENCES school_cycles(id),
  FOREIGN KEY (activity_type_id) REFERENCES activity_types(id),
  FOREIGN KEY (created_by)       REFERENCES users(id),
  INDEX idx_classroom_date (classroom_id, scheduled_date),
  INDEX idx_status (status)
);

-- Participación / registro del menor en la actividad
CREATE TABLE IF NOT EXISTS activity_participation (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  activity_id   INT NOT NULL,
  child_id      INT NOT NULL,
  participated  TINYINT(1) NOT NULL DEFAULT 1,
  -- Observaciones del cuidador (si lloró, si no quiso, etc.)
  notes         TEXT NULL,
  registered_by INT NOT NULL,              -- cuidador que registra
  registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (activity_id)   REFERENCES activities(id) ON DELETE CASCADE,
  FOREIGN KEY (child_id)      REFERENCES children(id) ON DELETE CASCADE,
  FOREIGN KEY (registered_by) REFERENCES users(id),
  UNIQUE KEY uq_activity_child (activity_id, child_id),
  INDEX idx_child (child_id)
);


DELETE FROM checkins;