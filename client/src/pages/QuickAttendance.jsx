import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import DownloadPdfButton from '../components/DownloadPdfButton';

export default function QuickAttendance() {
  const { user } = useAuth();
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busyId, setBusyId] = useState(null);
  
  const [adminTab, setAdminTab] = useState('entradas');
  const [selectedChild, setSelectedChild] = useState(null);
  const [form, setForm] = useState({ name: '', id_number: '', notes: '' });

  const load = () => {
    setLoading(true);
    api.children.quickList()
      .then(({ children }) => setChildren(children))
      .catch(e => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleCheckIn = async (e) => {
    e.preventDefault();
    setBusyId(selectedChild.id);
    try {
      await api.checkins.create(selectedChild.id, {
        dropped_off_by: form.name,
        dropped_off_relationship: 'Familiar',
        dropped_off_id_number: form.id_number,
        notes: form.notes,
        supplies: [] // Se asume validado previamente
      });
      setMsg({ type: 'ok', text: 'Entrada registrada exitosamente' });
      setSelectedChild(null);
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusyId(null);
    }
  };

  const handleCheckOut = async (e) => {
    e.preventDefault();
    setBusyId(selectedChild.id);
    try {
      const res = await api.pickup.checkout(selectedChild.id, {
        method: 'manual',
        person_name: form.name,
        person_id_number: form.id_number,
        notes: form.notes
      });
      
      setMsg({ type: 'ok', text: 'Salida autorizada. Generando PDF...' });
      
      // Descargar automáticamente el PDF
      const url = res.checkout?.pdfUrl;
      if (url) {
        const link = document.createElement('a');
        link.href = url;
        link.download = `resumen_${selectedChild.last_name}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
      }

      setSelectedChild(null);
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusyId(null);
    }
  };

  const handleAttendance = async (childId, status) => {
    setBusyId(childId);
    try {
      await api.attendance.upsert(childId, {
        attendance_date: new Date().toISOString().slice(0, 10),
        status: status,
        notified_in_advance: false
      });
      setMsg({ type: 'ok', text: 'Asistencia actualizada' });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <p>Cargando lista rápida...</p>;

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="card" style={{ maxWidth: 1100 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2>Control Rápido</h2>
        
        {user.role === 'admin' && (
          <Link 
            to="/app/admin/pickup-reports"
            style={{ background: '#2563eb', color: 'white', padding: '0.5rem 1rem', borderRadius: 8, textDecoration: 'none', fontSize: '0.9rem', fontWeight: 'bold' }}
          >
            📄 Ver todos los reportes
          </Link>
        )}
      </div>
      
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {/* ---------------- VISTA ADMIN ---------------- */}
      {user.role === 'admin' && (
        <>
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
            <button 
              className={adminTab === 'entradas' ? 'btn-ok' : ''} 
              onClick={() => setAdminTab('entradas')}
            >
              Recepciones (Entradas)
            </button>
            <button 
              className={adminTab === 'salidas' ? 'btn-danger' : ''} 
              onClick={() => setAdminTab('salidas')}
            >
              Salidas (Check-out)
            </button>
          </div>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Niño</th>
                <th>Salón</th>
                <th>Estado</th>
                <th>Acción</th>
                {adminTab === 'salidas' ? <th>Reporte</th> : null}
              </tr>
            </thead>
            <tbody>
              {children
                .filter(c => adminTab === 'entradas' ? !c.active_checkin_id : c.active_checkin_id)
                .map(c => (
                <tr key={c.id}>
                  <td>{c.last_name}, {c.first_name}</td>
                  <td>{c.classroom_code || 'Sin salón'}</td>
                  <td>
                    {c.active_checkin_id 
                      ? <span className="badge badge-aprobada">Dentro</span>
                      : <span className="badge badge-rechazada">Fuera</span>
                    }
                  </td>
                  <td>
                    {adminTab === 'entradas' ? (
                      <button className="btn-ok" onClick={() => setSelectedChild({ ...c, action: 'in' })}>
                        Registrar Entrada
                      </button>
                    ) : (
                      <button className="btn-danger" onClick={() => setSelectedChild({ ...c, action: 'out' })}>
                        Registrar Salida
                      </button>
                    )}
                  </td>
                  {adminTab === 'salidas' ? (
                    <td>
                      {c.pdf_id ? (
                        <DownloadPdfButton
                          url={`/api/children/${c.id}/daily-summary.pdf?date=${todayStr}`}
                          label="Ver PDF"
                          filename={`resumen_${c.last_name}.pdf`}
                        />
                      ) : (
                        <span style={{ color: '#9ca3af', fontSize: '0.85rem' }}>Sin generar</span>
                      )}
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {/* ---------------- VISTA CUIDADOR ---------------- */}
      {user.role === 'cuidador' && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Niño</th>
              <th>Asistencia Hoy</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {children.map(c => (
              <tr key={c.id}>
                <td>{c.last_name}, {c.first_name}</td>
                <td>
                  {c.attendance_status 
                    ? <span className={`badge badge-${c.attendance_status === 'presente' ? 'aprobada' : 'rechazada'}`}>
                        {c.attendance_status}
                      </span>
                    : <span className="badge">Sin registrar</span>
                  }
                </td>
                <td>
                  <div className="actions">
                    <button className="btn-ok" disabled={busyId === c.id} onClick={() => handleAttendance(c.id, 'presente')}>Presente</button>
                    <button className="btn-danger" disabled={busyId === c.id} onClick={() => handleAttendance(c.id, 'ausente_injustificado')}>Falta</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* ---------------- VISTA ENFERMERÍA ---------------- */}
      {user.role === 'enfermeria' && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Niño</th>
              <th>Salón</th>
              <th>Dosis Pendientes Hoy</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {children.map(c => (
              <tr key={c.id}>
                <td>{c.last_name}, {c.first_name}</td>
                <td>{c.classroom_code || 'Sin salón'}</td>
                <td>
                  <span className="badge badge-pendiente">{c.pending_doses} pendientes</span>
                </td>
                <td>
                  <Link to={`/app/children/${c.id}`} style={{ color: '#2563eb', fontWeight: 'bold' }}>
                    Ver Tratamiento
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* ---------------- MODAL DE ENTRADA / SALIDA ---------------- */}
      {selectedChild && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ background: 'white', padding: '2rem', borderRadius: 12, width: '100%', maxWidth: 400 }}>
            <h3 style={{ marginTop: 0 }}>
              {selectedChild.action === 'in' ? 'Registrar Entrada' : 'Registrar Salida'}
            </h3>
            <p style={{ color: '#666', marginBottom: '1.5rem' }}>
              Niño: <strong>{selectedChild.first_name} {selectedChild.last_name}</strong>
            </p>
            
            <form onSubmit={selectedChild.action === 'in' ? handleCheckIn : handleCheckOut} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <input 
                placeholder="Nombre de quien entrega/recoge *" 
                value={form.name} 
                onChange={e => setForm({...form, name: e.target.value})} 
                required 
              />
              <input 
                placeholder="Identificación (opcional)" 
                value={form.id_number} 
                onChange={e => setForm({...form, id_number: e.target.value})} 
              />
              <textarea 
                placeholder="Notas" 
                value={form.notes} 
                onChange={e => setForm({...form, notes: e.target.value})} 
                rows={2} 
              />
              
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" onClick={() => setSelectedChild(null)} style={{ background: '#e5e7eb', color: '#374151' }}>
                  Cancelar
                </button>
                <button type="submit" className={selectedChild.action === 'in' ? 'btn-ok' : 'btn-danger'} disabled={busyId === selectedChild.id}>
                  {busyId === selectedChild.id ? 'Guardando...' : 'Confirmar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}