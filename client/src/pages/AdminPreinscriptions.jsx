import { useEffect, useState } from 'react';
import { api } from '../api';

const STATUS_LABELS = {
  pendiente: 'Pendiente',
  aprobada: 'Aprobada',
  rechazada: 'Rechazada',
};

function formatDate(str) {
  if (!str) return '—';
  const d = new Date(str);
  return d.toLocaleDateString('es-MX', { year: 'numeric', month: 'short', day: '2-digit' });
}

export default function AdminPreinscriptions() {
  const [filter, setFilter] = useState('pendiente');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [msg, setMsg] = useState({ id: null, type: '', text: '' });

  const load = (status) => {
    setLoading(true);
    setError('');
    api.preinscriptions.list(status)
      .then(({ preinscriptions }) => setItems(preinscriptions))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(filter); }, [filter]);

  const handleApprove = async (id) => {
    if (!window.confirm('¿Aprobar esta preinscripción y dar de alta al niño?')) return;
    setBusyId(id);
    setMsg({ id: null, type: '', text: '' });
    try {
      await api.preinscriptions.approve(id);
      setItems((prev) => prev.filter((p) => p.id !== id));
      setMsg({ id, type: 'ok', text: 'Aprobada y niño dado de alta' });
    } catch (e) {
      setMsg({ id, type: 'error', text: e.message });
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (id) => {
    const reason = window.prompt('Motivo del rechazo:');
    if (!reason || !reason.trim()) return;
    setBusyId(id);
    setMsg({ id: null, type: '', text: '' });
    try {
      await api.preinscriptions.reject(id, reason.trim());
      setItems((prev) => prev.filter((p) => p.id !== id));
      setMsg({ id, type: 'ok', text: 'Rechazada' });
    } catch (e) {
      setMsg({ id, type: 'error', text: e.message });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 900 }}>
      <h2>Preinscripciones</h2>

      <div className="toolbar">
        <label>Estado:</label>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Todas</option>
          <option value="pendiente">Pendientes</option>
          <option value="aprobada">Aprobadas</option>
          <option value="rechazada">Rechazadas</option>
        </select>
      </div>

      {loading && <p>Cargando...</p>}
      {error && <p className="error">{error}</p>}

      {!loading && !error && items.length === 0 && (
        <p style={{ color: '#888' }}>No hay preinscripciones para mostrar.</p>
      )}

      {!loading && items.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Niño</th>
              <th>Nacimiento</th>
              <th>Tutor</th>
              <th>Contacto</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td>{p.first_name} {p.last_name}<br /><small>Género: {p.gender}</small></td>
                <td>{formatDate(p.birth_date)}</td>
                <td>{p.guardian_name}</td>
                <td>
                  {p.guardian_phone}<br />
                  <small>{p.guardian_email || '—'}</small>
                </td>
                <td>
                  <span className={`badge badge-${p.status}`}>
                    {STATUS_LABELS[p.status] || p.status}
                  </span>
                  {p.status === 'rechazada' && p.rejection_reason && (
                    <div><small>Motivo: {p.rejection_reason}</small></div>
                  )}
                </td>
                <td>
                  {p.status === 'pendiente' ? (
                    <div className="actions">
                      <button
                        className="btn-ok"
                        disabled={busyId === p.id}
                        onClick={() => handleApprove(p.id)}
                      >
                        Aprobar
                      </button>
                      <button
                        className="btn-danger"
                        disabled={busyId === p.id}
                        onClick={() => handleReject(p.id)}
                      >
                        Rechazar
                      </button>
                    </div>
                  ) : '—'}
                  {msg.id === p.id && (
                    <div className={msg.type} style={{ fontSize: '.8rem' }}>
                      {msg.text}
                    </div>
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