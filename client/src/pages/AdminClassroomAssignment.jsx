import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function AdminClassroomAssignment() {
  const [children, setChildren] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState({ search: '', onlyUnassigned: false });
  const [busyId, setBusyId] = useState(null);
  const [msg, setMsg] = useState({ id: null, type: '', text: '' });

  const load = () => {
    setLoading(true);
    Promise.all([
      api.classrooms.childrenAssignment(),
      api.classrooms.list(),
    ])
      .then(([ch, cl]) => {
        setChildren(ch.children);
        setClassrooms(cl.classrooms);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const filtered = useMemo(() => {
    const s = filter.search.trim().toLowerCase();
    return children.filter(c => {
      if (filter.onlyUnassigned && c.classroom_id) return false;
      if (!s) return true;
      return `${c.first_name} ${c.last_name}`.toLowerCase().includes(s);
    });
  }, [children, filter]);

  const assign = async (child, classroomId) => {
    if (!classroomId) return;
    setBusyId(child.id);
    setMsg({ id: null, type: '', text: '' });
    try {
      const { message } = await api.classrooms.assignStudent(Number(classroomId), child.id);
      setMsg({ id: child.id, type: 'ok', text: message });
      load();
    } catch (e) {
      setMsg({ id: child.id, type: 'error', text: e.message });
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <p>Cargando asignaciones...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div className="card" style={{ maxWidth: 1000 }}>
      <h2>Asignación de menores a salones</h2>
      <p style={{ fontSize: '.85rem', color: '#666' }}>
        Asigna o cambia el salón de cada menor. Solo se muestran menores activos.
        Los cambios quedan registrados en el historial del salón.
      </p>

      <div className="toolbar">
        <input
          placeholder="Buscar por nombre..."
          value={filter.search}
          onChange={e => setFilter({ ...filter, search: e.target.value })}
        />
        <label style={{ display: 'flex', gap: '.35rem', alignItems: 'center' }}>
          <input
            type="checkbox"
            checked={filter.onlyUnassigned}
            onChange={e => setFilter({ ...filter, onlyUnassigned: e.target.checked })}
          />
          Solo sin salón
        </label>
      </div>

      <table className="admin-table">
        <thead>
          <tr>
            <th>Menor</th>
            <th>Nacimiento</th>
            <th>Estado</th>
            <th>Salón actual</th>
            <th>Asignar / cambiar a</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map(c => (
            <tr key={c.id}>
              <td>
                <Link to={`/app/children/${c.id}`} style={{ color: '#2563eb' }}>
                  {c.last_name}, {c.first_name}
                </Link>
              </td>
              <td>{c.birth_date?.slice(0, 10)}</td>
              <td><span className={`badge badge-${c.status}`}>{c.status}</span></td>
              <td>
                {c.classroom_id
                  ? <><strong>{c.classroom_code}</strong> <small>{c.classroom_name}</small></>
                  : <em>Sin salón</em>}
              </td>
              <td>
                <select
                  disabled={busyId === c.id || c.status === 'baja'}
                  value={c.classroom_id || ''}
                  onChange={e => assign(c, e.target.value)}
                >
                  <option value="">— Selecciona salón —</option>
                  {classrooms.map(cl => (
                    <option key={cl.id} value={cl.id}>
                      {cl.code} — {cl.name} ({cl.enrolled_count}/{cl.capacity})
                    </option>
                  ))}
                </select>
                {msg.id === c.id && (
                  <div className={msg.type} style={{ fontSize: '.8rem' }}>{msg.text}</div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {filtered.length === 0 && <p style={{ color: '#888' }}>No hay menores que coincidan.</p>}
    </div>
  );
}