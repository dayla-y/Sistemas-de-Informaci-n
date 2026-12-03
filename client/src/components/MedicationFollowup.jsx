import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import NewMedicationForm from './NewMedicationForm';

function todayISO() { return new Date().toISOString().slice(0, 10); }

const EVENT_TYPES = [
  { value: 'vomito',            label: 'Vómito' },
  { value: 'rechazo',           label: 'Rechazó el medicamento' },
  { value: 'reaccion_adversa',  label: 'Reacción adversa' },
  { value: 'somnolencia',       label: 'Somnolencia' },
  { value: 'fiebre',            label: 'Fiebre' },
  { value: 'otro',              label: 'Otro' },
];

const SEVERITIES = [
  { value: 'leve',      label: 'Leve' },
  { value: 'moderada',  label: 'Moderada' },
  { value: 'grave',     label: 'Grave' },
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
  const [showNewForm, setShowNewForm] = useState(false);
  const [editing, setEditing] = useState(null);

  const [expandedDose, setExpandedDose] = useState(null);
  const [eventForm, setEventForm] = useState({
    event_type: 'vomito', severity: 'leve', description: '',
    reported_to_nursing: false,
  });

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
    setMsg({ type: '', text: '' });
    try {
      const res = await api.medications.addDoseEvent(doseId, eventForm);
      setMsg({
        type: 'ok',
        text: res.nursingReportId
          ? 'Evento registrado y reportado a enfermería'
          : 'Evento registrado',
      });
      setEventForm({
        event_type: 'vomito', severity: 'leve', description: '',
        reported_to_nursing: false,
      });
      setExpandedDose(null);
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
      <h3>Seguimiento de tratamientos</h3>
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {/* BOTÓN NUEVO MEDICAMENTO */}
        {canRegister && (
            <div style={{ marginBottom: '.5rem' }}>
            <button
                className="btn-ok"
                onClick={() => setShowNewForm(s => !s)}
            >
                {showNewForm ? 'Cancelar' : '+ Nuevo medicamento'}
            </button>
            </div>
        )}

        {showNewForm && (
            <NewMedicationForm
            childId={childId}
            onCreated={(newStartDate) => { 
                setShowNewForm(false); 
                if (newStartDate) setDate(newStartDate); 
                    setTimeout(() => {
                load(); 
                }, 300);
            }}
            />
        )}

      {medications.length === 0 && !showNewForm && (
        <p style={{ color: '#888' }}>
          Sin tratamientos activos. Recuerda: solo se registran con receta médica vigente.
        </p>
      )}

      {medications.length > 0 && (
        <>
          <h4>Tratamientos activos</h4>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Medicamento</th><th>Dosis</th><th>Vía</th>
                <th>Horarios</th><th>Periodo</th><th>Receta</th>
                {canRegister && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {medications.map(m => (
                <tr key={m.id}>
                  <td>{m.name}</td>
                  <td>
                    {m.dose_quantity
                      ? `${m.dose_quantity} ${m.dose_unit || ''}`
                      : m.dose}
                  </td>
                  <td>{m.administration_route || '—'}</td>
                  <td><small>{m.schedule_times || m.schedule || '—'}</small></td>
                  <td>
                    <small>
                      {m.start_date?.slice(0,10)} → {m.end_date?.slice(0,10) || '—'}
                    </small>
                  </td>
                  <td><small>{m.prescription_ref || '—'}</small></td>
                  {canRegister && (
                    <td>
                      {/* Botón de editar más discreto */}
                      <button
                        style={{ 
                          background: 'transparent', 
                          border: '1px solid #ddd', 
                          color: '#666', 
                          padding: '.25rem .5rem',
                          fontSize: '.75rem',
                          cursor: 'pointer',
                          borderRadius: '4px'
                        }}
                        onClick={() => setEditing(editing?.id === m.id ? null : m)}
                      >
                        {editing?.id === m.id ? 'Cancelar' : 'Editar'}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>

          {/* FORMULARIO DE EDICIÓN INLINE */}
          {editing && (
            <EditMedicationForm
              childId={childId}
              medication={editing}
              onSaved={() => { setEditing(null); load(); }}
              onCancel={() => setEditing(null)}
            />
          )}
        </>
      )}

      <div className="toolbar" style={{ marginTop: '.75rem' }}>
        <label>Dosis del día:</label>
        <input type="date" max={todayISO()} value={date}
               onChange={e => setDate(e.target.value)} />
      </div>

      {doses.length === 0 && (
        <p style={{ color: '#888' }}>No hay dosis programadas para esta fecha.</p>
      )}

      {doses.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Hora</th><th>Medicamento</th><th>Dosis</th>
              <th>Estado</th><th>Administró</th>
              {canRegister && <th>Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {doses.map(d => (
              <tr key={d.id}>
                <td>{d.scheduled_time}</td>
                <td>{d.medication_name}</td>
                <td>
                  {d.dose_quantity
                    ? `${d.dose_quantity} ${d.dose_unit || ''}`
                    : d.dose}
                </td>
                <td>
                  <span className={`badge badge-${
                    d.status === 'administrada' ? 'aprobada'
                    : d.status === 'omitida' ? 'rechazada'
                    : d.status === 'rechazada' ? 'rechazada'
                    : 'pendiente'
                  }`}>{d.status}</span>
                </td>
                <td><small>{d.administered_at ? new Date(d.administered_at).toLocaleString('es-MX') : '—'}</small></td>
                {canRegister && (
                  <td>
                    {/* Botones mejorados */}
                    <div className="actions" style={{ flexWrap: 'wrap', gap: '.25rem' }}>
                      <button className="btn-ok" style={{ padding: '.25rem .5rem', fontSize: '.75rem' }} 
                              disabled={busy === d.id || d.status === 'administrada'}
                              onClick={() => setDoseStatus(d.id, 'administrada')}>
                        Sí
                      </button>
                      <button style={{ padding: '.25rem .5rem', fontSize: '.75rem' }}
                              disabled={busy === d.id || d.status === 'omitida'}
                              onClick={() => setDoseStatus(d.id, 'omitida')}>
                        Omitida
                      </button>
                      <button className="btn-danger" style={{ padding: '.25rem .5rem', fontSize: '.75rem' }}
                              disabled={busy === d.id || d.status === 'rechazada'}
                              onClick={() => setDoseStatus(d.id, 'rechazada')}>
                        Rechazada
                      </button>
                      <button style={{ padding: '.25rem .5rem', fontSize: '.75rem', background: '#6b7280', color: 'white', border: 'none', borderRadius: '4px' }}
                              disabled={busy === d.id}
                              onClick={() => setExpandedDose(expandedDose === d.id ? null : d.id)}>
                        + Evento
                      </button>
                    </div>
                    {expandedDose === d.id && (
                      <div style={{ border: '1px solid #eee', borderRadius: 8, padding: '.5rem', marginTop: '.35rem', background: '#fafafa' }}>
                        <select value={eventForm.event_type}
                                onChange={e => setEventForm(f => ({ ...f, event_type: e.target.value }))}>
                          {EVENT_TYPES.map(o => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                        <select value={eventForm.severity}
                                onChange={e => setEventForm(f => ({ ...f, severity: e.target.value }))}
                                style={{ marginLeft: 4 }}>
                          {SEVERITIES.map(o => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                        <textarea placeholder="Descripción" rows={2} value={eventForm.description}
                                  onChange={e => setEventForm(f => ({ ...f, description: e.target.value }))}
                                  style={{ width: '100%', marginTop: 4 }} />
                        <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center', marginTop: '.25rem', fontSize: '.85rem' }}>
                          <input type="checkbox" checked={eventForm.reported_to_nursing}
                                 onChange={e => setEventForm(f => ({ ...f, reported_to_nursing: e.target.checked }))} />
                          Reportar a enfermería
                        </label>
                        <button className="btn-danger" style={{ marginTop: '.25rem', padding: '.25rem .5rem', fontSize: '.75rem' }}
                                disabled={busy === d.id}
                                onClick={() => addEvent(d.id)}>
                          Guardar evento
                        </button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {events.length > 0 && (
        <>
          <h4 style={{ marginTop: '.75rem' }}>Eventos adversos registrados</h4>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Fecha</th><th>Medicamento</th><th>Evento</th>
                <th>Severidad</th><th>Reportado a enfermería</th><th>Descripción</th>
              </tr>
            </thead>
            <tbody>
              {events.map(e => (
                <tr key={e.id}>
                  <td>{e.created_at ? new Date(e.created_at).toLocaleString('es-MX') : '—'}</td>
                  <td>{e.medication_name}</td>
                  <td>{e.event_type}</td>
                  <td>
                    <span className={`badge badge-${
                      e.severity === 'grave' ? 'rechazada'
                      : e.severity === 'moderada' ? 'pendiente'
                      : 'aprobada'
                    }`}>{e.severity}</span>
                  </td>
                  <td>
                    {e.reported_to_nursing
                      ? <span className="badge badge-aprobada">Sí</span>
                      : <span className="badge">No</span>}
                  </td>
                  <td><small>{e.description || '—'}</small></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

function EditMedicationForm({ childId, medication, onSaved, onCancel }) {
  const [form, setForm] = useState({
    name: medication.name || '',
    dose: medication.dose || '',
    dose_quantity: medication.dose_quantity || '',
    dose_unit: medication.dose_unit || 'ml',
    administration_route: medication.administration_route || 'oral',
    schedule_times: medication.schedule_times || '',
    times_per_day: medication.times_per_day || '',
    start_date: medication.start_date?.slice(0,10) || '',
    end_date: medication.end_date?.slice(0,10) || '',
    prescribed_by: medication.prescribed_by || '',
    notes: medication.notes || '',
  });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      await api.medications.update(childId, medication.id, {
        ...form,
        dose_quantity: form.dose_quantity ? Number(form.dose_quantity) : null,
        times_per_day: form.times_per_day ? Number(form.times_per_day) : null,
        end_date: form.end_date || null,
      });
      onSaved();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}
          style={{ marginTop: '.75rem', padding: '.75rem', border: '1px solid #fbbf24',
                   borderRadius: 8, background: '#fffbeb' }}>
      <h4>Editar medicamento</h4>
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      <input placeholder="Nombre *" value={form.name}
             onChange={e => setField('name', e.target.value)} required />

      <div style={{ display: 'flex', gap: '.5rem' }}>
        <input placeholder="Dosis texto (ej. 5 ml) *" value={form.dose}
               onChange={e => setField('dose', e.target.value)} required style={{ flex: 2 }} />
        <input type="number" step="0.01" placeholder="Cantidad" value={form.dose_quantity}
               onChange={e => setField('dose_quantity', e.target.value)} style={{ flex: 1 }} />
        <select value={form.dose_unit}
                onChange={e => setField('dose_unit', e.target.value)} style={{ flex: 1 }}>
          <option value="ml">ml</option>
          <option value="mg">mg</option>
          <option value="gota">gota</option>
          <option value="g">g</option>
        </select>
      </div>

      <select value={form.administration_route}
              onChange={e => setField('administration_route', e.target.value)}>
        <option value="oral">Oral</option>
        <option value="topica">Tópica</option>
        <option value="inhalada">Inhalada</option>
        <option value="otra">Otra</option>
      </select>

      <input placeholder="Horarios (ej. 08:00,14:00,20:00) *" value={form.schedule_times}
             onChange={e => setField('schedule_times', e.target.value)} required />
      <input type="number" placeholder="Veces al día" value={form.times_per_day}
             onChange={e => setField('times_per_day', e.target.value)} />

      <div style={{ display: 'flex', gap: '.5rem' }}>
        <div style={{ flex: 1 }}>
          <label>Inicio *</label>
          <input type="date" value={form.start_date}
                 onChange={e => setField('start_date', e.target.value)} required />
        </div>
        <div style={{ flex: 1 }}>
          <label>Fin</label>
          <input type="date" value={form.end_date}
                 onChange={e => setField('end_date', e.target.value)} />
        </div>
      </div>

      <input placeholder="Médico que prescribe" value={form.prescribed_by}
             onChange={e => setField('prescribed_by', e.target.value)} />
      <textarea placeholder="Notas" rows={2} value={form.notes}
                onChange={e => setField('notes', e.target.value)} />

      <div className="actions">
        <button type="submit" className="btn-ok" disabled={busy}>
          {busy ? 'Guardando...' : 'Guardar cambios'}
        </button>
        <button type="button" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}