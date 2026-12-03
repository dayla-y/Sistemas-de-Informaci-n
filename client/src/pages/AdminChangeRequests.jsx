import { useEffect, useState } from 'react';
import { api } from '../api';

export default function AdminChangeRequests() {
  const [filter, setFilter] = useState('pendiente');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [msg, setMsg] = useState({ id: null, type: '', text: '' });

  const load = () => {
    setLoading(true);
    setError('');
    api.classroomChangeRequests.list(filter ? { status: filter } : {})
      .then(({ requests }) => setItems(requests))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [filter]);

  const approve = async (id) => {
    if (!window.confirm('¿Aprobar el cambio de salón? El menor se moverá automáticamente.')) return;
    setBusyId(id);
    setMsg({ id: null, type: '', text: '' });
    try {
      await api.classroomChangeRequests.approve(id);
      setItems(prev => prev.filter(r => r.id !== id));
      setMsg({ id, type: 'ok', text: 'Aprobada y menor reasignado' });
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
    setMsg({ id: null, type: '', text: '' });
    try {
      await api.classroomChangeRequests.reject(id, reason.trim());
      setItems(prev => prev.filter(r => r.id !== id));
      setMsg({ id, type: 'ok', text: 'Rechazada' });
    } catch (e) {
      setMsg({ id, type: 'error', text: e.message });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 1000 }}>
      <h2>Solicitudes de cambio de salón</h2>

      <div className="toolbar">
        <label>Estado:</label>
        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">Todas</option>
          <option value="pendiente">Pendientes</option>
          <option value="aprobada">Aprobadas</option>
          <option value="rechazada">Rechazadas</option>
        </select>
      </div>

      {loading && <p>Cargando...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && items.length === 0 && (
        <p style={{ color: '#888' }}>No hay solicitudes para mostrar.</p>
      )}

      {!loading && items.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Menor</th>
              <th>De</th>
              <th>A</th>
              <th>Motivo</th>
              <th>Solicitó</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {items.map(r => (
              <tr key={r.id}>
                <td>{r.last_name}, {r.first_name}</td>
                <td>{r.from_code ? `${r.from_code} — ${r.from_name}` : <em>Sin salón</em>}</td>
                <td>{r.to_code} — {r.to_name}</td>
                <td><small>{r.reason}</small></td>
                <td><small>{r.requester_name}</small></td>
                <td>
                  <span className={`badge badge-${r.status}`}>{r.status}</span>
                  {r.status === 'rechazada' && r.rejection_reason && (
                    <div><small>Motivo: {r.rejection_reason}</small></div>
                  )}
                </td>
                <td>
                  {r.status === 'pendiente' ? (
                    <div className="actions">
                      <button className="btn-ok" disabled={busyId === r.id} onClick={() => approve(r.id)}>
                        Aprobar
                      </button>
                      <button className="btn-danger" disabled={busyId === r.id} onClick={() => reject(r.id)}>
                        Rechazar
                      </button>
                    </div>
                  ) : '—'}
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