import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function todayISO() {
  const d = new Date();
  // Ajustamos al timezone local
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
export default function ClassroomFeeding({ classroomId, students = [] }) {
  const { user } = useAuth();
  const [date, setDate] = useState(todayISO());
  const [schedules, setSchedules] = useState([]);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState({ id: null, type: '', text: '' });

  const canRegister = ['admin', 'cuidador'].includes(user?.role);

  // 1. Cargar los horarios del salón y los registros de hoy
  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [schedRes, recRes] = await Promise.all([
        api.feeding.classroomSchedules(classroomId),
        api.feeding.listClassroomMeals(classroomId, date)
      ]);
      
      setSchedules(schedRes.schedules);
      setRecords(recRes.records || []);

      // Si hay horarios y no hay uno seleccionado, seleccionamos el primero por defecto
      if (schedRes.schedules.length > 0 && !selectedSchedule) {
        setSelectedSchedule(schedRes.schedules[0].id);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [classroomId, date]);

  // 2. Función para guardar la acción rápida
  const quickRegister = async (childId, patch) => {
    if (!canRegister || !selectedSchedule) return;
    
    setBusy(childId);
    setMsg({ id: null, type: '', text: '' });
    try {
      await api.feeding.registerMeal(childId, {
        meal_schedule_id: selectedSchedule,
        meal_date: date,
        ate: true, 
        ate_full: true,
        ...patch, // Aquí inyectamos si comió, no comió o pidió extra
      });
      load(); // Recargamos la tabla para ver el cambio
    } catch (e) {
      setMsg({ id: childId, type: 'error', text: e.message });
    } finally {
      setBusy(null);
    }
  };

  // Filtrar los registros que pertenecen a la comida seleccionada
  const currentRecords = records.filter(r => r.meal_schedule_id === selectedSchedule);

  if (loading) return <p>Cargando comedor...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Alimentación del salón</h3>
      {error && <p className="error">{error}</p>}

      {/* SELECTORES DE FECHA Y COMIDA */}
      <div className="toolbar" style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap', background: '#f8fafc', padding: '1rem', borderRadius: 8 }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.25rem' }}>Fecha:</label>
          <input type="date" max={todayISO()} value={date} onChange={e => setDate(e.target.value)} />
        </div>
        
        <div style={{ flex: 1, minWidth: 200 }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.25rem' }}>Comida a registrar:</label>
          <select 
            value={selectedSchedule || ''} 
            onChange={e => setSelectedSchedule(Number(e.target.value))}
            style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid #ddd' }}
          >
            <option value="" disabled>Selecciona el horario...</option>
            {schedules.map(s => (
              <option key={s.id} value={s.id}>
                {s.meal_name} ({s.start_time.slice(0,5)} - {s.end_time.slice(0,5)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {schedules.length === 0 ? (
        <p style={{ color: '#888' }}>No hay horarios de comida configurados para la edad de este salón.</p>
      ) : students.length === 0 ? (
        <p style={{ color: '#888' }}>Sin menores en este salón.</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Menor</th>
              <th>Estado en esta comida</th>
              {canRegister && <th>Acciones rápidas</th>}
            </tr>
          </thead>
          <tbody>
            {students.map(s => {
              // Buscamos si este niño ya tiene un registro para ESTA comida
              const record = currentRecords.find(r => r.child_id === s.child_id);
              
              return (
                <tr key={s.child_id}>
                  <td>{s.last_name}, {s.first_name}</td>
                  <td>
                    {!record ? (
                      <span className="badge">Sin registrar</span>
                    ) : (
                      <div style={{ fontSize: '.85rem', display: 'flex', gap: '0.5rem', flexDirection: 'column' }}>
                        <span className={`badge ${record.ate ? 'badge-aprobada' : 'badge-rechazada'}`}>
                          {record.ate ? 'Comió' : 'No comió'} {record.ate_full ? '(Todo)' : '(Poco)'}
                        </span>
                        {record.asked_extra && (
                          <span className="badge badge-pendiente">
                            {record.extra_served ? 'Se le dio extra' : 'Pidió extra (no se le dio)'}
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  {canRegister && (
                    <td>
                      <div className="actions" style={{ flexWrap: 'wrap', gap: '0.25rem' }}>
                        <button 
                          className="btn-ok" 
                          disabled={busy === s.child_id}
                          onClick={() => quickRegister(s.child_id, { ate: true, ate_full: true, asked_extra: false })}
                        >
                          Comió Todo
                        </button>
                        <button 
                          className="btn-ok" 
                          style={{ background: '#d97706' }}
                          disabled={busy === s.child_id}
                          onClick={() => quickRegister(s.child_id, { ate: true, ate_full: false, asked_extra: false })}
                        >
                          Comió Poco
                        </button>
                        <button 
                          className="btn-danger" 
                          disabled={busy === s.child_id}
                          onClick={() => quickRegister(s.child_id, { ate: false, ate_full: false, asked_extra: false })}
                        >
                          No comió
                        </button>
                        <button 
                          disabled={busy === s.child_id}
                          onClick={() => quickRegister(s.child_id, { ate: true, ate_full: true, asked_extra: true, extra_served: true, extra_quantity: 1 })}
                          style={{ background: '#3b82f6', color: 'white' }}
                        >
                          + Ración Extra
                        </button>
                      </div>
                      {msg.id === s.child_id && (
                        <div className={msg.type} style={{ fontSize: '.8rem', marginTop: '0.25rem' }}>{msg.text}</div>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <p style={{ fontSize: '.8rem', color: '#888', marginTop: '1rem' }}>
        * Las acciones rápidas guardan el registro inmediatamente. Si te equivocas, puedes volver a presionar el botón correcto.
      </p>
    </div>
  );
}