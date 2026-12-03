import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function ClassroomInventory({ classroomId }) {
  const { user } = useAuth();
  const [types, setTypes] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [lowStock, setLowStock] = useState([]);

  // Admin ve; cuidador (encargado) edita. Enfermería solo ve.
  const canEdit = ['admin', 'cuidador'].includes(user?.role);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.supplies.types(),
      api.feeding.inventory.list(classroomId),
      api.feeding.inventory.alerts(classroomId),
    ])
      .then(([t, inv, alerts]) => {
        setTypes(t.supplyTypes);
        setRows(inv.inventory);
        setLowStock(alerts.lowStock);
      })
      .catch(e => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false));
  };
  useEffect(load, [classroomId]);

  const updateRow = (supplyTypeId, patch) =>
    setRows(rs => rs.map(r => (r.supply_type_id === supplyTypeId ? { ...r, ...patch } : r)));

  const addRow = (supplyTypeId) => {
    if (rows.some(r => r.supply_type_id === supplyTypeId)) return;
    const t = types.find(x => x.id === supplyTypeId);
    setRows(rs => [...rs, {
      supply_type_id: supplyTypeId, name: t?.name, quantity: 0, min_quantity: 0,
    }]);
  };

  const save = async () => {
    setMsg({ type: '', text: '' });
    try {
      const items = rows.map(r => ({
        supply_type_id: r.supply_type_id,
        quantity: Number(r.quantity) || 0,
        min_quantity: Number(r.min_quantity) || 0,
      }));
      const res = await api.feeding.inventory.set(classroomId, items);
      setLowStock(res.lowStock || []);
      setMsg({ type: 'ok', text: 'Inventario actualizado' });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    }
  };

  if (loading) return <p>Cargando inventario...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Inventario del salón</h3>
      <p style={{ fontSize: '.85rem', color: '#666' }}>
        El encargado lleva el inventario de leche, pañales, ropa, etc.
        Si un insumo baja del mínimo, se avisa al padre para que lo traiga.
      </p>
      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {lowStock.length > 0 && (
        <div style={{ background: '#fef3c7', padding: '.5rem .75rem', borderRadius: 8 }}>
          ⚠️ <strong>Insumos bajos:</strong>{' '}
          {lowStock.map(l => `${l.name} (${l.quantity}/${l.min_quantity})`).join(', ')}
        </div>
      )}

      <table className="admin-table">
        <thead>
          <tr>
            <th>Insumo</th><th>Cantidad</th><th>Mínimo</th><th>Estado</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.supply_type_id}>
              <td>{r.name}</td>
              <td>
                <input type="number" min="0" value={r.quantity}
                       disabled={!canEdit}
                       onChange={e => updateRow(r.supply_type_id, { quantity: e.target.value })}
                       style={{ width: 80 }} />
              </td>
              <td>
                <input type="number" min="0" value={r.min_quantity}
                       disabled={!canEdit}
                       onChange={e => updateRow(r.supply_type_id, { min_quantity: e.target.value })}
                       style={{ width: 80 }} />
              </td>
              <td>
                {Number(r.quantity) <= Number(r.min_quantity)
                  ? <span className="badge badge-rechazada">Bajo</span>
                  : <span className="badge badge-aprobada">OK</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {canEdit && (
        <>
          <div style={{ display: 'flex', gap: '.5rem', marginTop: '.5rem' }}>
            <select onChange={e => { addRow(Number(e.target.value)); e.target.value = ''; }}>
              <option value="">Agregar insumo...</option>
              {types
                .filter(t => !rows.some(r => r.supply_type_id === t.id))
                .map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <button onClick={save}>Guardar inventario</button>
          </div>
        </>
      )}
    </div>
  );
}