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
  restricted_person_name: '', restricted_person_id: '', relationship: '',
  order_number: '', order_issued_by: '', order_date: todayISO(),
  valid_from: todayISO(), valid_to: '', notes: '',
};

export default function RestrainingOrders({ childId }) {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(EMPTY);

  // Solo admin puede crear/desactivar; todos ven
  const canEdit = user?.role === 'admin';

  const load = () => {
    api.pickup.restrainingOrders.list(childId)
      .then(({ restrainingOrders }) => setList(restrainingOrders))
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
      await api.pickup.restrainingOrders.create(childId, form);
      setMsg({ type: 'ok', text: 'Restricción registrada' });
      setForm(EMPTY);
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const deactivate = async (id) => {
    if (!window.confirm('¿Desactivar esta restricción de acercamiento?')) return;
    try {
      await api.pickup.restrainingOrders.deactivate(childId, id);
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    }
  };

  if (loading) return <p>Cargando restricciones...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Restricciones de acercamiento</h3>
      <p style={{ fontSize: '.85rem', color: '#666' }}>
        Si una persona tiene una orden legal de no acercarse al menor,
        <strong> no podrá recogerlo</strong> aunque aparezca en la lista de autorizados.
      </p>
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {list.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Persona</th><th>Parentesco</th><th>Orden</th>
              <th>Autoridad</th><th>Vigencia</th><th></th>
            </tr>
          </thead>
          <tbody>
            {list.map(r => {
              const vigente =
                r.is_active &&
                new Date(r.valid_from) <= new Date() &&
                (!r.valid_to || new Date(r.valid_to) >= new Date());
              return (
                <tr key={r.id}>
                  <td>
                    {r.restricted_person_name}
                    {r.restricted_person_id && <div><small>ID: {r.restricted_person_id}</small></div>}
                  </td>
                  <td><small>{r.relationship || '—'}</small></td>
                  <td><small>{r.order_number}</small></td>
                  <td><small>{r.order_issued_by}</small></td>
                  <td>
                    <small>
                      {r.valid_from?.slice(0,10)} → {r.valid_to?.slice(0,10) || 'indefinida'}
                    </small>
                    <div>
                      {vigente
                        ? <span className="badge badge-rechazada">Vigente</span>
                        : <span className="badge">Inactiva</span>}
                    </div>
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
          <input placeholder="Nombre de la persona restringida *" value={form.restricted_person_name}
                 onChange={e => setField('restricted_person_name', e.target.value)} required />
          <input placeholder="Identificación (opcional)" value={form.restricted_person_id}
                 onChange={e => setField('restricted_person_id', e.target.value)} />
          <input placeholder="Parentesco (ej. padre, tío)" value={form.relationship}
                 onChange={e => setField('relationship', e.target.value)} />

          <h5>Orden legal</h5>
          <input placeholder="Folio de la orden *" value={form.order_number}
                 onChange={e => setField('order_number', e.target.value)} required />
          <input placeholder="Autoridad que la emitió *" value={form.order_issued_by}
                 onChange={e => setField('order_issued_by', e.target.value)} required />
          <label>Fecha de la orden</label>
          <input type="date" value={form.order_date}
                 onChange={e => setField('order_date', e.target.value)} required />

          <div style={{ display: 'flex', gap: '.5rem' }}>
            <div style={{ flex: 1 }}>
              <label>Válida desde *</label>
              <input type="date" value={form.valid_from}
                     onChange={e => setField('valid_from', e.target.value)} required />
            </div>
            <div style={{ flex: 1 }}>
              <label>Válida hasta (opcional)</label>
              <input type="date" value={form.valid_to}
                     onChange={e => setField('valid_to', e.target.value)} />
            </div>
          </div>

          <label>Notas</label>
          <textarea rows={2} value={form.notes}
                    onChange={e => setField('notes', e.target.value)} />

          <button type="submit" disabled={busy}>
            {busy ? 'Guardando...' : 'Registrar restricción'}
          </button>
        </form>
      )}
    </div>
  );
}