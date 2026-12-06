import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function todayISO() {
  const d = new Date();
  // Ajustamos al timezone local
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
const TYPES = [
  { value: 'caida',            label: 'Caída' },
  { value: 'golpe',            label: 'Golpe' },
  { value: 'mordida',          label: 'Mordida' },
  { value: 'rasguño',          label: 'Rasguño' },
  { value: 'quemadura',        label: 'Quemadura' },
  { value: 'atragantamiento',  label: 'Atragantamiento' },
  { value: 'convulsion',       label: 'Convulsión' },
  { value: 'otro',             label: 'Otro' },
];

const SEVERITIES = [
  { value: 'leve',     label: 'Leve' },
  { value: 'moderada', label: 'Moderada' },
  { value: 'grave',    label: 'Grave' },
];

export default function IncidentsPanel({ childId }) {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    incident_date: todayISO(),
    incident_time: new Date().toTimeString().slice(0, 5),
    incident_type: 'caida', severity: 'leve',
    body_zone: '', description: '', witnesses: '',
    first_aid_given: false, first_aid_notes: '',
    requires_canalization: false, photo_url: '',
  });

  const canRegister = ['admin', 'enfermeria', 'cuidador'].includes(user?.role);

  const load = () => {
    api.incidents.listForChild(childId)
      .then(({ incidents }) => setList(incidents))
      .catch(e => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false));
  };
  useEffect(load, [childId]);

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      await api.incidents.create(childId, form);
      setMsg({ type: 'ok', text: 'Incidente registrado' });
      setForm({
        incident_date: todayISO(),
        incident_time: new Date().toTimeString().slice(0, 5),
        incident_type: 'caida', severity: 'leve',
        body_zone: '', description: '', witnesses: '',
        first_aid_given: false, first_aid_notes: '',
        requires_canalization: false, photo_url: '',
      });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const closeIncident = async (id) => {
    const notes = window.prompt('Notas de cierre:');
    if (notes === null) return;
    try {
      await api.incidents.close(id, { closure_notes: notes });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    }
  };

  if (loading) return <p>Cargando incidentes...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Incidentes, caídas y golpes</h3>
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {canRegister && (
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
          <div style={{ display: 'flex', gap: '.5rem' }}>
            <div style={{ flex: 1 }}>
              <label>Fecha</label>
              <input type="date" value={form.incident_date}
                     onChange={e => setField('incident_date', e.target.value)} required />
            </div>
            <div style={{ flex: 1 }}>
              <label>Hora</label>
              <input type="time" value={form.incident_time}
                     onChange={e => setField('incident_time', e.target.value)} required />
            </div>
          </div>

          <label>Tipo</label>
          <select value={form.incident_type}
                  onChange={e => setField('incident_type', e.target.value)}>
            {TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>

          <label>Severidad</label>
          <select value={form.severity}
                  onChange={e => setField('severity', e.target.value)}>
            {SEVERITIES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>

          <label>Zona del cuerpo</label>
          <input value={form.body_zone}
                 onChange={e => setField('body_zone', e.target.value)}
                 placeholder="Frente, rodilla derecha..." />

          <label>Descripción *</label>
          <textarea rows={2} value={form.description}
                    onChange={e => setField('description', e.target.value)} required />

          <label>Testigos</label>
          <input value={form.witnesses}
                 onChange={e => setField('witnesses', e.target.value)}
                 placeholder="Otro cuidador, niños presentes..." />

          <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
            <input type="checkbox" checked={form.first_aid_given}
                   onChange={e => setField('first_aid_given', e.target.checked)} />
            Se dieron primeros auxilios
          </label>
          {form.first_aid_given && (
            <textarea rows={2} value={form.first_aid_notes}
                      onChange={e => setField('first_aid_notes', e.target.value)}
                      placeholder="Qué se hizo: hielo, curita, etc." />
          )}

          <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
            <input type="checkbox" checked={form.requires_canalization}
                   onChange={e => setField('requires_canalization', e.target.checked)} />
            Requiere canalización (llamar a padres / salida / traslado)
          </label>

          <label>Foto (opcional)</label>
          <input type="file" accept="image/*"
                 onChange={e => {
                   const file = e.target.files?.[0];
                   if (!file) return;
                   const reader = new FileReader();
                   reader.onload = () => setField('photo_url', reader.result);
                   reader.readAsDataURL(file);
                 }} />

          <button type="submit" disabled={busy}>
            {busy ? 'Guardando...' : 'Registrar incidente'}
          </button>
        </form>
      )}

      {list.length > 0 && (
        <>
          <h4>Historial</h4>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Fecha</th><th>Tipo</th><th>Severidad</th>
                <th>Descripción</th><th>Estado</th><th></th>
              </tr>
            </thead>
            <tbody>
              {list.map(i => (
                <tr key={i.id}>
                  <td>{i.incident_date?.slice(0,10)} {i.incident_time}</td>
                  <td><small>{i.incident_type}</small></td>
                  <td>
                    <span className={`badge badge-${
                      i.severity === 'grave' ? 'rechazada'
                      : i.severity === 'moderada' ? 'pendiente'
                      : 'aprobada'
                    }`}>{i.severity}</span>
                  </td>
                  <td><small>{i.description}</small></td>
                  <td><span className={`badge badge-${i.status === 'cerrado' ? 'aprobada' : 'pendiente'}`}>{i.status}</span></td>
                  <td>
                    {['admin','enfermeria'].includes(user?.role) && i.status !== 'cerrado' && (
                      <button className="btn-ok" onClick={() => closeIncident(i.id)}>Cerrar</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}