import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const STATUS_OPTIONS = [
  { value: 'presente',               label: 'Presente' },
  { value: 'ausente_justificado',    label: 'Ausencia justificada' },
  { value: 'ausente_injustificado',  label: 'Ausencia injustificada' },
  { value: 'retardo',                label: 'Retardo' },
  { value: 'salida_tarde',           label: 'Salida tarde' },
];

function todayISO() {
  const d = new Date();
  // Ajustamos al timezone local
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
export default function ClassroomAttendance() {
  const { id } = useParams();
  const { user } = useAuth();
  const [date, setDate] = useState(todayISO());
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState({}); // child_id → attendance row
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [msg, setMsg] = useState({ id: null, type: '', text: '' });

  const canRegister = ['admin', 'enfermeria', 'cuidador'].includes(user?.role);

  const load = () => {
    setLoading(true);
    setError('');
    Promise.all([
      api.classrooms.students(id),
      api.attendance.listForClassroom(id, date),
    ])
      .then(([st, at]) => {
        setStudents(st.students);
        const map = {};
        at.attendance.forEach(a => { map[a.child_id] = a; });
        setRecords(map);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [id, date]);

  const mark = async (childId, status) => {
    if (!canRegister) return;
    setBusyId(childId);
    setMsg({ id: null, type: '', text: '' });
    try {
      const res = await api.attendance.upsert(childId, {
        attendance_date: date,
        status,
        notified_in_advance: false,
      });
      setRecords(prev => ({
        ...prev,
        [childId]: { ...(prev[childId] || {}), status, attendance_date: date },
      }));
      if (res.requiresAuthorityReport) {
        setMsg({ id: childId, type: 'error', text: '⚠️ Requiere reporte a autoridad' });
      }
    } catch (e) {
      setMsg({ id: childId, type: 'error', text: e.message });
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <p>Cargando pase de lista...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div className="card" style={{ maxWidth: 1000 }}>
      <h2>Pase de lista</h2>
      <p><Link to={`/classrooms/${id}`}>← Volver al salón</Link></p>

      <div className="toolbar">
        <label>Fecha:</label>
        <input type="date" max={todayISO()} value={date}
               onChange={e => setDate(e.target.value)} />
      </div>

      {students.length === 0 && <p style={{ color: '#888' }}>Sin menores en este salón.</p>}

      {students.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Menor</th>
              <th>Estado del día</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {students.map(s => {
              const rec = records[s.child_id];
              return (
                <tr key={s.child_id}>
                  <td>{s.last_name}, {s.first_name}</td>
                  <td>
                    {rec
                      ? <span className={`badge badge-${rec.status === 'presente' ? 'aprobada' : 'rechazada'}`}>
                          {rec.status}
                        </span>
                      : <span className="badge">Sin registrar</span>}
                  </td>
                  <td>
                    {canRegister && (
                      <div className="actions" style={{ flexWrap: 'wrap' }}>
                        {STATUS_OPTIONS.map(o => (
                          <button
                            key={o.value}
                            disabled={busyId === s.child_id || rec?.status === o.value}
                            onClick={() => mark(s.child_id, o.value)}
                            className={o.value === 'presente' ? 'btn-ok' : ''}
                            style={{ fontSize: '.75rem' }}
                          >
                            {o.label}
                          </button>
                        ))}
                      </div>
                    )}
                    {msg.id === s.child_id && (
                      <div className={msg.type} style={{ fontSize: '.8rem' }}>{msg.text}</div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}