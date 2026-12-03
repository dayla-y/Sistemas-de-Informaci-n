import { useEffect, useState } from 'react';
import { api } from '../api';
import DownloadPdfButton from './DownloadPdfButton';

export default function CheckoutPanel({ childId }) {
  const [status, setStatus] = useState(null);
  const [form, setForm] = useState({ picked_up_by: '', picked_up_by_id_number: '', notes: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [pdfReady, setPdfReady] = useState(null);

  const load = () => {
    api.children.status(childId)
      .then(setStatus)
      .catch(e => setMsg({ type: 'error', text: e.message }));
  };
  useEffect(load, [childId]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    setPdfReady(null);
    try {
      const res = await api.checkins.checkout(childId, null, form);
      // Asumimos que api.checkins.checkout llama a POST /api/children/:id/checkouts/authorize
      setMsg({ type: 'ok', text: 'Salida autorizada y resumen diario generado' });
      setPdfReady(res.checkout?.pdfUrl || null);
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
      <h3>Salida del menor</h3>

      <p>
        <strong>Estado:</strong>{' '}
        {status.isInside
          ? <span className="badge badge-aprobada">Dentro de la guardería</span>
          : <span className="badge badge-rechazada">Fuera</span>}
      </p>

      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {status.isInside && (
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
          <label>¿Quién recoge? *</label>
          <input value={form.picked_up_by}
                 onChange={e => setForm(f => ({ ...f, picked_up_by: e.target.value }))}
                 required />
          <label>Identificación (opcional)</label>
          <input value={form.picked_up_by_id_number}
                 onChange={e => setForm(f => ({ ...f, picked_up_by_id_number: e.target.value }))} />
          <label>Notas</label>
          <textarea rows={2} value={form.notes}
                    onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          <button type="submit" disabled={busy}>
            {busy ? 'Autorizando...' : 'Autorizar salida y generar resumen'}
          </button>
        </form>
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