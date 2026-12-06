import { useEffect, useState } from 'react';
import { api } from '../api';
import DownloadPdfButton from './DownloadPdfButton';

export default function PickupPanel({ childId }) {
  const [status, setStatus] = useState(null);
  const [mode, setMode] = useState('manual'); // 'manual' | 'nfc' | 'huella'
  const [form, setForm] = useState({
    person_name: '', person_id_number: '', token: '', ok: false, notes: '',
  });
  const [validation, setValidation] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [pdfReady, setPdfReady] = useState(null);

  const load = () => {
    api.children.status(childId)
      .then(setStatus)
      .catch(e => setMsg({ type: 'error', text: e.message }));
  };
  useEffect(load, [childId]);

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const validate = async () => {
    setBusy(true);
    setValidation(null);
    setMsg({ type: '', text: '' });
    try {
      const res = await api.pickup.validate(childId, {
        person_name: form.person_name || undefined,
        person_id_number: form.person_id_number || undefined,
        token: form.token || undefined,
        method: mode,
      });
      setValidation(res);
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };
  const descargarPdf = async (url, filename) => {
    try {
      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) throw new Error('No se pudo descargar');
      const blob = await res.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename || 'resumen.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(link.href);
    } catch (e) {
      console.error("Fallo la descarga automática", e);
    }
  };


  const authorize = async () => {
    setBusy(true);
    setMsg({ type: '', text: '' });
    setPdfReady(null);
    try {
      const body =
        mode === 'manual'
          ? {
              method: 'manual',
              person_name: form.person_name,
              person_id_number: form.person_id_number || undefined,
              notes: form.notes || undefined,
            }
          : {
              method: mode,             // 'nfc' | 'huella'
              ok: form.ok === true,
              token: form.token || undefined,
              person_name: form.person_name || undefined,
              person_id_number: form.person_id_number || undefined,
              notes: form.notes || undefined,
            };

      const res = await api.pickup.checkout(childId, body);
            setMsg({ type: 'ok', text: 'Salida autorizada y resumen diario generado' });
      
      const url = res.checkout?.pdfUrl;
      setPdfReady(url);
      if (url) {
        descargarPdf(url, `resumen_${childId}_${res.checkout.date}.pdf`);
      }
      setValidation(null);
      setForm({ person_name: '', person_id_number: '', token: '', ok: false, notes: '' });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };


  if (!status) return <p>Cargando estado...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Validación y salida</h3>

      <p>
        <strong>Estado:</strong>{' '}
        {status.isInside
          ? <span className="badge badge-aprobada">Dentro de la guardería</span>
          : <span className="badge badge-rechazada">Fuera</span>}
      </p>

      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {status.isInside && (
        <>
          <label>Modo de registro</label>
          <select value={mode} onChange={e => setMode(e.target.value)}>
            <option value="manual">Manual (nombre + ID)</option>
            <option value="nfc">Lector NFC (ESP32)</option>
            <option value="huella">Lector de huella</option>
          </select>

          {mode === 'manual' ? (
            <>
              <input placeholder="Nombre de quien recoge *"
                     value={form.person_name}
                     onChange={e => setField('person_name', e.target.value)} />
              <input placeholder="Identificación (opcional)"
                     value={form.person_id_number}
                     onChange={e => setField('person_id_number', e.target.value)} />
            </>
          ) : (
            <>
              <input placeholder="Token / UID del lector"
                     value={form.token}
                     onChange={e => setField('token', e.target.value)} />
              <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
                <input type="checkbox" checked={form.ok}
                       onChange={e => setField('ok', e.target.checked)} />
                Lectura exitosa (ok=true) — para probar sin hardware
              </label>
              <input placeholder="Nombre (si el lector lo resuelve, opcional)"
                     value={form.person_name}
                     onChange={e => setField('person_name', e.target.value)} />
            </>
          )}

          <textarea placeholder="Notas" rows={2} value={form.notes}
                    onChange={e => setField('notes', e.target.value)} />

          <div style={{ display: 'flex', gap: '.5rem' }}>
            <button onClick={validate} disabled={busy}>Validar persona</button>
            <button className="btn-ok" onClick={authorize} disabled={busy}>
              {busy ? 'Procesando...' : 'Autorizar salida'}
            </button>
          </div>

          {validation && (
            <div style={{
              padding: '.5rem .75rem', borderRadius: 8, marginTop: '.5rem',
              background: validation.allowed ? '#d1fae5' : '#fee2e2',
              color: validation.allowed ? '#065f46' : '#991b1b',
              fontSize: '.85rem',
            }}>
              {validation.allowed ? '✅ Autorizado' : '🚫 No autorizado'}
              {validation.authorizedPerson && (
                <div>Persona: {validation.authorizedPerson.full_name} ({validation.authorizedPerson.relationship})</div>
              )}
              {validation.restrainingOrder && (
                <div>⚠️ Restricción: {validation.restrainingOrder.order_number}</div>
              )}
              {validation.reason && <div>Motivo: {validation.reason}</div>}
            </div>
          )}
        </>
      )}

      {pdfReady && (
        <div style={{ marginTop: '.75rem' }}>
          <DownloadPdfButton
            url={pdfReady}
            label="Descargar resumen diario (PDF)"
            filename={`resumen_${childId}.pdf`}
          />
        </div>
      )}

      {!status.isInside && status.todayPdf && (
        <div style={{ marginTop: '.75rem' }}>
          <p style={{ fontSize: '.85rem', color: '#666' }}>
            Resumen del día generado el {new Date(status.todayPdf.generatedAt).toLocaleString('es-MX')}
          </p>
          <DownloadPdfButton
            url={status.todayPdf.url}
            label="Ver resumen del día (PDF)"
            filename={`resumen_${childId}.pdf`}
          />
        </div>
      )}
    </div>
  );
}