import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const CANALIZATION_OPTIONS = [
  { value: 'llamada_padres',    label: 'Llamada a padres' },
  { value: 'salida_anticipada', label: 'Salida anticipada' },
  { value: 'traslado_medico',   label: 'Traslado médico' },
  { value: 'ambulancia',        label: 'Ambulancia' },
];

export default function NursingBoard() {
  const { user } = useAuth();
  const [filter, setFilter] = useState('pendiente');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [msg, setMsg] = useState({ id: null, type: '', text: '' });
  const [expanded, setExpanded] = useState(null);
  const [attendForm, setAttendForm] = useState({
    attention_notes: '',
    parents_notified: false,
    parents_pickup_required: false,
    canalization_type: '',
    canalization_notes: '',
  });

  const canAttend = ['admin', 'enfermeria'].includes(user?.role);

  const load = () => {
    setLoading(true);
    setError('');
    api.nursing.reports.list(filter ? { status: filter } : {})
      .then(({ reports }) => setItems(reports))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [filter]);

  const attend = async (id) => {
    setBusyId(id);
    setMsg({ id: null, type: '', text: '' });
    try {
      await api.nursing.reports.attend(id, attendForm);
      setItems(prev => prev.filter(r => r.id !== id));
      setExpanded(null);
      setMsg({ id, type: 'ok', text: 'Reporte atendido' });
    } catch (e) {
      setMsg({ id, type: 'error', text: e.message });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 1000 }}>
      <h2>Bandeja de enfermería</h2>

      <div className="toolbar">
        <label>Estado:</label>
        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">Todos</option>
          <option value="pendiente">Pendientes</option>
          <option value="atendido">Atendidos</option>
          <option value="derivado_a_padres">Derivados a padres</option>
        </select>
      </div>

      {loading && <p>Cargando...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && items.length === 0 && (
        <p style={{ color: '#888' }}>No hay reportes para mostrar.</p>
      )}

      {!loading && items.map(r => (
        <div key={r.id} style={{
          border: '1px solid #eee', borderRadius: 8,
          padding: '.75rem', marginTop: '.5rem',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '.5rem' }}>
            <div>
              <strong>{r.last_name}, {r.first_name}</strong>{' '}
              <span className={`badge badge-${
                r.severity === 'grave' ? 'rechazada'
                : r.severity === 'moderada' ? 'pendiente'
                : 'aprobada'
              }`}>{r.severity}</span>{' '}
              <span className={`badge badge-${r.status}`}>{r.status}</span>
            </div>
            <div><small>{new Date(r.created_at).toLocaleString('es-MX')}</small></div>
          </div>
          <p style={{ margin: '.35rem 0', fontSize: '.85rem' }}>{r.symptoms}</p>
          {r.attention_notes && (
            <p style={{ margin: '.35rem 0', fontSize: '.85rem', color: '#444' }}>
              <strong>Atención:</strong> {r.attention_notes}
            </p>
          )}
          {r.canalization_type && (
            <p style={{ margin: '.35rem 0', fontSize: '.85rem', color: '#92400e' }}>
              <strong>Canalización:</strong> {r.canalization_type}
              {r.canalization_notes ? ` — ${r.canalization_notes}` : ''}
            </p>
          )}

          {canAttend && r.status === 'pendiente' && (
            <>
              <button
                onClick={() => setExpanded(expanded === r.id ? null : r.id)}
                style={{ marginTop: '.35rem' }}
              >
                {expanded === r.id ? 'Cancelar' : 'Atender'}
              </button>

              {expanded === r.id && (
                <div style={{ marginTop: '.5rem', display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
                  <label>Notas de atención</label>
                  <textarea rows={2} value={attendForm.attention_notes}
                            onChange={e => setAttendForm(f => ({ ...f, attention_notes: e.target.value }))} />

                  <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
                    <input type="checkbox" checked={attendForm.parents_notified}
                           onChange={e => setAttendForm(f => ({ ...f, parents_notified: e.target.checked }))} />
                    Se avisó a los padres
                  </label>

                  <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
                    <input type="checkbox" checked={attendForm.parents_pickup_required}
                           onChange={e => setAttendForm(f => ({ ...f, parents_pickup_required: e.target.checked }))} />
                    Padres deben recoger al menor
                  </label>

                  <label>Canalización</label>
                  <select value={attendForm.canalization_type}
                          onChange={e => setAttendForm(f => ({ ...f, canalization_type: e.target.value }))}>
                    <option value="">Sin canalización</option>
                    {CANALIZATION_OPTIONS.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>

                  {attendForm.canalization_type && (
                    <textarea rows={2} placeholder="Notas de canalización"
                              value={attendForm.canalization_notes}
                              onChange={e => setAttendForm(f => ({ ...f, canalization_notes: e.target.value }))} />
                  )}

                  <button className="btn-ok" disabled={busyId === r.id} onClick={() => attend(r.id)}>
                    {busyId === r.id ? 'Guardando...' : 'Confirmar atención'}
                  </button>
                </div>
              )}
            </>
          )}

          {msg.id === r.id && (
            <div className={msg.type} style={{ fontSize: '.8rem', marginTop: '.35rem' }}>
              {msg.text}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}