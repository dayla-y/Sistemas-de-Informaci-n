import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api';
import ClassroomFeeding from '../components/ClassroomFeeding';
import ClassroomInventory from '../components/ClassroomInventory';

export default function ClassroomFeedingPage() {
  const { id } = useParams();
  const [students, setStudents] = useState([]);
  const [classroom, setClassroom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.classrooms.list(),
      api.classrooms.students(id),
    ])
      .then(([cl, st]) => {
        setClassroom(cl.classrooms.find(c => c.id === Number(id)) || null);
        setStudents(st.students);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p>Cargando comedor...</p>;
  if (error) return <p className="error">{error}</p>;
  if (!classroom) return <p className="error">Salón no encontrado</p>;

  return (
    <div className="card" style={{ maxWidth: 1000 }}>
      <h2>{classroom.code} — {classroom.name}</h2>
      <p><strong>Categoría:</strong> {classroom.category_name}</p>
      <p><Link to={`/classrooms/${id}`}>← Volver al salón</Link></p>

      <ClassroomFeeding classroomId={id} students={students} />
      <ClassroomInventory classroomId={id} />
    </div>
  );
}