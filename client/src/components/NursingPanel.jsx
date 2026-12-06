import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function todayISO() {
  const d = new Date();
  // Ajustamos al timezone local
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
const CATEGORIES = [
  { value: 'curacion',              label: 'Curación (curita, gasa)' },
  { value: 'frio_calor',            label: 'Frío / calor (hielo, compresa)' },
  { value: 'medicamento_botiquin',  label: 'Medicamento de botiquín' },
  { value: 'sintomatico',           label: 'Sintomático (suero oral, té)' },
  { value: 'otro',                  label: 'Otro' },
];

export default function NursingPanel({ childId }) {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    intervention_date: todayISO(),
    intervention_time: new Date().toTimeString().slice(0, 5),
    category: 'curacion',
    description: '', product_name: '', dose: '',
    parents_notified: false, notes: '',
  });

  const canRegister = ['admin', 'enfermeria', 'cuidador'].includes(user?.role);

  const load = () => {
    api.nursing.interventions.listForChild(childId)
      .then(({ interventions }) => setList(interventions))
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
      await api.nursing.interventions.create(childId, form);
      setMsg({ type: 'ok', text: 'Intervención registrada' });
      setForm({
        intervention_date: todayISO(),
        intervention_time: new Date().toTimeString().slice(0, 5),
        category: 'curacion', description: '', product_name: '',
        dose: '', parents_notified: false, notes: '',
      });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <p>Cargando intervenciones...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Enfermería — intervenciones sin receta</h3>
      <p style={{ fontSize: '.85rem', color: '#666' }}>
        Curitas, hielo, medicamento de botiquín, etc. <strong>No requiere receta</strong>.
        Para tratamientos con receta, usa el expediente médico.
      </p>
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {canRegister && (
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
          <div style={{ display: 'flex', gap: '.5rem' }}>
            <div style={{ flex: 1 }}>
              <label>Fecha</label>
              <input type="date" value={form.intervention_date}
                     onChange={e => setField('intervention_date', e.target.value)} required />
            </div>
            <div style={{ flex: 1 }}>
              <label>Hora</label>
              <input type="time" value={form.intervention_time}
                     onChange={e => setField('intervention_time', e.target.value)} required />
            </div>
          </div>

          <label>Categoría</label>
          <select value={form.category}
                  onChange={e => setField('category', e.target.value)}>
            {CATEGORIES.map(c => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>

          <label>Descripción *</label>
          <textarea rows={2} value={form.description}
                    onChange={e => setField('description', e.target.value)}
                    placeholder="Se colocó curita en rodilla derecha" required />

          {form.category === 'medicamento_botiquin' && (
            <>
              <label>Producto</label>
              <input value={form.product_name}
                     onChange={e => setField('product_name', e.target.value)}
                     placeholder="Paracetamol, suero oral..." />
              <label>Dosis</label>
              <input value={form.dose}
                     onChange={e => setField('dose', e.target.value)}
                     placeholder="5 ml, 1 tableta..." />
            </>
          )}

          <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
            <input type="checkbox" checked={form.parents_notified}
                   onChange={e => setField('parents_notified', e.target.checked)} />
            Se avisó a los padres
          </label>

          <label>Notas</label>
          <textarea rows={2} value={form.notes}
                    onChange={e => setField('notes', e.target.value)} />

          <button type="submit" disabled={busy}>
            {busy ? 'Guardando...' : 'Registrar intervención'}
          </button>
        </form>
      )}

      {list.length > 0 && (
        <>
          <h4>Historial</h4>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Fecha</th><th>Categoría</th><th>Descripción</th>
                <th>Producto</th><th>Padres avisados</th>
              </tr>
            </thead>
            <tbody>
              {list.map(i => (
                <tr key={i.id}>
                  <td>{i.intervention_date?.slice(0,10)} {i.intervention_time}</td>
                  <td><small>{i.category}</small></td>
                  <td><small>{i.description}</small></td>
                  <td><small>{i.product_name || '—'} {i.dose ? `(${i.dose})` : ''}</small></td>
                  <td>
                    {i.parents_notified
                      ? <span className="badge badge-aprobada">Sí</span>
                      : <span className="badge">No</span>}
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