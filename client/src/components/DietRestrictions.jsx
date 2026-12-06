import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function todayISO() {
  const d = new Date();
  // Ajustamos al timezone local
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
const EMPTY = {
  restriction_type: '', description: '', substitute: '',
  prescription_ref: '', prescription_date: todayISO(),
  valid_from: todayISO(), valid_to: '',
};

export default function DietRestrictions({ childId }) {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const canEdit = ['admin', 'enfermeria'].includes(user?.role);

  const load = () => {
    api.feeding.restrictions.list(childId)
      .then(({ restrictions }) => setList(restrictions))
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
      await api.feeding.restrictions.create(childId, form);
      setMsg({ type: 'ok', text: 'Restricción registrada con receta' });
      setForm(EMPTY);
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const deactivate = async (id) => {
    if (!window.confirm('¿Desactivar esta restricción?')) return;
    try {
      await api.feeding.restrictions.deactivate(childId, id);
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    }
  };

  if (loading) return <p>Cargando restricciones...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Restricciones alimenticias</h3>
      <p style={{ fontSize: '.85rem', color: '#666' }}>
        Solo se registran con <strong>receta médica vigente</strong> y periodo indicado.
      </p>
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {list.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Tipo</th><th>Descripción</th><th>Sustituto</th>
              <th>Receta</th><th>Vigencia</th><th>Activa</th><th></th>
            </tr>
          </thead>
          <tbody>
            {list.map(r => {
              const vigente = r.is_active &&
                new Date(r.valid_from) <= new Date() &&
                new Date(r.valid_to) >= new Date();
              return (
                <tr key={r.id}>
                  <td>{r.restriction_type}</td>
                  <td><small>{r.description}</small></td>
                  <td><small>{r.substitute || '—'}</small></td>
                  <td><small>{r.prescription_ref} ({r.prescription_date?.slice(0,10)})</small></td>
                  <td>
                    <small>
                      {r.valid_from?.slice(0,10)} → {r.valid_to?.slice(0,10)}
                    </small>
                  </td>
                  <td>
                    {vigente
                      ? <span className="badge badge-aprobada">Vigente</span>
                      : <span className="badge badge-rechazada">Inactiva / vencida</span>}
                  </td>
                  <td>
                    {canEdit && r.is_active && (
                      <button className="btn-danger" onClick={() => deactivate(r.id)}>
                        Desactivar
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {canEdit && (
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '.5rem', marginTop: '.75rem' }}>
          <h4>Registrar nueva restricción</h4>
          <input placeholder="Tipo (ej. lactosa) *" value={form.restriction_type}
                 onChange={e => setField('restriction_type', e.target.value)} required />
          <textarea placeholder="Descripción *" rows={2} value={form.description}
                    onChange={e => setField('description', e.target.value)} required />
          <input placeholder="Sustituto (ej. leche deslactosada)" value={form.substitute}
                 onChange={e => setField('substitute', e.target.value)} />

          <h5>Receta médica (obligatoria)</h5>
          <input placeholder="Folio / referencia *" value={form.prescription_ref}
                 onChange={e => setField('prescription_ref', e.target.value)} required />
          <label>Fecha de la receta</label>
          <input type="date" value={form.prescription_date}
                 onChange={e => setField('prescription_date', e.target.value)} required />
          <div style={{ display: 'flex', gap: '.5rem' }}>
            <div style={{ flex: 1 }}>
              <label>Válida desde</label>
              <input type="date" value={form.valid_from}
                     onChange={e => setField('valid_from', e.target.value)} required />
            </div>
            <div style={{ flex: 1 }}>
              <label>Válida hasta</label>
              <input type="date" value={form.valid_to}
                     onChange={e => setField('valid_to', e.target.value)} required />
            </div>
          </div>
          <button type="submit" disabled={busy}>
            {busy ? 'Guardando...' : 'Registrar restricción'}
          </button>
        </form>
      )}
    </div>
  );
}