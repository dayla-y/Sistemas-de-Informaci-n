import { UnifiedMedicationModel } from '../models/unifiedMedication.js';
import { MedicationFollowupModel } from '../models/medicationFollowup.js';
import { NursingInterventionModel } from '../models/nursingIntervention.js';
import { ChildModel } from '../models/child.js';
import { ClassroomModel } from '../models/classroom.js';
import { ClassroomStudentModel } from '../models/classroomStudent.js';

// GET /api/children/:childId/medications/today?date=YYYY-MM-DD
export const getChildMedicationsToday = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });

    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const items = await UnifiedMedicationModel.listByChildDate(child.id, date);
    return res.json({ child, date, items });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

// GET /api/classrooms/:id/medications/today?date=YYYY-MM-DD
export const getClassroomMedicationsToday = async (req, res) => {
  try {
    const classroom = await ClassroomModel.findById(req.params.id);
    if (!classroom) return res.status(404).json({ message: 'Salón no encontrado' });

    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const groups = await UnifiedMedicationModel.listByClassroomDate(classroom.id, date);
    return res.json({ classroom, date, groups });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};

/**
 * POST /api/children/:childId/medications/today/register
 * Body unificado:
 *   {
 *     source: 'receta' | 'botiquin',
 *     id: number,              // medication_doses.id o nursing_interventions.id
 *     action?: 'administrada'|'omitida'|'rechazada',  // solo receta
 *     notes?: string,
 *     // Si source = 'botiquin' y la intervención aún no existe, se crea:
 *     create_if_missing?: {
 *       category, description, product_name, dose, intervention_date, intervention_time,
 *       parents_notified
 *     }
 *   }
 *
 * Esto evita que el front tenga que saber a qué endpoint pegarle.
 */
export const registerUnifiedMedication = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });
    if (child.status === 'baja') {
      return res.status(409).json({ message: 'El menor está dado de baja' });
    }

    const { source, id, action, notes, create_if_missing } = req.body;

    if (source === 'receta') {
      if (!id) return res.status(400).json({ message: 'Falta id de la dosis' });
      const valid = ['administrada','omitida','rechazada','pendiente'];
      if (!valid.includes(action)) {
        return res.status(400).json({ message: 'Acción inválida para dosis con receta' });
      }
      const dose = await MedicationFollowupModel.findDose(id);
      if (!dose) return res.status(404).json({ message: 'Dosis no encontrada' });

      // Validación de vigencia de receta (regla del transcript)
      const { MedicalRecordModel } = await import('../models/medicalRecord.js');
      const { record } = await MedicalRecordModel.getByChild(child.id);
      if (!record?.has_prescription ||
          !record.prescription_valid_until ||
          new Date(record.prescription_valid_until) < new Date()) {
        return res.status(409).json({
          message: 'La receta médica está vencida. Actualízala antes de administrar.',
        });
      }

      await MedicationFollowupModel.updateDoseStatus(id, {
        status: action,
        administered_by: req.user.id,
        notes: notes || null,
      });

      return res.json({ message: 'Dosis actualizada', source, id, action });
    }

    if (source === 'botiquin') {
      // Si viene id, es una intervención existente (no se "actualiza" porque ya está aplicada)
      if (id) {
        return res.json({ message: 'La intervención ya estaba registrada', source, id });
      }

      // Si no viene id, se crea la intervención
      if (!create_if_missing) {
        return res.status(400).json({
          message: 'Para registrar una intervención nueva se requiere create_if_missing',
        });
      }
      const {
        category, description, product_name, dose,
        intervention_date, intervention_time, parents_notified,
      } = create_if_missing;

      if (!category || !description) {
        return res.status(400).json({
          message: 'Categoría y descripción son obligatorias para la intervención',
        });
      }

      const current = await ClassroomStudentModel.activeForChild(child.id);

      const { id: newId } = await NursingInterventionModel.create({
        child_id: child.id,
        classroom_id: current?.classroom_id || null,
        intervention_date: intervention_date || new Date().toISOString().slice(0, 10),
        intervention_time: intervention_time || new Date().toTimeString().slice(0, 5),
        category,
        description,
        product_name,
        dose,
        administered_by: req.user.id,
        parents_notified: !!parents_notified,
        notes: notes || null,
      });

      return res.status(201).json({ message: 'Intervención registrada', source, id: newId });
    }

    return res.status(400).json({ message: 'source inválido (receta | botiquin)' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
};