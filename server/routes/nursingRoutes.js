import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import {
  createIntervention, listInterventions, listInterventionsByDate,
  createIncident, listIncidents, listAllIncidents, getIncident, closeIncident,
  createNursingReport, listNursingReports, attendNursingReport,
  createAnthropometric, updateAnthropometric, listAnthropometrics,
  getLastAnthropometric, listAnthropometricsByMonth,
} from '../controllers/nursingController.js';

// --- Montado en /api/children/:childId/nursing (mergeParams) ---
export const childNursingRouter = Router({ mergeParams: true });

childNursingRouter.post('/interventions', verifyToken,
  requireRole('admin','enfermeria','cuidador'), createIntervention);
childNursingRouter.get('/interventions', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listInterventions);

childNursingRouter.post('/reports', verifyToken,
  requireRole('admin','enfermeria','cuidador'), createNursingReport);

// --- Montado en /api/children/:childId/incidents (mergeParams) ---
export const childIncidentsRouter = Router({ mergeParams: true });
childIncidentsRouter.post('/', verifyToken,
  requireRole('admin','enfermeria','cuidador'), createIncident);
childIncidentsRouter.get('/', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listIncidents);

// --- Montado en /api/children/:childId/anthropometrics (mergeParams) ---
export const childAnthropometricsRouter = Router({ mergeParams: true });
childAnthropometricsRouter.post('/', verifyToken,
  requireRole('admin','enfermeria'), createAnthropometric);
childAnthropometricsRouter.get('/', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listAnthropometrics);
childAnthropometricsRouter.get('/last', verifyToken,
  requireRole('admin','enfermeria','cuidador'), getLastAnthropometric);

// --- Montado en /api/nursing ---
export const nursingRouter = Router();

nursingRouter.get('/interventions', verifyToken,
  requireRole('admin','enfermeria'), listInterventionsByDate);

nursingRouter.get('/reports', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listNursingReports);
nursingRouter.put('/reports/:id/attend', verifyToken,
  requireRole('admin','enfermeria'), attendNursingReport);

// --- Montado en /api/incidents ---
export const incidentsRouter = Router();
incidentsRouter.get('/', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listAllIncidents);
incidentsRouter.get('/:id', verifyToken,
  requireRole('admin','enfermeria','cuidador'), getIncident);
incidentsRouter.post('/:id/close', verifyToken,
  requireRole('admin','enfermeria'), closeIncident);

// --- Montado en /api/anthropometrics ---
export const anthropometricsRouter = Router();
anthropometricsRouter.get('/', verifyToken,
  requireRole('admin','enfermeria','cuidador'), listAnthropometricsByMonth);
anthropometricsRouter.put('/:id', verifyToken,
  requireRole('admin','enfermeria'), updateAnthropometric);