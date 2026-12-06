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
export default function ClassroomMedications() {
  const { id } = useParams();
  const { user } = useAuth();
  const [date, setDate] = useState(todayISO());
  const [doses, setDoses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const canRegister = ['admin', 'enfermeria', 'cuidador'].includes(user?.role);

  const load = () => {
    setLoading(true);
    setError('');
    api.medications.dosesForClassroomDate(id, date)
      .then(({ doses }) => setDoses(doses))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [id, date]);

  const setStatus = async (doseId, status) => {
    setBusy(doseId);
    setMsg({ type: '', text: '' });
    try {
      await api.medications.updateDose(doseId, { status });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <p>Cargando pase de medicamentos...</p>;
  if (error) return <p className="error">{error}</p>;

  // Agrupar por menor
  const byChild = new Map();
  for (const d of doses) {
    if (!byChild.has(d.child_id)) {
      byChild.set(d.child_id, { name: `${d.last_name}, ${d.first_name}`, doses: [] });
    }
    byChild.get(d.child_id).doses.push(d);
  }

  return (
    <div className="card" style={{ maxWidth: 1000 }}>
      <h2>Pase de medicamentos</h2>
      <p><Link to={`/classrooms/${id}`}>← Volver al salón</Link></p>

      <div className="toolbar">
        <label>Fecha:</label>
        <input type="date" max={todayISO()} value={date}
               onChange={e => setDate(e.target.value)} />
      </div>

      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {doses.length === 0 && (
        <p style={{ color: '#888' }}>Sin dosis programadas para esta fecha.</p>
      )}

      {[...byChild.entries()].map(([childId, group]) => (
        <div key={childId} style={{ border: '1px solid #eee', borderRadius: 8, padding: '.75rem', marginTop: '.5rem' }}>
          <h4 style={{ margin: '0 0 .5rem' }}>{group.name}</h4>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Hora</th><th>Medicamento</th><th>Dosis</th>
                <th>Estado</th><th>Administró</th>
                {canRegister && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {group.doses.map(d => (
                <tr key={d.id}>
                  <td>{d.scheduled_time}</td>
                  <td>{d.medication_name}</td>
                  <td>
                    {d.dose_quantity
                      ? `${d.dose_quantity} ${d.dose_unit || ''}`
                      : d.dose}
                  </td>
                  <td>
                    <span className={`badge badge-${
                      d.status === 'administrada' ? 'aprobada' : 'pendiente'
                    }`}>{d.status}</span>
                  </td>
                  <td><small>{d.administered_at ? new Date(d.administered_at).toLocaleString('es-MX') : '—'}</small></td>
                  {canRegister && (
                    <td>
                      <div className="actions">
                        <button className="btn-ok" disabled={busy === d.id || d.status === 'administrada'}
                                onClick={() => setStatus(d.id, 'administrada')}>Sí</button>
                        <button disabled={busy === d.id || d.status === 'omitida'}
                                onClick={() => setStatus(d.id, 'omitida')}>No</button>
                        <button className="btn-danger" disabled={busy === d.id || d.status === 'rechazada'}
                                onClick={() => setStatus(d.id, 'rechazada')}>Rechazó</button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}