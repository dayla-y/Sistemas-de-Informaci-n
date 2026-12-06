import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api';
import ClassroomActivities  from './ClassroomActivities';

export default function ClassroomView() {
  const { id } = useParams();
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.classrooms.students(id),
      api.classrooms.teachers.listForClassroom(id),
    ])
      .then(([st, te]) => {
        setStudents(st.students);
        setTeachers(te.teachers);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p>Cargando...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div className="card" style={{ maxWidth: 900 }}>
      <h2>Salón</h2>
      <p>
        <strong>Responsables:</strong>{' '}
        {teachers.length === 0 ? 'Sin asignar' : teachers.map(t => `${t.user_name} (${t.role})`).join(', ')}
      </p>
      
      {/* Enlaces rápidos */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
        <Link to={`/app/classrooms/${id}/attendance`}>→ Pase de lista</Link>
        <Link to={`/app/classrooms/${id}/feeding`}>→ Comedor e inventario</Link>
        <Link to={`/app/classrooms/${id}/medications`}>→ Pase de medicamentos</Link>
      </div>

      <h3>Menores</h3>
      {students.length === 0 && <p style={{ color: '#888' }}>Sin menores</p>}
      {students.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr><th>Nombre</th><th>Nacimiento</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            {students.map(s => (
              <tr key={s.id}>
                <td>{s.last_name}, {s.first_name}</td>
                <td>{s.birth_date?.slice(0,10)}</td>
                <td><span className={`badge badge-${s.status}`}>{s.status}</span></td>
                <td>
                  <Link to={`/app/children/${s.child_id}`}>Ver detalle</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* COMPONENTE DE ACTIVIDADES (Solo una vez) */}
      <div style={{ marginTop: '2rem' }}>
        <ClassroomActivities classroomId={id} students={students} />
      </div>
    </div>
  );
}