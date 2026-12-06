import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const METHOD_OPTIONS = [
  { value: 'medica',        label: 'Médica (receta)' },
  { value: 'familiar',      label: 'Familiar' },
  { value: 'institucional', label: 'Institucional' },
];

function todayISO() {
  const d = new Date();
  // Ajustamos al timezone local
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
export default function JustificationsPanel({ childId }) {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [remaining, setRemaining] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    justification_date: todayISO(),
    reason: '',
    method: 'medica',
    document_url: '',
    valid_from: '',
    valid_to: '',
  });

  // Quien puede solicitar: admin, enfermería, cuidador
  const canRequest = ['admin', 'enfermeria', 'cuidador'].includes(user?.role);
  const canReview  = user?.role === 'admin';

  const load = () => {
    setLoading(true);
    Promise.all([
      api.justifications.listForChild(childId),
      api.justifications.remaining(childId).catch(() => null),
    ])
      .then(([j, r]) => {
        setList(j.justifications);
        setRemaining(r);
      })
      .catch(e => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false));
  };
  useEffect(load, [childId]);

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      await api.justifications.create(childId, {
        justification_date: form.justification_date,
        reason: form.reason.trim(),
        method: form.method,
        document_url: form.document_url || null,
        valid_from: form.valid_from || null,
        valid_to: form.valid_to || null,
      });
      setMsg({ type: 'ok', text: 'Justificante enviado' });
      setForm({
        justification_date: todayISO(), reason: '', method: 'medica',
        document_url: '', valid_from: '', valid_to: '',
      });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const approve = async (id) => {
    if (!window.confirm('¿Aprobar este justificante? Consume uno del cupo anual.')) return;
    try {
      await api.justifications.approve(id);
      setMsg({ type: 'ok', text: 'Justificante aprobado' });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    }
  };

  const reject = async (id) => {
    const reason = window.prompt('Motivo del rechazo:');
    if (!reason || !reason.trim()) return;
    try {
      await api.justifications.reject(id, { reason: reason.trim() });
      setMsg({ type: 'ok', text: 'Justificante rechazado' });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    }
  };

  if (loading) return <p>Cargando justificantes...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Justificantes</h3>
      {remaining && (
        <p style={{ fontSize: '.85rem', color: '#666' }}>
          Cupo del ciclo: <strong>{remaining.approved}</strong> / {remaining.maxAllowed} aprobados ·{' '}
          <strong>{remaining.remaining}</strong> disponibles
        </p>
      )}
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {canRequest && (!remaining || remaining.remaining > 0) && (
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
          <label>Fecha del justificante</label>
          <input type="date" max={todayISO()} value={form.justification_date}
                 onChange={e => setField('justification_date', e.target.value)} required />

          <label>Método</label>
          <select value={form.method} onChange={e => setField('method', e.target.value)}>
            {METHOD_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          <label>Motivo</label>
          <textarea rows={2} value={form.reason}
                    onChange={e => setField('reason', e.target.value)}
                    placeholder="Describe el motivo del justificante..." required />

          {form.method === 'medica' && (
            <>
              <label>Folio / referencia de receta (opcional)</label>
              <input value={form.document_url}
                     onChange={e => setField('document_url', e.target.value)} />
              <div style={{ display: 'flex', gap: '.5rem' }}>
                <div style={{ flex: 1 }}>
                  <label>Válido desde</label>
                  <input type="date" value={form.valid_from}
                         onChange={e => setField('valid_from', e.target.value)} />
                </div>
                <div style={{ flex: 1 }}>
                  <label>Válido hasta</label>
                  <input type="date" value={form.valid_to}
                         onChange={e => setField('valid_to', e.target.value)} />
                </div>
              </div>
            </>
          )}

          <button type="submit" disabled={busy}>
            {busy ? 'Enviando...' : 'Enviar justificante'}
          </button>
        </form>
      )}

      {remaining && remaining.remaining === 0 && (
        <p style={{ color: '#b91c1c', fontSize: '.85rem' }}>
          ⚠️ El menor ya alcanzó el máximo de justificantes del ciclo. Se reportará al DIF.
        </p>
      )}

      {list.length > 0 && (
        <>
          <h4>Historial</h4>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Método</th>
                <th>Motivo</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {list.map(j => (
                <tr key={j.id}>
                  <td>{j.justification_date?.slice(0, 10)}</td>
                  <td>{j.method}</td>
                  <td><small>{j.reason}</small></td>
                  <td>
                    <span className={`badge badge-${j.status}`}>{j.status}</span>
                    {j.status === 'rechazada' && j.rejection_reason && (
                      <div><small>Motivo: {j.rejection_reason}</small></div>
                    )}
                  </td>
                  <td>
                    {canReview && j.status === 'pendiente' && (
                      <div className="actions">
                        <button className="btn-ok" onClick={() => approve(j.id)}>Aprobar</button>
                        <button className="btn-danger" onClick={() => reject(j.id)}>Rechazar</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}