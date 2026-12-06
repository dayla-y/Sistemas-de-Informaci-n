import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function todayISO() {
  const d = new Date();
  // Ajustamos al timezone local
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
const SOURCE_LABEL = { receta: 'Receta', botiquin: 'Botiquín' };
const STATUS_BADGE = {
  pendiente: 'pendiente', administrada: 'aprobada',
  omitida: 'rechazada', rechazada: 'rechazada', aplicada: 'aprobada',
};

export default function ClassroomMedicationBoard() {
  const { id } = useParams();
  const { user } = useAuth();
  const [date, setDate] = useState(todayISO());
  const [classroom, setClassroom] = useState(null);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyKey, setBusyKey] = useState(null);
  const [msg, setMsg] = useState({ key: null, type: '', text: '' });

  const canRegister = ['admin', 'enfermeria', 'cuidador'].includes(user?.role);

  const load = () => {
    setLoading(true);
    setError('');
    api.medications.todayForClassroom(id, date)
      .then(({ classroom, groups }) => {
        setClassroom(classroom);
        setGroups(groups);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [id, date]);

  const registerDose = async (childId, doseId, action) => {
    const key = `${childId}-${doseId}`;
    setBusyKey(key);
    setMsg({ key: null, type: '', text: '' });
    try {
      await api.medications.registerUnified(childId, {
        source: 'receta', id: doseId, action,
      });
      load();
    } catch (e) {
      setMsg({ key, type: 'error', text: e.message });
    } finally {
      setBusyKey(null);
    }
  };

  if (loading) return <p>Cargando pase de medicamentos...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div className="card" style={{ maxWidth: 1000 }}>
      <h2>Pase de medicamentos {classroom ? `— ${classroom.code}` : ''}</h2>
      <p><Link to={`/classrooms/${id}`}>← Volver al salón</Link></p>

      <div className="toolbar">
        <label>Fecha:</label>
        <input type="date" max={todayISO()} value={date}
               onChange={e => setDate(e.target.value)} />
      </div>

      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {groups.length === 0 && (
        <p style={{ color: '#888' }}>Sin medicamentos ni intervenciones para esta fecha.</p>
      )}

      {groups.map(g => (
        <div key={g.child_id} style={{
          border: '1px solid #eee', borderRadius: 8,
          padding: '.75rem', marginTop: '.5rem',
        }}>
          <h4 style={{ margin: '0 0 .5rem' }}>{g.last_name}, {g.first_name}</h4>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Hora</th><th>Origen</th><th>Producto</th><th>Dosis</th>
                <th>Estado</th>
                {canRegister && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {g.items.map(it => {
                const key = `${g.child_id}-${it.id}-${it.source}`;
                return (
                  <tr key={key}>
                    <td>{it.scheduled_time || '—'}</td>
                    <td><small>{SOURCE_LABEL[it.source]}</small></td>
                    <td>{it.name}</td>
                    <td>{it.dose_display}</td>
                    <td>
                      <span className={`badge badge-${STATUS_BADGE[it.status] || 'pendiente'}`}>
                        {it.status}
                      </span>
                    </td>
                    {canRegister && (
                      <td>
                        {it.source === 'receta' && it.status === 'pendiente' ? (
                          <div className="actions">
                            <button className="btn-ok" disabled={busyKey === key}
                                    onClick={() => registerDose(g.child_id, it.id, 'administrada')}>
                              Sí
                            </button>
                            <button disabled={busyKey === key}
                                    onClick={() => registerDose(g.child_id, it.id, 'omitida')}>
                              No
                            </button>
                            <button className="btn-danger" disabled={busyKey === key}
                                    onClick={() => registerDose(g.child_id, it.id, 'rechazada')}>
                              Rechazó
                            </button>
                          </div>
                        ) : (
                          <small>—</small>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}