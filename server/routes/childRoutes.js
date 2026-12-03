import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { 
  createChild, listChildren, getChild, updateChild, dischargeChild 
} from '../controllers/childController.js';
import paymentRoutes from './paymentRoutes.js';
import { 
  getMedicalRecord, upsertMedicalRecord, addMedication, removeMedication 
} from '../controllers/medicalController.js';
import { 
  addAuthorized, listAuthorized, removeAuthorized 
} from '../controllers/authorizedPersonController.js';
const childRouter = Router();
import checkinRoutes from './checkinRoutes.js';
import { getChildSupplies, setChildSupplies } from '../controllers/supplyController.js';
import { getChildClassroom } from '../controllers/classroomStudentController.js';
import {
  childAttendanceRouter,
} from './attendanceRoutes.js';
import {
  childJustificationRouter,
} from './justificationRoutes.js';
import {
  childActivityRouter,
} from './activityRoutes.js';
import { childFeedingRouter } from './feedingRoutes.js';
import {
  childMedicationRouter,
  childNursingReportRouter,
} from './medicationFollowupRoutes.js';
import { getChildStatus } from '../controllers/checkinController.js';
import {
  childNursingRouter,
  childIncidentsRouter,
  childAnthropometricsRouter,
} from './nursingRoutes.js';
import { buildDailySummaryPdf } from '../utils/pdf/dailySummaryPdf.js';
import { childMedicationsTodayRouter } from './unifiedMedicationRoutes.js';
import { childPickupRouter } from './pickupRoutes.js';


// === RUTAS DE NIÑOS ===
childRouter.get('/', verifyToken, requireRole('admin','enfermeria','cuidador'), listChildren);
childRouter.get('/:id', verifyToken, requireRole('admin','enfermeria','cuidador'), getChild);
childRouter.post('/', verifyToken, requireRole('admin','enfermeria'), createChild);
childRouter.put('/:id', verifyToken, requireRole('admin','enfermeria'), updateChild);
childRouter.delete('/:id', verifyToken, requireRole('admin'), dischargeChild);

// === RUTAS DE PERSONAS AUTORIZADAS ===
// TODO: (Implementar listAuthorized y removeAuthorized en controlador)
// FIXME: Hacer que sólo los administradores puedan modificar a las personas autorizadas de los niños
childRouter.get('/:childId/authorized', verifyToken, requireRole('admin','enfermeria','cuidador'), listAuthorized);
childRouter.post('/:childId/authorized', verifyToken, requireRole('admin','enfermeria'), addAuthorized);
childRouter.delete('/:childId/authorized/:id', verifyToken, requireRole('admin','enfermeria'), removeAuthorized);

// === RUTAS DE EXPEDIENTE MÉDICO ===
childRouter.get('/:childId/medical', verifyToken, requireRole('admin','enfermeria','cuidador'), getMedicalRecord);
childRouter.put('/:childId/medical', verifyToken, requireRole('admin','enfermeria'), upsertMedicalRecord);
childRouter.post('/:childId/medical/medications', verifyToken, requireRole('admin','enfermeria'), addMedication);
childRouter.delete('/:childId/medical/medications/:medId', verifyToken, requireRole('admin','enfermeria'), removeMedication);


childRouter.use('/:childId/checkins', checkinRoutes);
childRouter.use('/:childId/payments', paymentRoutes);


childRouter.get('/:childId/supplies', verifyToken, requireRole('admin','enfermeria','cuidador'), getChildSupplies);
childRouter.put('/:childId/supplies', verifyToken, requireRole('admin','enfermeria'), setChildSupplies);

childRouter.get('/:childId/classroom', verifyToken, requireRole('admin','enfermeria','cuidador'), getChildClassroom);


// === RUTAS DE ASISTENCIAAAAAAAAAAAA ===
childRouter.use('/:childId/attendance', childAttendanceRouter);
childRouter.use('/:childId/justifications', childJustificationRouter);
childRouter.use('/:childId/activities', childActivityRouter);

childRouter.use('/:childId/feeding', childFeedingRouter);


// === Enfermeríaaaaaaa ===

childRouter.use('/:childId/medications', childMedicationRouter);
childRouter.use('/:childId/nursing-reports', childNursingReportRouter);
childRouter.use('/:childId/nursing', childNursingRouter);
childRouter.use('/:childId/incidents', childIncidentsRouter);
childRouter.use('/:childId/anthropometrics', childAnthropometricsRouter);

// === PDFssssssssss ===

childRouter.get(
  '/:childId/daily-summary.pdf',
  verifyToken,
  requireRole('admin', 'enfermeria', 'cuidador'),
  async (req, res, next) => {
    try {
      const date = req.query.date || new Date().toISOString().slice(0, 10);
      
      // 1. Obtener el buffer
      const buffer = await buildDailySummaryPdf({ childId: req.params.childId, date });
      
      // 2. Enviar el PDF
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="resumen_${date}.pdf"`);
      return res.send(buffer);
    } catch (e) {
      if (e.status) return res.status(e.status).json({ message: e.message });
      next(e);
    }
  }
);

childRouter.get(
  '/:childId/status',
  verifyToken,
  requireRole('admin', 'enfermeria', 'cuidador'),
  getChildStatus
);

childRouter.use('/:childId', childPickupRouter);

childRouter.use('/:childId/medications', childMedicationsTodayRouter);

export default childRouter;
