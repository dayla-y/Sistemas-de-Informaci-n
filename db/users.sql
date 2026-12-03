CREATE DATABASE Towalbk;

USE Towalbk;

CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_unicode_520_ci NOT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL UNIQUE,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
)

INSERT INTO `users` VALUES (1,'Zael Listamzel','zael@glassred.mx','Towalbk'),(2,'Mierv Redofre','mierv@towalbk.mx','Towalbk');
UNLOCK TABLES;

SELECT * FROM users;


-- 1) Rol en users
ALTER TABLE users
  ADD COLUMN role ENUM('admin','enfermeria','cuidador','usuario_normal')
  NOT NULL DEFAULT 'usuario_normal';

-- 2) Niños (registro activo)
CREATE TABLE children (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  first_name    VARCHAR(80)  NOT NULL,
  last_name     VARCHAR(80)  NOT NULL,
  birth_date    DATE         NOT NULL,
  gender        ENUM('M','F') NOT NULL,
  allergies     TEXT NULL,
  medical_notes TEXT NULL,
  status        ENUM('activo','baja') NOT NULL DEFAULT 'activo',
  created_by    INT NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_child_creator FOREIGN KEY (created_by) REFERENCES users(id)
);

-- 3) Preinscripciones
CREATE TABLE preinscriptions (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  first_name     VARCHAR(80)  NOT NULL,
  last_name      VARCHAR(80)  NOT NULL,
  birth_date     DATE         NOT NULL,
  gender         ENUM('M','F') NOT NULL,
  guardian_name  VARCHAR(120) NOT NULL,
  guardian_phone VARCHAR(30)  NOT NULL,
  guardian_email VARCHAR(120) NULL,
  notes          TEXT NULL,
  status         ENUM('pendiente','aprobada','rechazada') NOT NULL DEFAULT 'pendiente',
  reviewed_by    INT NULL,
  reviewed_at    TIMESTAMP NULL,
  rejection_reason TEXT NULL,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pre_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

-- 4) Bajas
//TODO: anadir CURP o registro de ese tipo.
CREATE TABLE child_discharges (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  child_id    INT NOT NULL,
  reason      TEXT NOT NULL,
  discharged_by INT NOT NULL,
  discharged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_discharge_child FOREIGN KEY (child_id) REFERENCES children(id),
  CONSTRAINT fk_discharge_user  FOREIGN KEY (discharged_by) REFERENCES users(id)
);


UPDATE users SET role = 'admin' WHERE email = 'mierv@towalbk.com';


-- Personas autorizadas (máx. 2 por niño, validado en backend)
CREATE TABLE authorized_persons (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  child_id    INT NOT NULL,
  full_name   VARCHAR(120) NOT NULL,
  relationship VARCHAR(60) NOT NULL,
  phone       VARCHAR(30)  NOT NULL,
  id_number   VARCHAR(40)  NULL,
  active      TINYINT(1)   NOT NULL DEFAULT 1,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_auth_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE
);
//TODO: Hacer que la base de datos maneje el tema de que sólo se acepten números con 10 dígitos y sí.
// números xd

CREATE TABLE medical_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    child_id INT NOT NULL,
    blood_type VARCHAR(10),
    allergies TEXT,
    dietary_restrictions TEXT,
    has_prescription BOOLEAN DEFAULT FALSE,
    prescription_ref VARCHAR(100),
    prescription_valid_until DATE,
    notes TEXT,
    FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE
);

CREATE TABLE medications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    child_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    dose VARCHAR(50),
    schedule VARCHAR(100),
    start_date DATE,
    end_date DATE,
    notes TEXT,
    FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE
);

CREATE TABLE payments (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  child_id    INT NOT NULL,
  week_start  DATE NOT NULL,
  amount      DECIMAL(10,2) NOT NULL DEFAULT 500.00,
  paid        TINYINT(1) NOT NULL DEFAULT 0,
  paid_at     TIMESTAMP NULL,
  paid_by     INT NULL,
  notes       VARCHAR(255) NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pay_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE,
  CONSTRAINT fk_pay_user  FOREIGN KEY (paid_by)  REFERENCES users(id),
  CONSTRAINT uq_child_week UNIQUE (child_id, week_start)
);

CREATE INDEX idx_pay_child_paid ON payments (child_id, paid);