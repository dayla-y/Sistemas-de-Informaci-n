import { Router } from 'express';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { buildStaffReportPdf } from '../services/pdf/staffReportPdf.js';

const router = Router();

router.get(
  '/staff.pdf',
  verifyToken,
  requireRole('admin'),
  async (req, res, next) => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const from = req.query.from || today;
      const to   = req.query.to   || today;
      const { userId, classroomId, role } = req.query;

      await buildStaffReportPdf({
        from, to,
        userId: userId ? Number(userId) : undefined,
        classroomId: classroomId ? Number(classroomId) : undefined,
        role: role || undefined,
        res,
      });
    } catch (e) {
      console.error(e);
      if (e.status) return res.status(e.status).json({ message: e.message });
      next(e);
    }
  }
);

export default router;