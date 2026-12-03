import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function ClassroomChangeRequestForm({ childId, currentClassroomId }) {
  const { user } = useAuth();
  const [classrooms, setClassrooms] = useState([]);
  const [pending, setPending] = useState(null);
  const [form, setForm] = useState({ to_classroom_id: '', reason: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const canRequest = ['admin', 'enfermeria', 'cuidador'].includes(user?.role);

  const load = () => {
    Promise.all([
      api.classrooms.list(),
      api.classroomChangeRequests.list({ childId }),
    ]).then(([cl, rq]) => {
      setClassrooms(cl.classrooms);
      setPending(rq.requests.find(r => r.status === 'pendiente') || null);
    }).catch(e => setMsg({ type: 'error', text: e.message }));
  };
  useEffect(load, [childId]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.to_classroom_id || !form.reason.trim()) return;
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      await api.classroomChangeRequests.create({
        child_id: childId,
        to_classroom_id: Number(form.to_classroom_id),
        reason: form.reason.trim(),
      });
      setForm({ to_classroom_id: '', reason: '' });
      setMsg({ type: 'ok', text: 'Solicitud enviada al administrador' });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  if (!canRequest) return null;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Solicitar cambio de salón</h3>

      {pending ? (
        <p style={{ color: '#92400e' }}>
          Ya hay una solicitud pendiente hacia <strong>{pending.to_code} — {pending.to_name}</strong>.
          Esperando revisión del administrador.
        </p>
      ) : (
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
          <select
            value={form.to_classroom_id}
            onChange={e => setForm({ ...form, to_classroom_id: e.target.value })}
            required
          >
            <option value="">Salón destino...</option>
            {classrooms
              .filter(c => c.id !== currentClassroomId)
              .map(c => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name} ({c.enrolled_count}/{c.capacity})
                </option>
              ))}
          </select>
          <textarea
            placeholder="Motivo del cambio *"
            rows={2}
            value={form.reason}
            onChange={e => setForm({ ...form, reason: e.target.value })}
            required
          />
          <button type="submit" disabled={busy}>
            {busy ? 'Enviando...' : 'Enviar solicitud'}
          </button>
        </form>
      )}

      {msg.text && <p className={msg.type}>{msg.text}</p>}
    </div>
  );
}