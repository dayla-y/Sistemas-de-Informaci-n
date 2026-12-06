import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
export default function AnthropometricsPanel({ childId }) {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [last, setLast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState(null);

  const [form, setForm] = useState({
    record_date: todayISO(),
    weight_kg: '', height_cm: '',
    weight_percentile: '', height_percentile: '', bmi: '',
    notes: '',
  });

  const canRegister = ['admin', 'enfermeria'].includes(user?.role);

  const load = () => {
    Promise.all([
      api.anthropometrics.listForChild(childId),
      api.anthropometrics.last(childId),
    ])
      .then(([l, last]) => {
        setList(l.records);
        setLast(last.record);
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
    setConflict(null);
    try {
      await api.anthropometrics.create(childId, form);
      setMsg({ type: 'ok', text: 'Peso y talla registrados' });
      setForm({
        record_date: todayISO(), weight_kg: '', height_cm: '',
        weight_percentile: '', height_percentile: '', bmi: '', notes: '',
      });
      load();
    } catch (e) {
      // 409 con existing: ya hay registro este mes
      if (e.message?.includes('Ya existe')) {
        setConflict(e);
      } else {
        setMsg({ type: 'error', text: e.message });
      }
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <p>Cargando peso y talla...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Peso y talla</h3>
      <p style={{ fontSize: '.85rem', color: '#666' }}>
        Se registra <strong>una vez al mes</strong>. Si necesitas corregir, hazlo sobre el registro existente.
      </p>
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {last && (
        <p style={{ fontSize: '.85rem', color: '#444' }}>
          Último registro: <strong>{last.record_date?.slice(0,10)}</strong> —{' '}
          {last.weight_kg} kg · {last.height_cm} cm
        </p>
      )}

      {canRegister && (
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
          <label>Fecha de medición</label>
          <input type="date" max={todayISO()} value={form.record_date}
                 onChange={e => setField('record_date', e.target.value)} required />

          <div style={{ display: 'flex', gap: '.5rem' }}>
            <div style={{ flex: 1 }}>
              <label>Peso (kg) *</label>
              <input type="number" step="0.01" min="0" value={form.weight_kg}
                     onChange={e => setField('weight_kg', e.target.value)} required />
            </div>
            <div style={{ flex: 1 }}>
              <label>Talla (cm) *</label>
              <input type="number" step="0.01" min="0" value={form.height_cm}
                     onChange={e => setField('height_cm', e.target.value)} required />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '.5rem' }}>
            <div style={{ flex: 1 }}>
              <label>Percentil peso (opcional)</label>
              <input type="number" step="0.01" value={form.weight_percentile}
                     onChange={e => setField('weight_percentile', e.target.value)} />
            </div>
            <div style={{ flex: 1 }}>
              <label>Percentil talla (opcional)</label>
              <input type="number" step="0.01" value={form.height_percentile}
                     onChange={e => setField('height_percentile', e.target.value)} />
            </div>
          </div>

          <label>Notas</label>
          <textarea rows={2} value={form.notes}
                    onChange={e => setField('notes', e.target.value)} />

          <button type="submit" disabled={busy}>
            {busy ? 'Guardando...' : 'Registrar peso y talla'}
          </button>
        </form>
      )}

      {conflict && conflict.existing && (
        <div style={{ background: '#fef3c7', padding: '.5rem .75rem', borderRadius: 8, marginTop: '.5rem' }}>
          <p style={{ margin: 0, fontSize: '.85rem' }}>
            ⚠️ Ya hay un registro este mes ({conflict.existing.weight_kg} kg · {conflict.existing.height_cm} cm).
            Si necesitas corregir, edítalo abajo.
          </p>
        </div>
      )}

      {list.length > 0 && (
        <>
          <h4>Historial</h4>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Fecha</th><th>Peso</th><th>Talla</th><th>IMC</th><th>Notas</th>
              </tr>
            </thead>
            <tbody>
              {list.map(r => (
                <tr key={r.id}>
                  <td>{r.record_date?.slice(0,10)}</td>
                  <td>{r.weight_kg} kg</td>
                  <td>{r.height_cm} cm</td>
                  <td>{r.bmi || '—'}</td>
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