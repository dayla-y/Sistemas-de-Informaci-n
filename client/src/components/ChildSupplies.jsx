import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function ChildSupplies({ childId }) {
  const { user } = useAuth();
  const [types, setTypes] = useState([]);
  const [rows, setRows] = useState([]);
  const [months, setMonths] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const canEdit = ['admin', 'enfermeria'].includes(user?.role);

  const load = () => {
    api.supplies.getForChild(childId)
      .then(({ applicableSupplyTypes, requiredSupplies, months }) => {
        setTypes(applicableSupplyTypes);
        setMonths(months);
        const map = new Map(requiredSupplies.map(r => [r.supply_type_id, r]));
        const merged = applicableSupplyTypes.map(t => map.get(t.id) || {
          supply_type_id: t.id, name: t.name, code: t.code,
          quantity_required: 0, is_active: false,
        });
        setRows(merged);
      })
      .catch(e => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false));
  };
  useEffect(load, [childId]);

  const updateRow = (id, patch) =>
    setRows(rs => rs.map(r => (r.supply_type_id === id ? { ...r, ...patch } : r)));

  const save = async () => {
    setMsg({ type: '', text: '' });
    try {
      const supplies = rows
        .filter(r => Number(r.quantity_required) > 0)
        .map(r => ({
          supply_type_id: r.supply_type_id,
          quantity_required: Number(r.quantity_required),
        }));
      await api.supplies.setForChild(childId, supplies);
      setMsg({ type: 'ok', text: 'Insumos guardados' });
      load();
    } catch (e) { setMsg({ type: 'error', text: e.message }); }
  };

  if (loading) return <p>Cargando insumos...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Insumos obligatorios {months != null && <small>(edad: {months} meses)</small>}</h3>
      <p style={{ fontSize: '.85rem', color: '#666' }}>
        Marca los insumos que la familia debe entregar para poder recibir al menor.
        Si falta alguno, no se le deja entrar.
      </p>
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      <table className="admin-table">
        <thead>
          <tr><th>Insumo</th><th>Cantidad requerida</th><th></th></tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.supply_type_id}>
              <td>{r.name}</td>
              <td>
                <input
                  type="number" min="0"
                  value={r.quantity_required}
                  onChange={e => updateRow(r.supply_type_id, { quantity_required: e.target.value })}
                  disabled={!canEdit}
                  style={{ width: 80 }}
                />
              </td>
              <td>
                {Number(r.quantity_required) > 0
                  ? <span className="badge badge-aprobada">Obligatorio</span>
                  : <span className="badge">Opcional</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {canEdit && <button onClick={save}>Guardar insumos</button>}
    </div>
  );
}