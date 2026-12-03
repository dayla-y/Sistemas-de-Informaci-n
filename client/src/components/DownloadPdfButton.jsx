import { useState } from 'react';

export default function DownloadPdfButton({ url, label = 'Descargar PDF', filename }) {
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    setBusy(true);
    try {
      const res = await fetch(url, { credentials: 'include' });
      
      if (!res.ok) {
        // Si el backend devuelve error (ej. 404 o 401), intentamos leer el JSON
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || `Error ${res.status}: No se pudo generar el PDF`);
      }

      // Si es exitoso, descargamos el Blob
      const blob = await res.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename || 'documento.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(link.href);
    } catch (e) {
      console.error(e);
      alert(e.message); // Te mostrará una alerta con el error real
    } finally {
      setBusy(false); // <-- ESTO FALTABA (o fallaba). Siempre quita el "Generando..."
    }
  };

  return (
    <button onClick={handleClick} disabled={busy} className="btn-ok">
      📄 {busy ? 'Generando...' : label}
    </button>
  );
}