ALTER TABLE classroom_teachers
  ADD COLUMN role ENUM('encargado','auxiliar') NOT NULL DEFAULT 'auxiliar'
    AFTER user_id;

-- Solo un encargado activo por salón
ALTER TABLE classroom_teachers
  ADD COLUMN active_encargado_classroom_id INT GENERATED ALWAYS AS
    (CASE WHEN unassigned_at IS NULL AND role = 'encargado'
          THEN classroom_id ELSE NULL END) STORED,
  ADD UNIQUE KEY uq_one_encargado_active (active_encargado_classroom_id);

-- Un usuario no puede estar activo en dos salones a la vez
ALTER TABLE classroom_teachers
  ADD COLUMN active_user_id INT GENERATED ALWAYS AS
    (CASE WHEN unassigned_at IS NULL THEN user_id ELSE NULL END) STORED,
  ADD UNIQUE KEY uq_user_only_one_active (active_user_id);

-- Índice útil para consultas
ALTER TABLE classroom_teachers
  ADD INDEX idx_active_by_role (classroom_id, role, unassigned_at);