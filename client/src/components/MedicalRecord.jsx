import { useEffect, useState } from 'react';
import { api } from '../api';

export default function MedicalRecord({ childId }) {
  const [record, setRecord] = useState(null);
  const [meds, setMeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const [form, setForm] = useState({
    blood_type: '', allergies: '', dietary_restrictions: '',
    has_prescription: false, prescription_ref: '', prescription_valid_until: '', notes: ''
  });
  const [med, setMed] = useState({
    name: '', dose: '', schedule: '', start_date: '', end_date: '', notes: ''
  });

  const load = () => {
    api.medical.get(childId)
      .then(({ record, medications }) => {
        setRecord(record);
        setMeds(medications);
        if (record) {
          setForm({
            blood_type: record.blood_type || '',
            allergies: record.allergies || '',
            dietary_restrictions: record.dietary_restrictions || '',
            has_prescription: !!record.has_prescription,
            prescription_ref: record.prescription_ref || '',
            prescription_valid_until: record.prescription_valid_until?.slice(0, 10) || '',
            notes: record.notes || ''
          });
        }
      })
      .catch((e) => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false));
  };
  useEffect(load, [childId]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const saveRecord = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    try {
      await api.medical.upsert(childId, form);
      setMsg({ type: 'ok', text: 'Expediente guardado' });
      load();
    } catch (e) { setMsg({ type: 'error', text: e.message }); }
  };

  const addMed = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    try {
      await api.medical.addMedication(childId, med);
      setMsg({ type: 'ok', text: 'Medicamento registrado' });
      setMed({ name: '', dose: '', schedule: '', start_date: '', end_date: '', notes: '' });
      load();
    } catch (e) { setMsg({ type: 'error', text: e.message }); }
  };

  const removeMed = async (id) => {
    if (!window.confirm('¿Eliminar medicamento?')) return;
    await api.medical.removeMedication(childId, id);
    load();
  };

  if (loading) return <p>Cargando expediente...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Expediente médico</h3>
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      <form onSubmit={saveRecord} style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
        <label>Tipo de sangre</label>
        <input name="blood_type" value={form.blood_type} onChange={handleChange} placeholder="Ej. O+" />

        <label>Alergias</label>
        <textarea name="allergies" value={form.allergies} onChange={handleChange} rows={2} />

        <label>Restricciones alimenticias</label>
        <textarea name="dietary_restrictions" value={form.dietary_restrictions} onChange={handleChange} rows={2}
                  placeholder="Ej. no dar leche por 3 días (requiere receta)" />

        <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
          <input type="checkbox" name="has_prescription" checked={form.has_prescription} onChange={handleChange} />
          Tiene receta médica vigente
        </label>

        {form.has_prescription && (
          <>
            <label>Referencia / folio de receta</label>
            <input name="prescription_ref" value={form.prescription_ref} onChange={handleChange} required />
            <label>Vigente hasta</label>
            <input type="date" name="prescription_valid_until" value={form.prescription_valid_until} onChange={handleChange} required />
          </>
        )}

        <label>Notas</label>
        <textarea name="notes" value={form.notes} onChange={handleChange} rows={2} />

        <button type="submit">Guardar expediente</button>
      </form>

      {/* {record?.has_prescription && (
        <div style={{ marginTop: '1rem' }}>
          <h4>Medicamentos</h4>
          {meds.length === 0 && <p style={{ color: '#888' }}>Sin medicamentos registrados.</p>}
          {meds.length > 0 && (
            <table className="admin-table">
              <thead>
                <tr><th>Nombre</th><th>Dosis</th><th>Horario</th><th>Periodo</th><th></th></tr>
              </thead>
              <tbody>
                {meds.map((m) => (
                  <tr key={m.id}>
                    <td>{m.name}</td>
                    <td>{m.dose}</td>
                    <td>{m.schedule}</td>
                    <td>{m.start_date?.slice(0,10)} → {m.end_date?.slice(0,10) || '—'}</td>
                    <td><button className="btn-danger" onClick={() => removeMed(m.id)}>Quitar</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <form onSubmit={addMed} style={{ display: 'flex', flexDirection: 'column', gap: '.5rem', marginTop: '.75rem' }}>
            <input placeholder="Nombre del medicamento" value={med.name} onChange={(e)=>setMed({...med,name:e.target.value})} required />
            <input placeholder="Dosis (ej. 5 ml)" value={med.dose} onChange={(e)=>setMed({...med,dose:e.target.value})} required />
            <input placeholder="Horario (ej. cada 8 h)" value={med.schedule} onChange={(e)=>setMed({...med,schedule:e.target.value})} required />
            <label>Inicio del tratamiento</label>
            <input type="date" value={med.start_date} onChange={(e)=>setMed({...med,start_date:e.target.value})} required />
            <label>Fin del tratamiento (opcional)</label>
            <input type="date" value={med.end_date} onChange={(e)=>setMed({...med,end_date:e.target.value})} />
            <button type="submit">Agregar medicamento</button>
          </form>
        </div>
      )} */}
    </div>
  );
}