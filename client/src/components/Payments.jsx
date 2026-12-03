import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function fmtMoney(n) {
  return n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
}
function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function Payments({ childId }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const canPay = user?.role === 'admin';

  const load = () => {
    setLoading(true);
    api.payments.list(childId)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [childId]);

  const handlePay = async (id) => {
    setBusyId(id);
    try {
      await api.payments.pay(childId, id);
      load();
    } catch (e) { setError(e.message); }
    finally { setBusyId(null); }
  };

  const handleUnpay = async (id) => {
    if (!window.confirm('¿Revertir este pago?')) return;
    setBusyId(id);
    try {
      await api.payments.unpay(childId, id);
      load();
    } catch (e) { setError(e.message); }
    finally { setBusyId(null); }
  };

  if (loading) return <p>Cargando cuotas...</p>;
  if (error) return <p className="error">{error}</p>;
  if (!data) return null;

  const { payments, summary } = data;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Cuotas y adeudos</h3>

      <div className="summary-grid">
        <div>
          <small>Cuota semanal</small>
          <strong>{fmtMoney(summary.weeklyAmount)}</strong>
        </div>
        <div>
          <small>¿Debe?</small>
          <strong className={summary.owes ? 'text-danger' : 'text-ok'}>
            {summary.owes ? 'Sí' : 'No'}
          </strong>
        </div>
        <div>
          <small>Total adeudado</small>
          <strong className={summary.owes ? 'text-danger' : ''}>{fmtMoney(summary.totalOwed)}</strong>
        </div>
        <div>
          <small>Semanas atrasadas</small>
          <strong>{summary.unpaidWeeks}</strong>
        </div>
        <div>
          <small>Días de retraso</small>
          <strong>{summary.delayDays}</strong>
        </div>
        <div>
          <small>Total pagado</small>
          <strong>{fmtMoney(summary.totalPaid)}</strong>
        </div>
      </div>

      <table className="admin-table">
        <thead>
          <tr>
            <th>Semana</th>
            <th>Monto</th>
            <th>Pagado</th>
            <th>Fecha de pago</th>
            <th>Acción</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((p) => (
            <tr key={p.id} className={p.paid ? '' : 'row-unpaid'}>
              <td>{fmtDate(p.week_start)}</td>
              <td>{fmtMoney(Number(p.amount))}</td>
              <td>
                <span className={`badge ${p.paid ? 'badge-aprobada' : 'badge-rechazada'}`}>
                  {p.paid ? 'Pagado' : 'Pendiente'}
                </span>
              </td>
              <td>{p.paid_at ? fmtDate(p.paid_at) : '—'}</td>
              <td>
                {canPay && (
                  p.paid ? (
                    <button className="btn-danger" disabled={busyId === p.id} onClick={() => handleUnpay(p.id)}>
                      Revertir
                    </button>
                  ) : (
                    <button className="btn-ok" disabled={busyId === p.id} onClick={() => handlePay(p.id)}>
                      Marcar pagado
                    </button>
                  )
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}