import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const ROLES = ['admin', 'enfermeria', 'cuidador', 'usuario_normal'];

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [msg, setMsg] = useState({ id: null, type: '', text: '' });

  useEffect(() => {
    api.users.list()
      .then(({ users }) => setUsers(users))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = async (id, role) => {
    setSavingId(id);
    setMsg({ id: null, type: '', text: '' });
    try {
      await api.users.updateRole(id, role);
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role } : u)));
      setMsg({ id, type: 'ok', text: 'Rol actualizado' });
    } catch (e) {
      setMsg({ id, type: 'error', text: e.message });
    } finally {
      setSavingId(null);
    }
  };

  if (loading) return <p>Cargando usuarios...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div className="card" style={{ maxWidth: 720 }}>
      <h2>Usuarios y roles</h2>
      <p style={{ fontSize: '.85rem', color: '#666' }}>
        Cambia el rol de cada usuario. El cambio aplicará en su próximo login.
      </p>

      <table className="admin-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Nombre</th>
            <th>Email</th>
            <th>Rol</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.id}</td>
              <td>{u.name}{u.id === me?.id && <span className="badge">tú</span>}</td>
              <td>{u.email}</td>
              <td>
                <select
                  value={u.role}
                  disabled={savingId === u.id || u.id === me?.id}
                  onChange={(e) => handleChange(u.id, e.target.value)}
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                {msg.id === u.id && (
                  <span className={msg.type} style={{ marginLeft: 8, fontSize: '.8rem' }}>
                    {msg.text}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}