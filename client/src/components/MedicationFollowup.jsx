import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function todayISO() { return new Date().toISOString().slice(0, 10); }

const EVENT_TYPES = [
  { value: 'vomito', label: 'Vómito' },
  { value: 'rechazo', label: 'Rechazó el medicamento' },
  { value: 'reaccion_adversa', label: 'Reacción adversa' },
  { value: 'somnolencia', label: 'Somnolencia' },
  { value: 'fiebre', label: 'Fiebre' },
  { value: 'otro', label: 'Otro' },
];

const SEVERITIES = [
  { value: 'leve', label: 'Leve' },
  { value: 'moderada', label: 'Moderada' },
  { value: 'grave', label: 'Grave' },
];

export default function MedicationFollowup({ childId }) {
  const { user } = useAuth();
  const [medications, setMedications] = useState([]);
  const [doses, setDoses] = useState([]);
  const [events, setEvents] = useState([]);
  const [date, setDate] = useState(todayISO());
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(null);
  const [expandedDose, setExpandedDose] = useState(null);
  
  const [eventForm, setEventForm] = useState({
    event_type: 'vomito', severity: 'leve', description: '',
    reported_to_nursing: false,
  });

  // Estado para el nuevo medicamento
  const [showAddMed, setShowAddMed] = useState(false);
  const [medForm, setMedForm] = useState({
    name: '', dose: '', schedule_times: '', start_date: todayISO(), end_date: '', prescription_ref: ''
  });

  const canSeeDetails = user?.role === 'admin' || user?.role === 'enfermeria';
  const canRegister = ['admin', 'enfermeria', 'cuidador'].includes(user?.role);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.medications.list(childId),
      api.medications.dosesForChildDate(childId, date),
      api.medications.childEvents(childId),
    ])
      .then(([m, d, e]) => {
        setMedications(m.medications);
        setDoses(d.doses);
        setEvents(e.events);
      })
      .catch(e => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false));
  };
  useEffect(load, [childId, date]);

  // --- ACCIONES DE DOSIS ---
  const setDoseStatus = async (doseId, status) => {
    setBusy(doseId);
    setMsg({ type: '', text: '' });
    try {
      await api.medications.updateDose(doseId, { status });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(null);
    }
  };

  const addEvent = async (doseId) => {
    setBusy(doseId);
    try {
      const res = await api.medications.addDoseEvent(doseId, eventForm);
      setMsg({ type: 'ok', text: 'Evento registrado' });
      setEventForm({ event_type: 'vomito', severity: 'leve', description: '', reported_to_nursing: false });
      setExpandedDose(null);
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(null);
    }
  };

  // --- NUEVO MEDICAMENTO ---
  const submitMedication = async (e) => {
    e.preventDefault();
    setBusy('new-med');
    setMsg({ type: '', text: '' });
    try {
      await api.medications.create(childId, {
        ...medForm,
        end_date: medForm.end_date || null,
      });
      setMsg({ type: 'ok', text: 'Medicamento registrado y dosis generadas.' });
      setShowAddMed(false);
      setMedForm({ name: '', dose: '', schedule_times: '', start_date: todayISO(), end_date: '', prescription_ref: '' });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <p>Cargando tratamientos...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3>Seguimiento de tratamientos</h3>
        {canSeeDetails && !showAddMed && (
          <button className="btn-ok" onClick={() => setShowAddMed(true)}>
            + Registrar Medicamento
          </button>
        )}
      </div>
      
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {/* FORMULARIO DE ALTA */}
      {showAddMed && canSeeDetails && (
        <form onSubmit={submitMedication} style={{ background: '#f8fafc', padding: '1rem', borderRadius: 8, marginBottom: '1rem', border: '1px solid #e2e8f0' }}>
          <h4 style={{ margin: '0 0 1rem' }}>Nuevo Tratamiento (Requiere Receta)</h4>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <input placeholder="Nombre del medicamento *" value={medForm.name} onChange={e => setMedForm({...medForm, name: e.target.value})} required />
            <input placeholder="Dosis (ej. 5 ml) *" value={medForm.dose} onChange={e => setMedForm({...medForm, dose: e.target.value})} required />
            <input placeholder="Horarios (ej. 08:00,14:00) *" value={medForm.schedule_times} onChange={e => setMedForm({...medForm, schedule_times: e.target.value})} required />
            <input placeholder="Folio de receta (opcional)" value={medForm.prescription_ref} onChange={e => setMedForm({...medForm, prescription_ref: e.target.value})} />
            
            <div>
              <label style={{ fontSize: '0.8rem', display: 'block', marginBottom: 4 }}>Inicio *</label>
              <input type="date" value={medForm.start_date} onChange={e => setMedForm({...medForm, start_date: e.target.value})} required style={{ width: '100%' }} />
            </div>
            <div>
              <label style={{ fontSize: '0.8rem', display: 'block', marginBottom: 4 }}>Fin (opcional)</label>
              <input type="date" value={medForm.end_date} onChange={e => setMedForm({...medForm, end_date: e.target.value})} style={{ width: '100%' }} />
            </div>
          </div>
          
          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
            <button type="submit" disabled={busy === 'new-med'}>{busy === 'new-med' ? 'Guardando...' : 'Guardar Tratamiento'}</button>
            <button type="button" onClick={() => setShowAddMed(false)} style={{ background: '#9ca3af' }}>Cancelar</button>
          </div>
        </form>
      )}

      {/* TABLA DE TRATAMIENTOS ACTIVOS */}
      {medications.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              {canSeeDetails && <th>Medicamento</th>}
              {canSeeDetails && <th>Dosis</th>}
              <th>Horarios</th>
              <th>Periodo</th>
              {canSeeDetails && <th>Receta</th>}
            </tr>
          </thead>
          <tbody>
            {medications.map(m => (
              <tr key={m.id}>
                {canSeeDetails && <td>{m.name}</td>}
                {canSeeDetails && <td>{m.dose_quantity ? `${m.dose_quantity} ${m.dose_unit || ''}` : m.dose}</td>}
                <td><small>{m.schedule_times || m.schedule || '—'}</small></td>
                <td><small>{m.start_date?.slice(0,10)} → {m.end_date?.slice(0,10) || '—'}</small></td>
                {canSeeDetails && <td><small>{m.prescription_ref || '—'}</small></td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* DOSIS DEL DÍA */}
      <div className="toolbar" style={{ marginTop: '1.5rem' }}>
        <label>Dosis del día:</label>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} />
      </div>

      {doses.length === 0 ? (
        <p style={{ color: '#888' }}>No hay dosis programadas para esta fecha. (Revisa que el medicamento esté activo y la fecha coincida con el periodo).</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Hora</th>
              {canSeeDetails && <th>Medicamento</th>}
              {canSeeDetails && <th>Dosis</th>}
              <th>Estado</th>
              {canRegister && <th>Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {doses.map(d => (
              <tr key={d.id}>
                <td>{d.scheduled_time}</td>
                {canSeeDetails && <td>{d.medication_name}</td>}
                {canSeeDetails && <td>{d.dose_quantity ? `${d.dose_quantity} ${d.dose_unit || ''}` : d.dose}</td>}
                <td>
                  <span className={`badge badge-${d.status === 'administrada' ? 'aprobada' : d.status === 'omitida' ? 'rechazada' : 'pendiente'}`}>
                    {d.status}
                  </span>
                </td>
                {canRegister && (
                  <td>
                    <div className="actions" style={{ flexWrap: 'wrap' }}>
                      <button className="btn-ok" disabled={busy === d.id || d.status === 'administrada'} onClick={() => setDoseStatus(d.id, 'administrada')}>Sí</button>
                      <button disabled={busy === d.id || d.status === 'omitida'} onClick={() => setDoseStatus(d.id, 'omitida')}>No</button>
                      <button className="btn-danger" disabled={busy === d.id} onClick={() => setExpandedDose(expandedDose === d.id ? null : d.id)}>+ Evento</button>
                    </div>
                    
                    {expandedDose === d.id && (
                      <div style={{ marginTop: '.5rem', padding: '.5rem', border: '1px solid #ddd', borderRadius: 6 }}>
                        <select value={eventForm.event_type} onChange={e => setEventForm(f => ({ ...f, event_type: e.target.value }))}>
                          {EVENT_TYPES.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                        <select value={eventForm.severity} onChange={e => setEventForm(f => ({ ...f, severity: e.target.value }))} style={{ marginLeft: 4 }}>
                          {SEVERITIES.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                        <textarea placeholder="Descripción" rows={2} value={eventForm.description} onChange={e => setEventForm(f => ({ ...f, description: e.target.value }))} style={{ width: '100%', marginTop: 4 }} />
                        <button className="btn-danger" style={{ marginTop: 4 }} onClick={() => addEvent(d.id)}>Guardar Evento</button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
//TODO: Que el administrador sea el que ponga las actividades por nivel, el cuidador sólo marca de hechas/no hechas