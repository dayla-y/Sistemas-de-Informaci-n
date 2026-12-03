import { useEffect, useState } from 'react';
import { api } from '../api';

export default function ActivitiesPanel({ childId }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.activities.listForChild(childId)
      .then(({ participation }) => setList(participation))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [childId]);

  if (loading) return <p>Cargando actividades...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Actividades</h3>
      {list.length === 0 && <p style={{ color: '#888' }}>Sin actividades registradas.</p>}
      {list.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr><th>Fecha</th><th>Actividad</th><th>Tipo</th><th>Participó</th><th>Notas</th></tr>
          </thead>
          <tbody>
            {list.map(p => (
              <tr key={p.id}>
                <td>{p.scheduled_date?.slice(0, 10)}</td>
                <td>{p.title}</td>
                <td><small>{p.type_name}</small></td>
                <td>
                  <span className={`badge ${p.participated ? 'badge-aprobada' : 'badge-rechazada'}`}>
                    {p.participated ? 'Sí' : 'No'}
                  </span>
                </td>
                <td><small>{p.notes || '—'}</small></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}