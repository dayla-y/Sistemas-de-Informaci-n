// pages/MyClassrooms.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function MyClassrooms() {
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.classrooms.mine()
      .then(({ classrooms }) => setClassrooms(classrooms))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Cargando mi salón...</p>;
  if (error) return <p className="error">{error}</p>;

  // Si no hay salón, no redirigir, solo mostrar un mensaje
  if (classrooms.length === 0) {
    return (
      <div className="card">
        <h2>Mi salón</h2>
        <p style={{ color: '#888' }}>
          Aún no estás asignado a ningún salón. Contacta al administrador.
        </p>
      </div>
    );
  }

  return (
    <div className="card" style={{ maxWidth: 720 }}>
      <h2>Mi salón</h2>
      {classrooms.map(c => (
        <div key={c.classroom_id} style={{
          border: '1px solid #eee', borderRadius: 8,
          padding: '.75rem', marginTop: '.5rem',
        }}>
          <p>
            <strong>{c.classroom_code} — {c.classroom_name}</strong>{' '}
            <span className={`badge ${c.role === 'encargado' ? 'badge-aprobada' : 'badge-activo'}`}>
              {c.role}
            </span>
          </p>
          <p><small>Categoría: {c.category_name}</small></p>
          <p><small>Inscritos: {c.enrolled_count} / {c.capacity}</small></p>
          <Link to={`/app/classrooms/${c.classroom_id}`}>Ver salón y alumnos</Link>
        </div>
      ))}
    </div>
  );
}