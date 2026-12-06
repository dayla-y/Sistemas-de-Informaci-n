import { useEffect, useState } from 'react';
import { api } from '../api';
import DownloadPdfButton from '../components/DownloadPdfButton';

function todayISO() {
  const d = new Date();
  // Ajustamos al timezone local
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
export default function AdminStaffReports() {
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState({ from: todayISO(), to: todayISO(), userId: '', role: '' });
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.users.list().then(({ users }) => setUsers(users)).catch(() => {});
  }, []);

  // Cuando cambian los filtros, pedimos los datos
  useEffect(() => {
    setLoading(true);
    const q = new URLSearchParams();
    q.set('from', filter.from);
    q.set('to', filter.to);
    if (filter.userId) q.set('userId', filter.userId);
    if (filter.role) q.set('role', filter.role);

    // Suponiendo que creas un endpoint GET /api/admin-reports/staff-json
    fetch(`/api/admin-reports/staff-json?${q}`, { credentials: 'include' })
      .then(res => res.json())
      .then(res => setData(res.actions || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [filter]);

  const query = new URLSearchParams();
  query.set('from', filter.from);
  query.set('to', filter.to);
  if (filter.userId) query.set('userId', filter.userId);
  if (filter.role) query.set('role', filter.role);
  const pdfUrl = `/api/admin-reports/staff.pdf?${query}`;

  return (
    <div className="card" style={{ maxWidth: 1100 }}>
      <h2>Bitácora de Operaciones</h2>
      <p style={{ fontSize: '.85rem', color: '#666' }}>
        Registro inmutable de todas las acciones realizadas en el sistema (altas, bajas, solicitudes, aprobaciones, etc.).
      </p>

      <div className="toolbar" style={{ flexWrap: 'wrap', gap: '.5rem', marginTop: '1rem' }}>
        <label>Desde:</label>
        <input type="date" value={filter.from} onChange={e => setFilter(f => ({ ...f, from: e.target.value }))} />
        <label>Hasta:</label>
        <input type="date" value={filter.to} onChange={e => setFilter(f => ({ ...f, to: e.target.value }))} />

        <label>Usuario:</label>
        <select value={filter.userId} onChange={e => setFilter(f => ({ ...f, userId: e.target.value }))}>
          <option value="">Todos</option>
          {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>

        <label>Rol:</label>
        <select value={filter.role} onChange={e => setFilter(f => ({ ...f, role: e.target.value }))}>
          <option value="">Todos</option>
          <option value="admin">Admin</option>
          <option value="enfermeria">Enfermería</option>
          <option value="cuidador">Cuidador</option>
        </select>
        
        <div style={{ marginLeft: 'auto' }}>
          <DownloadPdfButton url={pdfUrl} label="Exportar PDF" filename={`auditoria.pdf`} />
        </div>
      </div>

      {loading ? <p>Cargando bitácora...</p> : (
        <table className="admin-table" style={{ marginTop: '1rem' }}>
          <thead>
            <tr>
              <th>Fecha/Hora</th>
              <th>Usuario</th>
              <th>Acción</th>
              <th>Descripción</th>
            </tr>
          </thead>
          <tbody>
            {data.length === 0 && (
              <tr><td colSpan={4} style={{ textAlign: 'center', color: '#888' }}>No hay registros en este rango.</td></tr>
            )}
            {data.map(log => (
              <tr key={log.id}>
                <td style={{ whiteSpace: 'nowrap', fontSize: '0.85rem' }}>
                  {log.action_date ? new Date(log.action_date).toLocaleString('es-MX') : '—'}
                </td>
                <tbody>
                  {data.map(log => (
                    <tr key={log.id || Math.random()}>
                      {/* 1. FECHA: Checamos si viene en action_date o actionDate */}
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.85rem' }}>
                        {log.action_date || log.actionDate 
                          ? new Date(log.action_date || log.actionDate).toLocaleString('es-MX') 
                          : '—'}
                      </td>
                      
                      <td>
                        <strong>{log.user_name}</strong><br/>
                        <small style={{ color: '#666' }}>{log.user_role}</small>
                      </td>

                      {/* 2. ACCIÓN: Evitamos que el texto se rompa */}
                      <td>
                        <span 
                          style={{ 
                            display: 'inline-block',
                            whiteSpace: 'nowrap',
                            fontSize: '0.75rem',
                            padding: '0.25rem 0.5rem',
                            background: 
                              log.action_type === 'APROBAR' ? '#d1fae5' : 
                              log.action_type === 'RECHAZAR' ? '#fee2e2' : 
                              '#e0e7ff',
                            color: 
                              log.action_type === 'APROBAR' ? '#065f46' : 
                              log.action_type === 'RECHAZAR' ? '#991b1b' : 
                              '#3730a3',
                            borderRadius: 4,
                            fontWeight: 'bold'
                          }}
                        >
                          {log.action_type}
                        </span>
                      </td>

                      <td>{log.description}</td>
                    </tr>
                  ))}
                </tbody>
                <td>{log.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}