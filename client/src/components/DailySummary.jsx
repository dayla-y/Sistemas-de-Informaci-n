import { useEffect, useState } from 'react';
import { api } from '../api';

function todayISO() {
  const d = new Date();
  // Ajustamos al timezone local
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
export default function DailySummary({ childId }) {
  const [date, setDate] = useState(todayISO());
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api.daily.summary(childId, date)
      .then(({ summary }) => setSummary(summary))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [childId, date]);

  if (loading) return <p>Cargando resumen del día...</p>;
  if (error) return <p className="error">{error}</p>;
  if (!summary) return null;

  const { alerts, sections } = summary;
  const { attendance, checkin, meals, medications, activities, nursing, supplies } = sections;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Resumen del día</h3>
      <div className="toolbar">
        <label>Fecha:</label>
        <input type="date" max={todayISO()} value={date}
               onChange={e => setDate(e.target.value)} />
      </div>

      {/* ALERTAS ARRIBA: lo crítico primero */}
      {alerts.length > 0 && (
        <div style={{ marginBottom: '.75rem' }}>
          {alerts.map((a, i) => (
            <div key={i} style={{
              padding: '.5rem .75rem', borderRadius: 8, marginBottom: '.35rem',
              background: a.level === 'danger' ? '#fee2e2'
                        : a.level === 'warning' ? '#fef3c7'
                        : '#dbeafe',
              color: a.level === 'danger' ? '#991b1b'
                   : a.level === 'warning' ? '#92400e'
                   : '#1e40af',
              fontSize: '.85rem',
            }}>
              {a.level === 'danger' ? '🚨 ' : a.level === 'warning' ? '⚠️ ' : 'ℹ️ '}
              {a.text}
            </div>
          ))}
        </div>
      )}

      {/* ASISTENCIA */}
      <Section title="Asistencia">
        {attendance ? (
          <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
            <li>Estado: <strong>{attendance.status}</strong></li>
            {attendance.checkin_at && <li>Entrada: {new Date(attendance.checkin_at).toLocaleTimeString('es-MX')}</li>}
            {attendance.checkout_at && <li>Salida: {new Date(attendance.checkout_at).toLocaleTimeString('es-MX')}</li>}
            {attendance.notified_in_advance && (
              <li>Aviso previo: sí ({attendance.notification_method})</li>
            )}
          </ul>
        ) : <p style={{ color: '#888' }}>Sin registro de asistencia.</p>}
      </Section>

      {/* RECEPCIÓN */}
      <Section title="Recepción">
        {checkin ? (
          <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
            <li>Entregó: {checkin.dropped_off_by} ({checkin.dropped_off_relationship})</li>
            {checkin.picked_up_by && <li>Recogió: {checkin.picked_up_by}</li>}
            {checkin.has_visible_injuries ? (
              <li>Lesiones visibles: {checkin.injuries?.length || 0}</li>
            ) : <li>Sin lesiones visibles</li>}
          </ul>
        ) : <p style={{ color: '#888' }}>Sin check-in registrado.</p>}
      </Section>

      {/* ALIMENTACIÓN */}
      <Section title="Alimentación">
        {meals?.length ? (
          <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
            {meals.map((m, i) => (
              <li key={i}>
                <strong>{m.meal_name}</strong>: {m.ate ? 'comió' : 'no comió'}
                {m.ate && !m.ate_full && ' (no terminó)'}
                {m.asked_extra && (m.extra_served ? ' · extra servido' : ' · pidió extra, no se dio')}
              </li>
            ))}
          </ul>
        ) : <p style={{ color: '#888' }}>Sin comidas registradas.</p>}
      </Section>

      {/* MEDICAMENTOS */}
      {(medications?.doses?.length > 0 || medications?.events?.length > 0) && (
        <Section title="Medicamentos">
          {medications.doses.map((d, i) => (
            <div key={i} style={{ fontSize: '.85rem' }}>
              <strong>{d.scheduled_time}</strong> — {d.medication_name}:{' '}
              <span className={`badge badge-${d.status === 'administrada' ? 'aprobada' : 'pendiente'}`}>
                {d.status}
              </span>
            </div>
          ))}
          {medications.events.map((e, i) => (
            <div key={`e${i}`} style={{ fontSize: '.85rem', color: '#92400e' }}>
              Evento: {e.event_type} ({e.severity}) — {e.medication_name}
            </div>
          ))}
        </Section>
      )}

      {/* ACTIVIDADES */}
      <Section title="Actividades">
        {activities?.length ? (
          <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
            {activities.map((a, i) => (
              <li key={i}>
                {a.title} ({a.type_name}):{' '}
                {a.participated ? 'participó' : 'no participó'}
              </li>
            ))}
          </ul>
        ) : <p style={{ color: '#888' }}>Sin actividades registradas.</p>}
      </Section>

      {/* ENFERMERÍA */}
      {nursing?.length > 0 && (
        <Section title="Enfermería">
          {nursing.map((n, i) => (
            <div key={i} style={{ fontSize: '.85rem' }}>
              <strong>{n.symptoms}</strong> ({n.severity}) — {n.status}
              {n.parents_pickup_required && ' · Padres deben recoger'}
            </div>
          ))}
        </Section>
      )}

      {/* INSUMOS */}
      {supplies?.length > 0 && (
        <Section title="Insumos">
          <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
            {supplies.map((s, i) => (
              <li key={i}>{s.name}: {s.quantity}/{s.min_quantity} (bajo)</li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginTop: '.75rem' }}>
      <h4 style={{ margin: '0 0 .25rem', fontSize: '.95rem' }}>{title}</h4>
      {children}
    </div>
  );
}