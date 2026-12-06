import { pool } from '../config/db.js';

/**
 * Registra una acción en el historial global.
 * No lanza errores para no romper el flujo principal si falla el log.
 */
export async function logAction({ userId, actionType, entityType, entityId, description }) {
  try {
    await pool.query(
      `INSERT INTO audit_logs (user_id, action_type, entity_type, entity_id, description)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, actionType, entityType, entityId || null, description]
    );
  } catch (error) {
    console.error('Error guardando audit log:', error);
  }
}