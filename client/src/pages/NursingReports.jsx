import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function NursingReports() {
  const { user } = useAuth();
  const [filter, setFilter] = useState('pendiente');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [msg, setMsg] = useState({ id: null, type: '', text: '' });

  const canAttend = ['admin', 'enfermeria'].includes(user?.role);

  const load = () => {
    setLoading(true);
    setError('');
    api.nursingReports.list(filter ? { status: filter } : {})
      .then(({ reports }) => setItems(reports))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [filter]);

  const attend = async (id, body) => {
    setBusyId(id);
    setMsg({ id: null, type: '', text: '' });
    try {
      await api.nursingReports.attend(id, body);
      setItems(prev => prev.filter(r => r.id !== id));
      setMsg({ id, type: 'ok', text: 'Reporte atendido' });
    } catch (e) {
      setMsg({ id, type: 'error', text: e.message });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 1000 }}>
      <h2>Reportes a enfermería</h2>

      <div className="toolbar">
        <label>Estado:</label>
        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">Todos</option>
          <option value="pendiente">Pendientes</option>
          <option value="atendido">Atendidos</option>
          <option value="derivado_a_padres">Derivados a padres</option>
        </select>
      </div>

      {loading && <p>Cargando...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && items.length === 0 && (
        <p style={{ color: '#888' }}>No hay reportes para mostrar.</p>
      )}

      {!loading && items.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Menor</th><th>Origen</th><th>Síntomas</th>
              <th>Severidad</th><th>Estado</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {items.map(r => (
              <tr key={r.id}>
                <td>{r.last_name}, {r.first_name}</td>
                <td><small>{r.source}</small></td>
                <td><small>{r.symptoms}</small></td>
                <td>
                  <span className={`badge badge-${
                    r.severity === 'grave' ? 'rechazada'
                    : r.severity === 'moderada' ? 'pendiente'
                    : 'aprobada'
                  }`}>{r.severity}</span>
                </td>
                <td>
                  <span className={`badge badge-${r.status}`}>{r.status}</span>
                  {r.parents_pickup_required && (
                    <div><small>Padres deben recoger</small></div>
                  )}
                </td>
                <td>
                  {canAttend && r.status === 'pendiente' && (
                    <div className="actions" style={{ flexWrap: 'wrap' }}>
                      <button className="btn-ok" disabled={busyId === r.id}
                              onClick={() => attend(r.id, {
                                attention_notes: 'Atendido en enfermería',
                                parents_notified: false,
                              })}>
                        Atendido
                      </button>
                      <button className="btn-danger" disabled={busyId === r.id}
                              onClick={() => attend(r.id, {
                                attention_notes: 'Se solicita que los padres recojan al menor',
                                parents_notified: true,
                                parents_pickup_required: true,
                              })}>
                        Derivar a padres
                      </button>
                    </div>
                  )}
                  {msg.id === r.id && (
                    <div className={msg.type} style={{ fontSize: '.8rem' }}>{msg.text}</div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}