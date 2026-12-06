import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function todayISO() {
  const d = new Date();
  // Ajustamos al timezone local
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
const EMPTY_FORM = {
  activity_type_id: '', title: '', description: '',
  scheduled_date: todayISO(), start_time: '', end_time: '',
  requires_supplies: false, supplies_notes: '',
};

export default function ClassroomActivities({ classroomId, students = [] }) {
  const { user } = useAuth();
  const [activities, setActivities] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState(EMPTY_FORM);
  const [expanded, setExpanded] = useState(null);   // activity_id abierta
  const [participation, setParticipation] = useState({}); // activity_id → rows
  const [participationBusy, setParticipationBusy] = useState(null);

  // Regla: admin SOLO ve. Cuidador (encargado) crea/edita/registra.
  const canManage = user?.role === 'cuidador';
  const isAdmin    = user?.role === 'admin';

  const load = () => {
    setLoading(true);
    Promise.all([
      api.activities.listForClassroom(classroomId, {}),
      api.activities.types(),
    ])
      .then(([a, t]) => {
        setActivities(a.activities);
        setTypes(t.activityTypes);
      })
      .catch(e => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false));
  };
  useEffect(load, [classroomId]);

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!canManage) return;
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      await api.activities.createForClassroom(classroomId, {
        ...form,
        activity_type_id: Number(form.activity_type_id),
        start_time: form.start_time || null,
        end_time: form.end_time || null,
      });
      setMsg({ type: 'ok', text: 'Actividad programada' });
      setForm(EMPTY_FORM);
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const toggleExpand = async (id) => {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id);
    if (!participation[id]) {
      const { participation: rows } = await api.activities.participation(id);
      setParticipation(prev => ({ ...prev, [id]: rows }));
    }
  };

  const markParticipation = async (activityId, childId, participated) => {
    setParticipationBusy(childId);
    setMsg({ type: '', text: '' });
    try {
      await api.activities.registerParticipation(activityId, {
        child_id: childId, participated,
      });
      const { participation: rows } = await api.activities.participation(activityId);
      setParticipation(prev => ({ ...prev, [activityId]: rows }));
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setParticipationBusy(null);
    }
  };

  const changeStatus = async (id, status) => {
    if (!canManage) return;
    try {
      await api.activities.updateStatus(id, status);
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    }
  };

  if (loading) return <p>Cargando actividades...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Actividades del salón</h3>

      {isAdmin && (
        <p style={{ fontSize: '.85rem', color: '#92400e', background: '#fef3c7',
                    padding: '.5rem .75rem', borderRadius: 8 }}>
          🔎 Como administrador <strong>solo puedes ver</strong> las actividades.
          El cuidador (encargado) es quien las programa y registra la participación.
        </p>
      )}

      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {/* Formulario: SOLO cuidador */}
      {canManage && (
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
          <h4>Programar nueva actividad</h4>
          <select value={form.activity_type_id}
                  onChange={e => setField('activity_type_id', e.target.value)} required>
            <option value="">Tipo de actividad *</option>
            {types.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <input placeholder="Título *" value={form.title}
                 onChange={e => setField('title', e.target.value)} required />
          <textarea placeholder="Descripción" rows={2} value={form.description}
                    onChange={e => setField('description', e.target.value)} />
          <label>Fecha</label>
          <input type="date" value={form.scheduled_date}
                 onChange={e => setField('scheduled_date', e.target.value)} required />
          <div style={{ display: 'flex', gap: '.5rem' }}>
            <div style={{ flex: 1 }}>
              <label>Hora inicio</label>
              <input type="time" value={form.start_time}
                     onChange={e => setField('start_time', e.target.value)} />
            </div>
            <div style={{ flex: 1 }}>
              <label>Hora fin</label>
              <input type="time" value={form.end_time}
                     onChange={e => setField('end_time', e.target.value)} />
            </div>
          </div>
          <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
            <input type="checkbox" checked={form.requires_supplies}
                   onChange={e => setField('requires_supplies', e.target.checked)} />
            Requiere materiales / insumos
          </label>
          {form.requires_supplies && (
            <input placeholder="¿Qué insumos?" value={form.supplies_notes}
                   onChange={e => setField('supplies_notes', e.target.value)} />
          )}
          <button type="submit" disabled={busy}>
            {busy ? 'Guardando...' : 'Programar actividad'}
          </button>
        </form>
      )}

      {/* Listado: todos ven */}
      {activities.length === 0 && (
        <p style={{ color: '#888' }}>Sin actividades programadas.</p>
      )}

      {activities.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Fecha</th><th>Título</th><th>Tipo</th>
              <th>Horario</th><th>Participaron</th><th>Estado</th><th></th>
            </tr>
          </thead>
          <tbody>
            {activities.map(a => (
              <ActivityRow
                key={a.id}
                activity={a}
                canManage={canManage}
                students={students}
                expanded={expanded === a.id}
                participation={participation[a.id] || []}
                busyChildId={participationBusy}
                onToggle={() => toggleExpand(a.id)}
                onMarkParticipation={markParticipation}
                onChangeStatus={changeStatus}
              />
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function ActivityRow({
  activity, canManage, students, expanded,
  participation, busyChildId,
  onToggle, onMarkParticipation, onChangeStatus,
}) {
  const pMap = new Map(participation.map(p => [p.child_id, p]));

  return (
    <>
      <tr>
        <td>{activity.scheduled_date?.slice(0, 10)}</td>
        <td>{activity.title}</td>
        <td><small>{activity.type_name}</small></td>
        <td>
          <small>
            {activity.start_time || '—'}
            {activity.end_time ? ` → ${activity.end_time}` : ''}
          </small>
        </td>
        <td>{activity.participated_count ?? 0}</td>
        <td>
          <span className={`badge badge-${
            activity.status === 'realizada' ? 'aprobada'
            : activity.status === 'cancelada' ? 'rechazada'
            : 'pendiente'
          }`}>
            {activity.status}
          </span>
        </td>
        <td>
          <button onClick={onToggle}>
            {expanded ? 'Ocultar' : 'Ver participación'}
          </button>
          {canManage && activity.status === 'programada' && (
            <button className="btn-ok" onClick={() => onChangeStatus(activity.id, 'realizada')}
                    style={{ marginLeft: 4 }}>
              Marcar realizada
            </button>
          )}
        </td>
      </tr>

      {expanded && (
        <tr>
          <td colSpan={7} style={{ background: '#fafafc' }}>
            <h5 style={{ margin: '.25rem 0' }}>Participación</h5>
            {students.length === 0 && <p style={{ color: '#888' }}>Sin menores en el salón.</p>}
            {students.length > 0 && (
              <table className="admin-table" style={{ background: 'white' }}>
                <thead>
                  <tr><th>Menor</th><th>Participó</th><th>Notas</th>
                      {canManage && <th>Acciones</th>}</tr>
                </thead>
                <tbody>
                  {students.map(s => {
                    const p = pMap.get(s.child_id);
                    return (
                      <tr key={s.child_id}>
                        <td>{s.last_name}, {s.first_name}</td>
                        <td>
                          {p
                            ? <span className={`badge ${p.participated ? 'badge-aprobada' : 'badge-rechazada'}`}>
                                {p.participated ? 'Sí' : 'No'}
                              </span>
                            : <span className="badge">Sin registrar</span>}
                        </td>
                        <td><small>{p?.notes || '—'}</small></td>
                        {canManage && (
                          <td>
                            <div className="actions">
                              <button className="btn-ok"
                                      disabled={busyChildId === s.child_id}
                                      onClick={() => onMarkParticipation(activity.id, s.child_id, true)}>
                                Sí
                              </button>
                              <button className="btn-danger"
                                      disabled={busyChildId === s.child_id}
                                      onClick={() => onMarkParticipation(activity.id, s.child_id, false)}>
                                No
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </td>
        </tr>
      )}
    </>
  );
}