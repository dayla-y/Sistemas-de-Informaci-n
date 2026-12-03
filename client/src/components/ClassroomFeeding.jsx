import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function todayISO() { return new Date().toISOString().slice(0, 10); }

export default function ClassroomFeeding({ classroomId, students = [] }) {
  const { user } = useAuth();
  const [date, setDate] = useState(todayISO());
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState({ id: null, type: '', text: '' });

  const canRegister = ['admin', 'enfermeria', 'cuidador'].includes(user?.role);

  const load = () => {
    setLoading(true);
    setError('');
    api.feeding.listClassroomMeals(classroomId, date)
      .then(({ records }) => setRecords(records))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [classroomId, date]);

  const recordMap = new Map(records.map(r => [`${r.child_id}-${r.meal_schedule_id}`, r]));

  // Para simplificar, cada menor se marca contra la primera comida programada del día
  // (el cuidador puede registrar individualmente desde el detalle del niño para más control)
  const quickRegister = async (childId, mealScheduleId, patch) => {
    if (!canRegister) return;
    setBusy(childId);
    setMsg({ id: null, type: '', text: '' });
    try {
      await api.feeding.registerMeal(childId, {
        meal_schedule_id: mealScheduleId,
        meal_date: date,
        ate: true, ate_full: true,
        ...patch,
      });
      load();
    } catch (e) {
      setMsg({ id: childId, type: 'error', text: e.message });
    } finally {
      setBusy(null);
    }
  };
  

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Alimentación del salón</h3>
      <div className="toolbar">
        <label>Fecha:</label>
        <input type="date" max={todayISO()} value={date}
               onChange={e => setDate(e.target.value)} />
      </div>

      {loading && <p>Cargando...</p>}
      {error && <p className="error">{error}</p>}
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {!loading && students.length === 0 && (
        <p style={{ color: '#888' }}>Sin menores en este salón.</p>
      )}

      {!loading && students.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Menor</th><th>Registros del día</th>
              {canRegister && <th>Acciones rápidas</th>}
            </tr>
          </thead>
          <tbody>
            {students.map(s => {
              const childRecords = records.filter(r => r.child_id === s.child_id);
              return (
                <tr key={s.child_id}>
                  <td>{s.last_name}, {s.first_name}</td>
                  <td>
                    {childRecords.length === 0
                      ? <span className="badge">Sin registrar</span>
                      : childRecords.map(r => (
                          <div key={r.id} style={{ fontSize: '.8rem' }}>
                            <strong>{r.meal_name}:</strong>{' '}
                            {r.ate ? 'comió' : 'no comió'}
                            {r.ate_full ? '' : ' (no terminó)'}
                            {r.asked_extra && (r.extra_served ? ' · extra' : ' · pidió extra')}
                          </div>
                        ))}
                  </td>
                  {canRegister && (
                    <td>
                      <div className="actions" style={{ flexWrap: 'wrap' }}>
                        <button className="btn-ok" disabled={busy === s.child_id}
                                onClick={() => quickRegister(s.child_id, null, { ate: true, ate_full: true })}>
                          Comió
                        </button>
                        <button disabled={busy === s.child_id}
                                onClick={() => quickRegister(s.child_id, null, { ate: false, ate_full: false })}>
                          No comió
                        </button>
                        <button className="btn-danger" disabled={busy === s.child_id}
                                onClick={() => quickRegister(s.child_id, null, { asked_extra: true, extra_served: true, extra_quantity: 1 })}>
                          + Ración
                        </button>
                      </div>
                      {msg.id === s.child_id && (
                        <div className={msg.type} style={{ fontSize: '.8rem' }}>{msg.text}</div>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <p style={{ fontSize: '.8rem', color: '#888' }}>
        Para registro detallado por comida (desayuno/colación/comida), usa el detalle del niño.
      </p>
    </div>
  );
}