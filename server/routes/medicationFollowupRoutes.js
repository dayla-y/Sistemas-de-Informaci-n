import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import {
  listActiveMedications, createMedication, listDosesByMedication,
  listChildDoses, listClassroomDoses, updateDose,
  addDoseEvent, listChildEvents,
  createNursingReport, listNursingReports, attendNursingReport,
} from '../controllers/medicationFollowupController.js';

// Montado en /api/children/:childId/medications (mergeParams)
export const childMedicationRouter = Router({ mergeParams: true });

childMedicationRouter.get('/', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listActiveMedications);
childMedicationRouter.post('/', verifyToken,
  requireRole('admin','enfermeria'), createMedication);
childMedicationRouter.get('/doses', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listChildDoses);
childMedicationRouter.get('/events', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listChildEvents);


// Montado en /api/medications
export const medicationRouter = Router();
medicationRouter.get('/:id/doses', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listDosesByMedication);


// Montado en /api/medication-doses
export const doseRouter = Router();
doseRouter.put('/:id', verifyToken,
  requireRole('admin','enfermeria','cuidador'), updateDose);
doseRouter.post('/:id/events', verifyToken,
  requireRole('admin','enfermeria','cuidador'), addDoseEvent);


// Montado en /api/classrooms/:id/medications (mergeParams)
export const classroomMedicationRouter = Router({ mergeParams: true });
classroomMedicationRouter.get('/', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listClassroomDoses);


// Montado en /api/nursing-reports
export const nursingReportRouter = Router();
nursingReportRouter.get('/', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listNursingReports);
nursingReportRouter.put('/:id/attend', verifyToken,
  requireRole('admin','enfermeria'), attendNursingReport);


// Reporte a enfermería desde un niño
export const childNursingReportRouter = Router({ mergeParams: true });
childNursingReportRouter.post('/', verifyToken,
  requireRole('admin','enfermeria','cuidador'), createNursingReport);