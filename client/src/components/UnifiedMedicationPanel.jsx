import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function todayISO() {
  const d = new Date();
  // Ajustamos al timezone local
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
const SOURCE_LABEL = { receta: 'Con receta', botiquin: 'Botiquín' };

const STATUS_BADGE = {
  pendiente:    'pendiente',
  administrada: 'aprobada',
  omitida:      'rechazada',
  rechazada:    'rechazada',
  aplicada:     'aprobada',
};

export default function UnifiedMedicationPanel({ childId }) {
  const { user } = useAuth();
  const [date, setDate] = useState(todayISO());
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busyId, setBusyId] = useState(null);

  const canRegister = ['admin', 'enfermeria', 'cuidador'].includes(user?.role);

  const load = () => {
    setLoading(true);
    api.medications.todayForChild(childId, date)
      .then(({ items }) => setItems(items))
      .catch(e => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false));
  };
  useEffect(load, [childId, date]);

  const registerDose = async (doseId, action) => {
    setBusyId(doseId);
    setMsg({ type: '', text: '' });
    try {
      await api.medications.registerUnified(childId, {
        source: 'receta', id: doseId, action,
      });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <p>Cargando medicamentos del día...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Medicamentos administrados hoy</h3>
      <p style={{ fontSize: '.85rem', color: '#666' }}>
        Vista unificada: <strong>con receta</strong> (dosis programadas) y <strong>sin receta</strong> (botiquín, curaciones).
      </p>

      <div className="toolbar">
        <label>Fecha:</label>
        <input type="date" max={todayISO()} value={date}
               onChange={e => setDate(e.target.value)} />
      </div>

      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {items.length === 0 && (
        <p style={{ color: '#888' }}>Sin medicamentos ni intervenciones registradas para esta fecha.</p>
      )}

      {items.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Hora</th>
              <th>Origen</th>
              <th>Producto</th>
              <th>Dosis</th>
              <th>Estado</th>
              <th>Quién</th>
              {canRegister && <th>Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {items.map(it => (
              <tr key={`${it.source}-${it.id}`}>
                <td>{it.scheduled_time || '—'}</td>
                <td><small>{SOURCE_LABEL[it.source]}</small></td>
                <td>{it.name}</td>
                <td>{it.dose_display}</td>
                <td>
                  <span className={`badge badge-${STATUS_BADGE[it.status] || 'pendiente'}`}>
                    {it.status}
                  </span>
                </td>
                <td>
                  <small>
                    {it.administered_by_name || '—'}
                    {it.administered_at
                      ? ` · ${new Date(it.administered_at).toLocaleTimeString('es-MX')}`
                      : ''}
                  </small>
                </td>
                {canRegister && (
                  <td>
                    {it.source === 'receta' && it.status === 'pendiente' ? (
                      <div className="actions">
                        <button className="btn-ok" disabled={busyId === it.id}
                                onClick={() => registerDose(it.id, 'administrada')}>
                          Sí
                        </button>
                        <button disabled={busyId === it.id}
                                onClick={() => registerDose(it.id, 'omitida')}>
                          No
                        </button>
                        <button className="btn-danger" disabled={busyId === it.id}
                                onClick={() => registerDose(it.id, 'rechazada')}>
                          Rechazó
                        </button>
                      </div>
                    ) : (
                      <small>—</small>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}