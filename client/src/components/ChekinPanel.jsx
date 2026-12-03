import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const EMPTY_INJURY = { body_zone: '', injury_type: '', severity: 'leve', description: '', photo_url: '' };

export default function CheckinPanel({ child, onCheckin }) {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    dropped_off_by: '', dropped_off_relationship: '', dropped_off_id_number: '',
    has_visible_injuries: false, injuries_notes: '', injuries: [],
  });
  const [requiredSupplies, setRequiredSupplies] = useState([]);
  const [delivered, setDelivered] = useState({});   // supply_type_id → cantidad

  const canReceive = ['admin', 'enfermeria'].includes(user?.role);

  const load = () => {
    api.checkins.list(child.id)
      .then(({ checkins }) => setList(checkins))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [child.id]);

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const addInjuryRow = () =>
    setForm(f => ({ ...f, injuries: [...f.injuries, { ...EMPTY_INJURY }], has_visible_injuries: true }));

  const updateInjury = (i, k, v) =>
    setForm(f => {
      const copy = [...f.injuries];
      copy[i] = { ...copy[i], [k]: v };
      return { ...f, injuries: copy };
    });

  const removeInjury = (i) =>
    setForm(f => {
      const injuries = f.injuries.filter((_, idx) => idx !== i);
      return { ...f, injuries, has_visible_injuries: injuries.length > 0 };
    });
    useEffect(() => {
    api.supplies.getForChild(child.id).then(({ requiredSupplies }) => {
      setRequiredSupplies(requiredSupplies);
      const init = {};
      requiredSupplies.forEach(r => { init[r.supply_type_id] = r.quantity_required; });
      setDelivered(init);
    });
  }, [child.id]);

  const onPhoto = (i, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateInjury(i, 'photo_url', reader.result); // base64 simulado
    reader.readAsDataURL(file);
  };
  

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      // 1. Transformamos el objeto 'delivered' al arreglo que espera el backend
      const suppliesPayload = Object.keys(delivered).map(supply_type_id => ({
        supply_type_id: Number(supply_type_id),
        quantity_delivered: Number(delivered[supply_type_id]) || 0
      }));

      // 2. Enviamos el formulario JUNTO con los insumos
      await api.checkins.create(child.id, {
        ...form,
        supplies: suppliesPayload
      });
      
      setForm({
        dropped_off_by: '', dropped_off_relationship: '', dropped_off_id_number: '',
        has_visible_injuries: false, injuries_notes: '', injuries: [],
      });
      
      const init = {};
      requiredSupplies.forEach(r => { init[r.supply_type_id] = r.quantity_required; });
      setDelivered(init);

      load();
      onCheckin?.();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  if (loading) return <p>Cargando recepciones...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Recepción del día</h3>
      {error && <p className="error">{error}</p>}

      {canReceive && (
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
          <h4>Quién entrega</h4>
          <input placeholder="Nombre de quien entrega *" value={form.dropped_off_by}
                 onChange={e => setField('dropped_off_by', e.target.value)} required />
          <input placeholder="Parentesco *" value={form.dropped_off_relationship}
                 onChange={e => setField('dropped_off_relationship', e.target.value)} required />
          <input placeholder="Identificación (opcional)" value={form.dropped_off_id_number}
                 onChange={e => setField('dropped_off_id_number', e.target.value)} />

          <h4>Inspección física</h4>
          <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
            <input type="checkbox" checked={form.has_visible_injuries}
                   onChange={e => setField('has_visible_injuries', e.target.checked)} />
            Se observan golpes / lesiones visibles
          </label>

          {form.has_visible_injuries && (
            <>
              <textarea placeholder="Notas generales de la inspección"
                        value={form.injuries_notes}
                        onChange={e => setField('injuries_notes', e.target.value)} rows={2} />

              {form.injuries.map((inj, i) => (
                <div key={i} style={{ border: '1px solid #eee', borderRadius: 8, padding: '.5rem', display: 'flex', flexDirection: 'column', gap: '.35rem' }}>
                  <input placeholder="Zona del cuerpo (ej. brazo derecho) *"
                         value={inj.body_zone} onChange={e => updateInjury(i, 'body_zone', e.target.value)} required />
                  <input placeholder="Tipo de lesión (raspadura, moretón...) *"
                         value={inj.injury_type} onChange={e => updateInjury(i, 'injury_type', e.target.value)} required />
                  <select value={inj.severity} onChange={e => updateInjury(i, 'severity', e.target.value)}>
                    <option value="leve">Leve</option>
                    <option value="moderada">Moderada</option>
                    <option value="grave">Grave</option>
                  </select>
                  <textarea placeholder="Descripción" value={inj.description}
                            onChange={e => updateInjury(i, 'description', e.target.value)} rows={2} />
                  <input type="file" accept="image/*" onChange={e => onPhoto(i, e.target.files?.[0])} />
                  {inj.photo_url && (
                    <img src={inj.photo_url} alt="lesión" style={{ maxWidth: 120, borderRadius: 6 }} />
                  )}
                  <button type="button" className="btn-danger" onClick={() => removeInjury(i)}>Quitar lesión</button>
                </div>
              ))}

              <button type="button" onClick={addInjuryRow}>Agregar otra lesión</button>
            </>
          )}
          {requiredSupplies.length > 0 && (
            <>
              <h4>Insumos entregados</h4>
              {requiredSupplies.map(r => (
                <label key={r.supply_type_id} style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
                  {r.name} (req. {r.quantity_required})
                  <input type="number" min="0" value={delivered[r.supply_type_id] ?? 0}
                        onChange={e => setDelivered(d => ({ ...d, [r.supply_type_id]: e.target.value }))}
                        style={{ width: 80 }} />
                </label>
              ))}
            </>
          )} {error && <p className="error">{error}</p>}

          <button type="submit" disabled={busy}>
            {busy ? 'Registrando...' : 'Registrar recepción'}
          </button>
        </form>

      )}
      

      {list.length > 0 && (
        <>
          <h4>Historial de recepciones</h4>
          <table className="admin-table">
            <thead>
              <tr><th>Fecha</th><th>Entregó</th><th>Edad (meses)</th><th>Lesiones</th><th>Salida</th></tr>
            </thead>
            <tbody>
              {list.map(c => (
                <tr key={c.id}>
                  <td>{new Date(c.checked_in_at.replace(' ', 'T')).toLocaleString('es-MX', { timeZone: 'UTC' })}</td>
                  <td>{c.dropped_off_by} <small>({c.dropped_off_relationship})</small></td>
                  <td>{c.age_months_at_checkin}</td>
                  <td>
                    {c.has_visible_injuries ? (
                      <span className="badge badge-rechazada">{c.injuries.length} lesión(es)</span>
                    ) : <span className="badge badge-aprobada">Sin lesiones</span>}
                    {c.injuries.map(inj => (
                      <div key={inj.id} style={{ fontSize: '.75rem' }}>
                        {inj.body_zone}: {inj.injury_type} ({inj.severity})
                        {inj.photo_url && <img src={inj.photo_url} alt="" style={{ maxWidth: 40, marginLeft: 6, borderRadius: 4 }} />}
                      </div>
                    ))}
                  </td>
                  <td>{c.checked_out_at ? new Date(c.checked_out_at).toLocaleString('es-MX') : '—'}</td>
                </tr>
              ))}
              
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}