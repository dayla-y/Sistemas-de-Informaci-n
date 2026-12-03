import { useEffect, useState } from 'react';
import { api } from '../api';

export default function AdminJustifications() {
  const [filter, setFilter] = useState('pendiente');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [msg, setMsg] = useState({ id: null, type: '', text: '' });

  const load = () => {
    setLoading(true);
    setError('');
    api.justifications.list(filter ? { status: filter } : {})
      .then(({ justifications }) => setItems(justifications))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [filter]);

  const approve = async (id) => {
    if (!window.confirm('¿Aprobar este justificante? Consume uno del cupo anual.')) return;
    setBusyId(id);
    setMsg({ id: null, type: '', text: '' });
    try {
      await api.justifications.approve(id);
      setItems(prev => prev.filter(j => j.id !== id));
      setMsg({ id, type: 'ok', text: 'Aprobado' });
    } catch (e) {
      setMsg({ id, type: 'error', text: e.message });
    } finally {
      setBusyId(null);
    }
  };

  const reject = async (id) => {
    const reason = window.prompt('Motivo del rechazo:');
    if (!reason || !reason.trim()) return;
    setBusyId(id);
    try {
      await api.justifications.reject(id, { reason: reason.trim() });
      setItems(prev => prev.filter(j => j.id !== id));
      setMsg({ id, type: 'ok', text: 'Rechazado' });
    } catch (e) {
      setMsg({ id, type: 'error', text: e.message });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 1000 }}>
      <h2>Justificantes</h2>
      <div className="toolbar">
        <label>Estado:</label>
        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">Todos</option>
          <option value="pendiente">Pendientes</option>
          <option value="aprobada">Aprobados</option>
          <option value="rechazada">Rechazados</option>
        </select>
      </div>

      {loading && <p>Cargando...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && items.length === 0 && (
        <p style={{ color: '#888' }}>No hay justificantes para mostrar.</p>
      )}

      {!loading && items.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Menor</th><th>Fecha</th><th>Método</th>
              <th>Motivo</th><th>Estado</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {items.map(j => (
              <tr key={j.id}>
                <td>{j.last_name}, {j.first_name}</td>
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
                  {j.status === 'pendiente' ? (
                    <div className="actions">
                      <button className="btn-ok" disabled={busyId === j.id}
                              onClick={() => approve(j.id)}>Aprobar</button>
                      <button className="btn-danger" disabled={busyId === j.id}
                              onClick={() => reject(j.id)}>Rechazar</button>
                    </div>
                  ) : '—'}
                  {msg.id === j.id && (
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