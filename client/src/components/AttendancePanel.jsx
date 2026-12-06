import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const STATUS_OPTIONS = [
  { value: 'presente',               label: 'Presente' },
  { value: 'ausente_justificado',    label: 'Ausencia justificada' },
  { value: 'ausente_injustificado',  label: 'Ausencia injustificada' },
  { value: 'retardo',                label: 'Retardo' },
  { value: 'salida_tarde',           label: 'Salida tarde' },
];

const METHOD_OPTIONS = [
  { value: 'telefono',   label: 'Teléfono' },
  { value: 'whatsapp',   label: 'WhatsApp' },
  { value: 'correo',     label: 'Correo' },
  { value: 'presencial', label: 'Presencial' },
  { value: 'otro',       label: 'Otro' },
];

function todayISO() {
  const d = new Date();
  // Ajustamos al timezone local
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

export default function AttendancePanel({ childId }) {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    attendance_date: todayISO(),
    status: 'presente',
    notified_in_advance: false,
    notification_method: '',
    notes: '',
  });

  // Admin, enfermería y cuidador pueden registrar asistencia.
  const canRegister = ['admin', 'enfermeria', 'cuidador'].includes(user?.role);

  const load = () => {
    setLoading(true);
    api.attendance.listForChild(childId)
      .then(({ attendance }) => setList(attendance))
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
      const res = await api.attendance.upsert(childId, {
        attendance_date: form.attendance_date,
        status: form.status,
        notified_in_advance: form.notified_in_advance,
        notification_method: form.notified_in_advance ? form.notification_method : null,
        notes: form.notes || null,
      });
      setMsg({
        type: 'ok',
        text: res.requiresAuthorityReport
          ? 'Asistencia registrada. ⚠️ Requiere reporte a autoridad (admin lo confirma).'
          : 'Asistencia registrada',
      });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const report = async (id) => {
    if (!window.confirm('¿Confirmas el reporte a la autoridad para esta falta?')) return;
    try {
      await api.attendance.reportToAuthority(id);
      setMsg({ type: 'ok', text: 'Reporte a autoridad registrado' });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    }
  };

  if (loading) return <p>Cargando asistencia...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Asistencia</h3>
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {canRegister && (
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
          <label>Fecha</label>
          <input type="date" max={todayISO()} value={form.attendance_date}
                 onChange={e => setField('attendance_date', e.target.value)} required />

          <label>Estado</label>
          <select value={form.status} onChange={e => setField('status', e.target.value)}>
            {STATUS_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
            <input type="checkbox" checked={form.notified_in_advance}
                   onChange={e => setField('notified_in_advance', e.target.checked)} />
            El familiar avisó con anticipación
          </label>

          {form.notified_in_advance && (
            <>
              <label>Método de aviso</label>
              <select value={form.notification_method}
                      onChange={e => setField('notification_method', e.target.value)}>
                <option value="">Selecciona...</option>
                {METHOD_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </>
          )}

          <label>Notas (opcional)</label>
          <textarea rows={2} value={form.notes}
                    onChange={e => setField('notes', e.target.value)} />

          <button type="submit" disabled={busy}>
            {busy ? 'Registrando...' : 'Registrar asistencia'}
          </button>
        </form>
      )}

      {list.length > 0 && (
        <>
          <h4>Historial</h4>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Estado</th>
                <th>Avisó</th>
                <th>Reporte autoridad</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {list.map(a => (
                <tr key={a.id}>
                  <td>{a.attendance_date?.slice(0, 10)}</td>
                  <td>
                    <span className={`badge badge-${a.status === 'presente' ? 'aprobada' : 'rechazada'}`}>
                      {a.status}
                    </span>
                  </td>
                  <td>
                    {a.notified_in_advance
                      ? <span className="badge badge-aprobada">Sí</span>
                      : <span className="badge">No</span>}
                  </td>
                  <td>
                    {a.report_to_authority
                      ? <span className="badge badge-rechazada">Reportado</span>
                      : <span className="badge">—</span>}
                  </td>
                  <td>
                    {user?.role === 'admin' && !a.report_to_authority && (
                      (a.status === 'ausente_injustificado' || a.status === 'retardo' || a.status === 'salida_tarde') &&
                      !a.notified_in_advance
                    ) && (
                      <button className="btn-danger" onClick={() => report(a.id)}>
                        Reportar
                      </button>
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