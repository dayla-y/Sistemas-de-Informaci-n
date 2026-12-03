import { PaymentModel } from '../models/payment.js';
import { ChildModel } from '../models/child.js';
import { daysDiff } from '../utils/weeks.js';

const WEEKLY_AMOUNT = 500;

export const listPayments = async (req, res) => {
  try {
    const child = await ChildModel.findById(req.params.childId);
    if (!child) return res.status(404).json({ message: 'Niño no encontrado' });

    // Genera semanas hasta hoy desde el alta
    await PaymentModel.ensureWeeksUpToToday(req.params.childId, child.created_at);

    const payments = await PaymentModel.listByChild(req.params.childId);
    const summary = await PaymentModel.summary(req.params.childId);

    // Retraso: días desde el lunes de la primera semana impaga
    const firstUnpaid = payments.find(p => !p.paid);
    let delayDays = 0;
    if (firstUnpaid) {
      delayDays = Math.max(0, daysDiff(new Date(), firstUnpaid.week_start));
    }

    res.json({
      payments,
      summary: {
        ...summary,
        delayDays,
        weeklyAmount: WEEKLY_AMOUNT,
        owes: summary.totalOwed > 0,
      },
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const pay = async (req, res) => {
  try {
    const { notes } = req.body;
    await PaymentModel.markPaid(req.params.id, req.user.id, notes);
    res.json({ message: 'Pago registrado' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};

export const unpay = async (req, res) => {
  try {
    await PaymentModel.markUnpaid(req.params.id);
    res.json({ message: 'Pago revertido' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Error en el servidor' });
  }
};