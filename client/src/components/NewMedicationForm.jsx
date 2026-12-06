// components/NewMedicationForm.jsx

import { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function todayISO() {
  const d = new Date();
  // Ajustamos al timezone local
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
const EMPTY = {
  name: '', prescription_ref: '', dose: '',
  dose_quantity: '', dose_unit: 'ml', administration_route: 'oral',
  schedule: '', times_per_day: '', schedule_times: '',
  start_date: todayISO(), 
  end_date: '', prescribed_by: '', notes: '',
};

export default function NewMedicationForm({ childId, onCreated }) {
  const { user } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const canCreate = ['admin', 'enfermeria'].includes(user?.role);
  if (!canCreate) return null;

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await api.medications.create(childId, {
        ...form,
        dose_quantity: form.dose_quantity ? Number(form.dose_quantity) : null,
        times_per_day: form.times_per_day ? Number(form.times_per_day) : null,
        end_date: form.end_date || null,
      });
      setMsg({
        type: 'ok',
        text: `Medicamento registrado. Dosis programadas: ${res.dosesGenerated}`,
      });
      setForm({ ...EMPTY, start_date: todayISO() });
      onCreated?.();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="subform"
          style={{ marginTop: '.75rem', paddingTop: '.75rem', borderTop: '1px dashed #ddd' }}>
      <h4>Registrar nuevo medicamento (requiere receta vigente)</h4>
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      <input placeholder="Nombre del medicamento *" value={form.name}
             onChange={e => setField('name', e.target.value)} required />
      <input placeholder="Folio / referencia de receta" value={form.prescription_ref}
             onChange={e => setField('prescription_ref', e.target.value)} />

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

      <label style={{ fontSize: '.85rem', fontWeight: 'bold', marginTop: '.5rem' }}>
        Horarios exactos de administración *
      </label>
      <input placeholder="Ej. 08:00, 14:00, 20:00" value={form.schedule_times}
             onChange={e => setField('schedule_times', e.target.value)} required 
             title="Usa formato de 24 horas separado por comas. El backend necesita esto para generar las dosis." />
      
      <input type="number" placeholder="Veces al día (opcional)" value={form.times_per_day}
             onChange={e => setField('times_per_day', e.target.value)} />

      <div style={{ display: 'flex', gap: '.5rem' }}>
        <div style={{ flex: 1 }}>
          <label>Inicio *</label>
          <input type="date" value={form.start_date}
                 onChange={e => setField('start_date', e.target.value)} required />
        </div>
        <div style={{ flex: 1 }}>
          <label>Fin (opcional)</label>
          <input type="date" value={form.end_date}
                 onChange={e => setField('end_date', e.target.value)} />
        </div>
      </div>

      <input placeholder="Médico que prescribe" value={form.prescribed_by}
             onChange={e => setField('prescribed_by', e.target.value)} />
      <textarea placeholder="Notas" rows={2} value={form.notes}
                onChange={e => setField('notes', e.target.value)} />

      <button type="submit" disabled={busy}>
        {busy ? 'Guardando...' : 'Registrar medicamento'}
      </button>
    </form>
  );
}