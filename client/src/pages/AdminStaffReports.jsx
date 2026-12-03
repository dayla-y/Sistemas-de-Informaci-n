import { useEffect, useState } from 'react';
import { api } from '../api';
import DownloadPdfButton from '../components/DownloadPdfButton';

function todayISO() { return new Date().toISOString().slice(0, 10); }

export default function AdminStaffReports() {
  const [users, setUsers] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [filter, setFilter] = useState({
    from: todayISO(), to: todayISO(),
    userId: '', role: '', classroomId: '',
  });

  useEffect(() => {
    api.users.list().then(({ users }) => setUsers(users)).catch(() => {});
    api.classrooms.list().then(({ classrooms }) => setClassrooms(classrooms)).catch(() => {});
  }, []);

  const query = new URLSearchParams();
  query.set('from', filter.from);
  query.set('to', filter.to);
  if (filter.userId)      query.set('userId', filter.userId);
  if (filter.role)        query.set('role', filter.role);
  if (filter.classroomId) query.set('classroomId', filter.classroomId);
  const pdfUrl = `/api/admin-reports/staff.pdf?${query}`;

  return (
    <div className="card" style={{ maxWidth: 900 }}>
      <h2>Reportes administrativos</h2>

      <div className="toolbar" style={{ flexWrap: 'wrap', gap: '.5rem' }}>
        <label>Desde:</label>
        <input type="date" value={filter.from}
               onChange={e => setFilter(f => ({ ...f, from: e.target.value }))} />
        <label>Hasta:</label>
        <input type="date" value={filter.to}
               onChange={e => setFilter(f => ({ ...f, to: e.target.value }))} />

        <label>Aula:</label>
        <select value={filter.classroomId}
                onChange={e => setFilter(f => ({ ...f, classroomId: e.target.value }))}>
          <option value="">Todas</option>
          {classrooms.map(c => (
            <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
          ))}
        </select>

        <label>Usuario:</label>
        <select value={filter.userId}
                onChange={e => setFilter(f => ({ ...f, userId: e.target.value }))}>
          <option value="">Todos</option>
          {users.map(u => (
            <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
          ))}
        </select>

        <label>Rol:</label>
        <select value={filter.role}
                onChange={e => setFilter(f => ({ ...f, role: e.target.value }))}>
          <option value="">Todos</option>
          <option value="admin">Admin</option>
          <option value="enfermeria">Enfermería</option>
          <option value="cuidador">Cuidador</option>
        </select>
      </div>

      <div style={{ marginTop: '1rem' }}>
        <DownloadPdfButton
          url={pdfUrl}
          label="Descargar reporte de personal (PDF)"
          filename={`reporte_personal_${filter.from}_${filter.to}.pdf`}
        />
      </div>
    </div>
  );
}