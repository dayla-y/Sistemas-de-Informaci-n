import { useEffect, useState } from 'react';
import { api } from '../api';
import { Link } from 'react-router-dom'; 

function formatDate(str) {
  if (!str) return '—';
  return new Date(str).toLocaleDateString('es-MX', {
    year: 'numeric', month: 'short', day: '2-digit',
  });
}

const STATUS_LABELS = {
  activo: 'Activo',
  baja: 'Baja',
};

export default function ChildrenList() {
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [msg, setMsg] = useState({ id: null, type: '', text: '' });

  const load = () => {
    setLoading(true);
    setError('');
    api.children.list()
      .then(({ children }) => setChildren(children))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleDischarge = async (id) => {
    const reason = window.prompt('Motivo de baja:');
    if (!reason || !reason.trim()) return;
    setBusyId(id);
    setMsg({ id: null, type: '', text: '' });
    try {
      await api.children.remove(id, { reason: reason.trim() });
      setChildren((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: 'baja' } : c))
      );
      setMsg({ id, type: 'ok', text: 'Baja registrada' });
    } catch (e) {
      setMsg({ id, type: 'error', text: e.message });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 900 }}>
      <h2>Niños inscritos</h2>

      {loading && <p>Cargando...</p>}
      {error && <p className="error">{error}</p>}

      {!loading && !error && children.length === 0 && (
        <p style={{ color: '#888' }}>Aún no hay niños inscritos.</p>
      )}

      {!loading && children.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Nacimiento</th>
              <th>Género</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {children.map((c) => (
              <tr key={c.id}>
            <td>
                <Link to={`/app/children/${c.id}`} style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 'bold' }}>
                  {c.last_name}, {c.first_name}
                </Link>
            </td>
            <td>{formatDate(c.birth_date)}</td>
            <td>{c.gender === 'M' ? 'Masculino' : 'Femenino'}</td>
            <td>
                  {c.status !== 'baja' && (
                    <button
                      assName="btn-danger"
                      disabled={busyId === c.id}
                      onClick={() => handleDischarge(c.id)}
                    >
                      Dar de baja
                    </button>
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