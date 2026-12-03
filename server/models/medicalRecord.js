import { pool } from '../config/db.js';


export const MedicalRecordModel = {
  async getByChild(childId) {
    const [records] = await pool.query('SELECT * FROM medical_records WHERE child_id = ? LIMIT 1', [childId]);
    const [medications] = await pool.query('SELECT * FROM medications WHERE child_id = ?', [childId]);
    
    return { record: records[0] || null, medications };
  },

  async upsert(childId, data) {
    const [existing] = await pool.query('SELECT id FROM medical_records WHERE child_id = ?', [childId]);
    
    if (existing.length > 0) {
      await pool.query(
        `UPDATE medical_records SET blood_type=?, allergies=?, dietary_restrictions=?, 
         has_prescription=?, prescription_ref=?, prescription_valid_until=?, notes=? WHERE child_id=?`,
        [data.blood_type, data.allergies, data.dietary_restrictions, data.has_prescription, 
         data.prescription_ref, data.prescription_valid_until, data.notes, childId]
      );
    } else {
      await pool.query(
        `INSERT INTO medical_records (child_id, blood_type, allergies, dietary_restrictions, 
         has_prescription, prescription_ref, prescription_valid_until, notes) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [childId, data.blood_type, data.allergies, data.dietary_restrictions, 
         data.has_prescription, data.prescription_ref, data.prescription_valid_until, data.notes]
      );
    }
  },

  async addMedication(childId, data) {
    await pool.query(
      `INSERT INTO medications (child_id, name, dose, schedule, start_date, end_date, notes) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [childId, data.name, data.dose, data.schedule, data.start_date, data.end_date || null, data.notes || null]
    );
  },

  async removeMedication(childId, medId) {
    await pool.query('DELETE FROM medications WHERE id = ? AND child_id = ?', [medId, childId]);
  }
};