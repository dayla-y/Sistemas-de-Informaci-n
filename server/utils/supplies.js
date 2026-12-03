import { pool } from '../config/db.js';

/** Devuelve los insumos que aplican a un niño según su edad */
export async function applicableSuppliesForMonths(months) {
  const [rows] = await pool.query(
    `SELECT * FROM supply_types
     WHERE is_active = 1
       AND applies_from_months <= ?
       AND (applies_to_months IS NULL OR applies_to_months >= ?)`,
    [months, months]
  );
  return rows;
}

/** Insumos que el niño tiene configurados como obligatorios */
export async function childRequiredSupplies(childId) {
  const [rows] = await pool.query(
    `SELECT cs.*, st.code, st.name, st.applies_from_months, st.applies_to_months
     FROM child_supplies cs
     JOIN supply_types st ON st.id = cs.supply_type_id
     WHERE cs.child_id = ? AND cs.is_active = 1`,
    [childId]
  );
  return rows;
}