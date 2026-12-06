-- Active: 1796572469704@@localhost@3306@Towalbk
-- Active: 1790471601189@@127.0.0.1@3306
-- =========================================================
-- 1) Intervenciones de enfermería sin receta (curitas, hielo, etc.)
-- =========================================================
CREATE TABLE IF NOT EXISTS nursing_interventions (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  child_id        INT NOT NULL,
  classroom_id    INT NULL,
  intervention_date DATE NOT NULL,
  intervention_time TIME NOT NULL,
  -- Tipo de intervención
  category        ENUM(
                    'curacion',        -- curita, gasa, antiséptico
                    'frio_calor',      -- hielo, compresa
                    'medicamento_botiquin', -- paracetamol, suero, etc.
                    'sintomatico',     -- suero oral, té, etc.
                    'otro'
                  ) NOT NULL,
  description     TEXT NOT NULL,           -- "Se colocó curita en rodilla derecha"
  -- Si es medicamento de botiquín, qué se dio
  product_name    VARCHAR(120) NULL,       -- "Paracetamol", "Curita", "Suero oral"
  dose            VARCHAR(80)  NULL,       -- "5 ml", "1 tableta"
  -- Quién lo administró
  administered_by INT NOT NULL,
  -- ¿Se avisó al padre?
  parents_notified TINYINT(1) NOT NULL DEFAULT 0,
  parents_notified_at DATETIME NULL,
  notes           TEXT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (child_id)        REFERENCES children(id) ON DELETE CASCADE,
  FOREIGN KEY (classroom_id)    REFERENCES classrooms(id),
  FOREIGN KEY (administered_by) REFERENCES users(id),
  INDEX idx_child_date (child_id, intervention_date),
  INDEX idx_date (intervention_date)
);

-- =========================================================
-- 2) Incidentes (caídas, golpes, mordidas, etc.)
-- =========================================================
CREATE TABLE IF NOT EXISTS incidents (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  child_id        INT NOT NULL,
  classroom_id    INT NULL,
  incident_date   DATE NOT NULL,
  incident_time   TIME NOT NULL,
  incident_type   ENUM(
                    'caida',
                    'golpe',
                    'mordida',
                    'rasguño',
                    'quemadura',
                    'atragantamiento',
                    'convulsion',
                    'otro'
                  ) NOT NULL,
  severity        ENUM('leve','moderada','grave') NOT NULL DEFAULT 'leve',
  body_zone       VARCHAR(80) NULL,
  description     TEXT NOT NULL,
  -- ¿Quién lo reportó?
  reported_by     INT NOT NULL,
  -- ¿Hubo testigos? (otros niños, otro cuidador)
  witnesses       VARCHAR(255) NULL,
  -- Acciones tomadas
  first_aid_given TINYINT(1) NOT NULL DEFAULT 0,
  first_aid_notes TEXT NULL,
  -- ¿Requirió canalización? (llamar a padres, salida, traslado)
  requires_canalization TINYINT(1) NOT NULL DEFAULT 0,
  -- Vínculo con intervención de enfermería (si se atendió)
  nursing_intervention_id INT NULL,
  -- Vínculo con reporte a enfermería (si se canalizó)
  nursing_report_id INT NULL,
  -- Foto del incidente (opcional)
  photo_url       VARCHAR(255) NULL,
  status          ENUM('abierto','atendido','canalizado','cerrado') NOT NULL DEFAULT 'abierto',
  closed_at       DATETIME NULL,
  closed_by       INT NULL,
  closure_notes   TEXT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (child_id)                 REFERENCES children(id) ON DELETE CASCADE,
  FOREIGN KEY (classroom_id)             REFERENCES classrooms(id),
  FOREIGN KEY (reported_by)              REFERENCES users(id),
  FOREIGN KEY (nursing_intervention_id)  REFERENCES nursing_interventions(id) ON DELETE SET NULL,
  FOREIGN KEY (nursing_report_id)        REFERENCES nursing_reports(id) ON DELETE SET NULL,
  FOREIGN KEY (closed_by)                REFERENCES users(id),
  INDEX idx_child_date (child_id, incident_date),
  INDEX idx_status (status),
  INDEX idx_severity (severity)
);

-- =========================================================
-- 3) Ampliar nursing_reports para canalizaciones
-- =========================================================
ALTER TABLE nursing_reports
  ADD COLUMN incident_id INT NULL AFTER medication_event_id,
  ADD COLUMN canalization_type ENUM(
    'llamada_padres',    -- solo se avisó
    'salida_anticipada', -- padres lo recogen
    'traslado_medico',   -- se llevó a hospital
    'ambulancia'
  ) NULL AFTER parents_pickup_required,
  ADD COLUMN canalization_notes TEXT NULL AFTER canalization_type,
  ADD COLUMN canalized_at DATETIME NULL AFTER canalization_notes,
  ADD FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE SET NULL;

-- =========================================================
-- 4) Peso y talla (una vez al mes)
-- =========================================================
CREATE TABLE IF NOT EXISTS anthropometric_records (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  child_id        INT NOT NULL,
  record_date     DATE NOT NULL,
  -- El mes/año al que corresponde (para validar "una vez al mes")
  record_year     SMALLINT NOT NULL,
  record_month    TINYINT NOT NULL,        -- 1..12
  weight_kg       DECIMAL(5,2) NOT NULL,   -- 0.00 - 999.99
  height_cm       DECIMAL(5,2) NOT NULL,   -- 0.00 - 999.99
  -- Percentiles / Z-score (opcional, si lo calculan)
  weight_percentile DECIMAL(5,2) NULL,
  height_percentile DECIMAL(5,2) NULL,
  bmi             DECIMAL(5,2) NULL,
  -- Quién tomó la medida
  measured_by     INT NOT NULL,
  notes           TEXT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  -- Un solo registro por niño por mes
  UNIQUE KEY uq_child_month (child_id, record_year, record_month),
  FOREIGN KEY (child_id)    REFERENCES children(id) ON DELETE CASCADE,
  FOREIGN KEY (measured_by) REFERENCES users(id),
  INDEX idx_child_date (child_id, record_date)
);

DESCRIBE medications;


ALTER TABLE preinscriptions 
  MODIFY COLUMN first_name VARCHAR(80) NULL,
  MODIFY COLUMN last_name VARCHAR(80) NULL,
  MODIFY COLUMN birth_date DATE NULL,
  MODIFY COLUMN gender ENUM('M','F') NULL,
  ADD COLUMN expected_birth_date DATE NULL AFTER birth_date,
  ADD COLUMN is_born TINYINT(1) NOT NULL DEFAULT 1 AFTER gender;

 ALTER TABLE children 
  ADD COLUMN curp VARCHAR(18) UNIQUE NULL AFTER last_name,
  ADD COLUMN birth_certificate_ref VARCHAR(100) NULL AFTER curp; 

ALTER TABLE preinscriptions
MODIFY COLUMN status ENUM(
  'pendiente',
  'aprobada',
  'rechazada',
  'esperando_nacimiento'
) NOT NULL DEFAULT 'pendiente';

-- En la tabla de preinscripciones
ALTER TABLE preinscriptions
  ADD COLUMN curp VARCHAR(18) UNIQUE NULL AFTER last_name;