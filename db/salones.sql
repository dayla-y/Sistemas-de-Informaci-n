-- migrations/003_classrooms.sql

-- Ciclos escolares (ej. 2025-2026)
CREATE TABLE IF NOT EXISTS school_cycles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(40) NOT NULL UNIQUE,        -- '2025-2026'
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Categorías de edad (ya las definimos en la iteración anterior,
-- pero las referencio aquí para claridad)
-- age_categories: cunero, lactante, maternal, preescolar

-- Salones / grupos
CREATE TABLE IF NOT EXISTS classrooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,        -- 'G0-A', 'G1-B', ...
  name VARCHAR(80) NOT NULL,               -- 'Sala 0 - A'
  age_category_id INT NOT NULL,            -- FK a age_categories
  cycle_id INT NOT NULL,                   -- FK a school_cycles
  capacity INT NOT NULL DEFAULT 10,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  notes VARCHAR(255) NULL,
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (age_category_id) REFERENCES age_categories(id),
  FOREIGN KEY (cycle_id) REFERENCES school_cycles(id),
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX idx_cycle (cycle_id),
  INDEX idx_category (age_category_id)
);

-- Responsables de salón (puede haber historial: un salón puede cambiar de responsable)
CREATE TABLE IF NOT EXISTS classroom_teachers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  classroom_id INT NOT NULL,
  user_id INT NOT NULL,
  assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  unassigned_at DATETIME NULL,             -- NULL = activo
  assigned_by INT NOT NULL,
  FOREIGN KEY (classroom_id) REFERENCES classrooms(id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (assigned_by) REFERENCES users(id),
  INDEX idx_classroom_active (classroom_id, unassigned_at)
);

-- Asignación de menores a salones
CREATE TABLE IF NOT EXISTS classroom_students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  classroom_id INT NOT NULL,
  child_id INT NOT NULL,
  assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  unassigned_at DATETIME NULL,             -- NULL = activo
  assigned_by INT NOT NULL,
  notes VARCHAR(255) NULL,
  FOREIGN KEY (classroom_id) REFERENCES classrooms(id),
  FOREIGN KEY (child_id) REFERENCES children(id),
  FOREIGN KEY (assigned_by) REFERENCES users(id),
  UNIQUE KEY uq_child_active (child_id, unassigned_at),   -- un niño solo en un salón activo
  INDEX idx_classroom_active (classroom_id, unassigned_at)
);


INSERT INTO school_cycles (name, start_date, end_date) 
VALUES ('2025-2026', '2025-08-01', '2026-07-15');


-- migrations/004_classroom_change_requests.sql

CREATE TABLE IF NOT EXISTS classroom_change_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  child_id INT NOT NULL,
  from_classroom_id INT NULL,           -- NULL si el niño aún no está en ningún salón
  to_classroom_id INT NOT NULL,
  requested_by INT NOT NULL,            -- user que solicita
  reason VARCHAR(255) NOT NULL,
  status ENUM('pendiente','aprobada','rechazada') NOT NULL DEFAULT 'pendiente',
  reviewed_by INT NULL,                 -- admin que aprueba/rechaza
  reviewed_at DATETIME NULL,
  rejection_reason VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (child_id) REFERENCES children(id),
  FOREIGN KEY (from_classroom_id) REFERENCES classrooms(id),
  FOREIGN KEY (to_classroom_id) REFERENCES classrooms(id),
  FOREIGN KEY (requested_by) REFERENCES users(id),
  FOREIGN KEY (reviewed_by) REFERENCES users(id),
  INDEX idx_status (status),
  INDEX idx_child (child_id)
);


ALTER TABLE classroom_students
  ADD COLUMN active_child_id INT GENERATED ALWAYS AS
    (CASE WHEN unassigned_at IS NULL THEN child_id ELSE NULL END) STORED,
  ADD UNIQUE KEY uq_child_only_one_active (active_child_id);