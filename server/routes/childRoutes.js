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
import { getChildStatus, listDailyPdfs } from '../controllers/checkinController.js';
import {
  childNursingRouter,
  childIncidentsRouter,
  childAnthropometricsRouter,
} from './nursingRoutes.js';
import { buildDailySummaryPdf } from '../utils/pdf/dailySummaryPdf.js';
import { childMedicationsTodayRouter } from './unifiedMedicationRoutes.js';
import { childPickupRouter } from './pickupRoutes.js';
import { getQuickAttendanceList } from '../controllers/quickAttendanceController.js';

// === RUTAS DE NIÑOS ===
childRouter.get('/', verifyToken, requireRole('admin','enfermeria','cuidador'), listChildren);

// 1. RUTA RÁPIDA
childRouter.get(
  '/quick-list', 
  verifyToken, 
  requireRole('admin', 'enfermeria', 'cuidador'), 
  getQuickAttendanceList
);

// 2. RUTA DE REPORTES
childRouter.get(
  '/reports/daily-pdfs',
  verifyToken,
  requireRole('admin'),
  listDailyPdfs
);

// 3. RUTAS CON ID
childRouter.get('/:id', verifyToken, requireRole('admin','enfermeria','cuidador'), getChild);
childRouter.post('/', verifyToken, requireRole('admin','enfermeria'), createChild);
childRouter.put('/:id', verifyToken, requireRole('admin','enfermeria'), updateChild);
childRouter.delete('/:id', verifyToken, requireRole('admin'), dischargeChild);
childRouter.get('/', verifyToken, requireRole('admin','enfermeria','cuidador'), listChildren);

// === RUTAS DE PERSONAS AUTORIZADAS ===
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
      const hoyMexico = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date());
  const date = req.query.date || hoyMexico;
      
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


childRouter.use('/:childId/medications', childMedicationsTodayRouter);
childRouter.use('/:childId', childPickupRouter);

export default childRouter;
