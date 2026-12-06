import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function todayISO() {
  const d = new Date();
  // Ajustamos al timezone local
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
export default function FeedingPanel({ childId }) {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    meal_schedule_id: '',
    meal_date: todayISO(),
    ate: true,
    ate_full: true,
    asked_extra: false,
    extra_served: false,
    extra_quantity: 0,
    notes: '',
  });

  // Cuidador, enfermería y admin pueden registrar
  const canRegister = ['admin', 'enfermeria', 'cuidador'].includes(user?.role);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.feeding.childSchedules(childId),
      api.feeding.listChildRecords(childId),
    ])
      .then(([s, r]) => {
        setSchedules(s.schedules);
        setRecords(r.records);
      })
      .catch(e => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false));
  };
  useEffect(load, [childId]);

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.meal_schedule_id) return;
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      await api.feeding.registerMeal(childId, {
        ...form,
        meal_schedule_id: Number(form.meal_schedule_id),
        extra_quantity: form.asked_extra ? Number(form.extra_quantity) || 0 : 0,
      });
      setMsg({ type: 'ok', text: 'Registro de comida guardado' });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <p>Cargando alimentación...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Alimentación y raciones</h3>
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {canRegister && schedules.length > 0 && (
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
          <label>Comida</label>
          <select value={form.meal_schedule_id}
                  onChange={e => setField('meal_schedule_id', e.target.value)} required>
            <option value="">Selecciona comida...</option>
            {schedules.map(s => (
              <option key={s.id} value={s.id}>
                {s.meal_name} ({s.start_time}–{s.end_time}) · {s.location}
              </option>
            ))}
          </select>

          <label>Fecha</label>
          <input type="date" max={todayISO()} value={form.meal_date}
                 onChange={e => setField('meal_date', e.target.value)} required />

          <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
            <input type="checkbox" checked={form.ate}
                   onChange={e => setField('ate', e.target.checked)} />
            Comió
          </label>

          {form.ate && (
            <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
              <input type="checkbox" checked={form.ate_full}
                     onChange={e => setField('ate_full', e.target.checked)} />
              Terminó su ración
            </label>
          )}

          <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
            <input type="checkbox" checked={form.asked_extra}
                   onChange={e => setField('asked_extra', e.target.checked)} />
            Pidió más ración
          </label>

          {form.asked_extra && (
            <>
              <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
                <input type="checkbox" checked={form.extra_served}
                       onChange={e => setField('extra_served', e.target.checked)} />
                Se le sirvió extra
              </label>
              {form.extra_served && (
                <>
                  <label>Cantidad extra (raciones)</label>
                  <input type="number" min="0" value={form.extra_quantity}
                         onChange={e => setField('extra_quantity', e.target.value)}
                         style={{ width: 80 }} />
                </>
              )}
            </>
          )}

          <label>Notas (opcional)</label>
          <textarea rows={2} value={form.notes}
                    onChange={e => setField('notes', e.target.value)} />

          <button type="submit" disabled={busy}>
            {busy ? 'Guardando...' : 'Registrar comida'}
          </button>
        </form>
      )}

      {records.length > 0 && (
        <>
          <h4>Historial de alimentación</h4>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Fecha</th><th>Comida</th><th>Comió</th>
                <th>Ración completa</th><th>Pidió extra</th><th>Notas</th>
              </tr>
            </thead>
            <tbody>
              {records.map(r => (
                <tr key={r.id}>
                  <td>{r.meal_date?.slice(0, 10)}</td>
                  <td>{r.meal_name} <small>({r.location})</small></td>
                  <td>
                    <span className={`badge ${r.ate ? 'badge-aprobada' : 'badge-rechazada'}`}>
                      {r.ate ? 'Sí' : 'No'}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${r.ate_full ? 'badge-aprobada' : 'badge-pendiente'}`}>
                      {r.ate_full ? 'Sí' : 'No'}
                    </span>
                  </td>
                  <td>
                    {r.asked_extra
                      ? <span className="badge badge-pendiente">
                          {r.extra_served ? `Sí (+${r.extra_quantity || 0})` : 'Pidió, no se dio'}
                        </span>
                      : <span className="badge">—</span>}
                  </td>
                  <td><small>{r.notes || '—'}</small></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}