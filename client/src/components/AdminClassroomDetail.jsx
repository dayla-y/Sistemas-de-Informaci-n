import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import ClassroomActivities from '../pages/ClassroomActivities';

export default function AdminClassroomDetail() {
  const { id } = useParams();
  const [classroom, setClassroom] = useState(null);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState('alumnos');

  const [teacherForm, setTeacherForm] = useState({ user_id: '', role: 'auxiliar' });
  const [childForm, setChildForm] = useState({ child_id: '' });

  const load = () => {
    setLoading(true);
    Promise.all([
      api.classrooms.list(),
      api.classrooms.students(id),
      api.classrooms.teachers.listForClassroom(id),
      api.users.list(),
      api.children.list(),
    ])
      .then(([cl, st, te, us, ch]) => {
        setClassroom(cl.classrooms.find(c => c.id === Number(id)) || null);
        setStudents(st.students);
        setTeachers(te.teachers);
        setAllUsers(us.users);
        setChildren(ch.children);
      })
      .catch(e => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false));
  };
  useEffect(load, [id]);

  const assignTeacher = async () => {
    if (!teacherForm.user_id) return;
    setMsg({ type: '', text: '' });
    try {
      await api.classrooms.teachers.assign(id, Number(teacherForm.user_id), teacherForm.role);
      setTeacherForm({ user_id: '', role: 'auxiliar' });
      setMsg({ type: 'ok', text: 'Responsable asignado' });
      load();
    } catch (e) { setMsg({ type: 'error', text: e.message }); }
  };

  const changeRole = async (userId, newRole) => {
    setMsg({ type: '', text: '' });
    try {
      await api.classrooms.teachers.changeRole(id, userId, newRole);
      setMsg({ type: 'ok', text: 'Rol actualizado' });
      load();
    } catch (e) { setMsg({ type: 'error', text: e.message }); }
  };

  const unassignTeacher = async (userId) => {
    if (!window.confirm('¿Quitar a este responsable del salón?')) return;
    try {
      await api.classrooms.teachers.unassign(id, userId);
      load();
    } catch (e) { setMsg({ type: 'error', text: e.message }); }
  };

  const assignStudent = async () => {
    if (!childForm.child_id) return;
    try {
      await api.classrooms.assignStudent(id, Number(childForm.child_id));
      setChildForm({ child_id: '' });
      setMsg({ type: 'ok', text: 'Menor asignado' });
      load();
    } catch (e) { setMsg({ type: 'error', text: e.message }); }
  };

  if (loading) return <p>Cargando salón...</p>;
  if (!classroom) return <p className="error">Salón no encontrado</p>;

  const encargado = teachers.find(t => t.role === 'encargado');
  const auxiliares = teachers.filter(t => t.role === 'auxiliar');
  const enrolled = students.length;
  const ratio = classroom.max_children_per_teacher || 0;
  const ratioWarning = ratio > 0 && enrolled > ratio;

  return (
    <div className="card" style={{ maxWidth: 1000 }}>
      <h2>{classroom.code} — {classroom.name}</h2>
      <p><strong>Categoría:</strong> {classroom.category_name}</p>
      <p><strong>Ciclo:</strong> {classroom.cycle_name}</p>
      <p>
        <strong>Inscritos:</strong> {enrolled} / {classroom.capacity}
        {ratioWarning && <span style={{ color: '#b91c1c', marginLeft: 8 }}>⚠️ Supera la ratio sugerida ({ratio})</span>}
      </p>

      {msg.text && <p className={msg.type}>{msg.text}</p>}

            {/* PESTAÑAS */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid #e5e7eb', marginBottom: '1.5rem' }}>
        <button 
          onClick={() => setActiveTab('alumnos')} 
          style={{ 
            background: activeTab === 'alumnos' ? '#eff6ff' : 'transparent', 
            color: activeTab === 'alumnos' ? '#1e40af' : '#6b7280',
            border: 'none', 
            borderBottom: activeTab === 'alumnos' ? '3px solid #1e40af' : '3px solid transparent', 
            padding: '0.75rem 1rem', 
            fontWeight: activeTab === 'alumnos' ? 'bold' : 'normal', 
            cursor: 'pointer',
            fontSize: '1rem',
            transition: 'all 0.2s'
          }}
        >
          Alumnos y Equipo
        </button>
        
        <button 
          onClick={() => setActiveTab('actividades')} 
          style={{ 
            background: activeTab === 'actividades' ? '#eff6ff' : 'transparent', 
            color: activeTab === 'actividades' ? '#1e40af' : '#6b7280',
            border: 'none', 
            borderBottom: activeTab === 'actividades' ? '3px solid #1e40af' : '3px solid transparent', 
            padding: '0.75rem 1rem', 
            fontWeight: activeTab === 'actividades' ? 'bold' : 'normal', 
            cursor: 'pointer',
            fontSize: '1rem',
            transition: 'all 0.2s'
          }}
        >
          Actividades Educativas
        </button>
      </div>

      {/* CONTENIDO PESTAÑA ALUMNOS */}
      {activeTab === 'alumnos' && (
        <>
          <h3>Equipo del salón</h3>
          <div style={{ marginBottom: '.75rem' }}>
            <strong>Encargado:</strong> {encargado ? <>{encargado.user_name} <small>({encargado.email})</small></> : <em>Sin encargado asignado</em>}
          </div>
          <div>
            <strong>Auxiliares:</strong>{' '}
            {auxiliares.length === 0 && <em>Ninguno</em>}
            {auxiliares.length > 0 && (
              <ul style={{ margin: '.25rem 0 0 1rem' }}>
                {auxiliares.map(a => <li key={a.id}>{a.user_name} <small>({a.email})</small></li>)}
              </ul>
            )}
          </div>

          {teachers.length > 0 && (
            <table className="admin-table" style={{ marginTop: '.75rem' }}>
              <thead><tr><th>Nombre</th><th>Email</th><th>Rol</th><th>Acciones</th></tr></thead>
              <tbody>
                {teachers.map(t => (
                  <tr key={t.id}>
                    <td>{t.user_name}</td>
                    <td><small>{t.email}</small></td>
                    <td><span className={`badge ${t.role === 'encargado' ? 'badge-aprobada' : 'badge-activo'}`}>{t.role}</span></td>
                    <td>
                      <div className="actions">
                        {t.role === 'auxiliar' ? (
                          <button className="btn-ok" onClick={() => changeRole(t.user_id, 'encargado')}>Hacer encargado</button>
                        ) : (
                          <button onClick={() => changeRole(t.user_id, 'auxiliar')}>Hacer auxiliar</button>
                        )}
                        <button className="btn-danger" onClick={() => unassignTeacher(t.user_id)}>Quitar</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h4 style={{ marginTop: '1rem' }}>Asignar nuevo responsable / auxiliar</h4>
          <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
            <select value={teacherForm.user_id} onChange={e => setTeacherForm({ ...teacherForm, user_id: e.target.value })}>
              <option value="">Selecciona usuario...</option>
              {allUsers.filter(u => ['admin', 'enfermeria', 'cuidador'].includes(u.role)).map(u => (
                <option key={u.id} value={u.id}>{u.name} — {u.role}</option>
              ))}
            </select>
            <select value={teacherForm.role} onChange={e => setTeacherForm({ ...teacherForm, role: e.target.value })}>
              <option value="auxiliar">Auxiliar</option>
              <option value="encargado">Encargado</option>
            </select>
            <button onClick={assignTeacher} disabled={!teacherForm.user_id}>Asignar</button>
          </div>

          <h3 style={{ marginTop: '1.5rem' }}>Menores en el salón</h3>
          {students.length === 0 && <p style={{ color: '#888' }}>Sin menores asignados</p>}
          {students.length > 0 && (
            <table className="admin-table">
              <thead><tr><th>Nombre</th><th>Nacimiento</th><th>Estado</th><th></th></tr></thead>
              <tbody>
                {students.map(s => (
                  <tr key={s.id}>
                    <td>{s.last_name}, {s.first_name}</td>
                    <td>{s.birth_date?.slice(0,10)}</td>
                    <td><span className={`badge badge-${s.status}`}>{s.status}</span></td>
                    <td>
                      <button className="btn-danger" onClick={async () => { await api.classrooms.unassignStudent(id, s.child_id); load(); }}>Quitar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
            <select value={childForm.child_id} onChange={e => setChildForm({ child_id: e.target.value })}>
              <option value="">Selecciona menor...</option>
              {children.filter(c => c.status !== 'baja').map(c => <option key={c.id} value={c.id}>{c.last_name}, {c.first_name}</option>)}
            </select>
            <button onClick={assignStudent} disabled={!childForm.child_id}>Asignar menor</button>
          </div>
        </>
      )}

      {/* CONTENIDO PESTAÑA ACTIVIDADES */}
      {activeTab === 'actividades' && (
        <ClassroomActivities classroomId={id} students={students} />
      )}
    </div>
  );
}