import { useEffect, useState } from 'react';
import { api } from '../api';
import DownloadPdfButton from '../components/DownloadPdfButton';

export default function PickupReports() {
  const [pdfs, setPdfs] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Fecha local correcta
  const hoy = new Date();
  const fechaHoy = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;

  const [filter, setFilter] = useState({ from: fechaHoy, to: fechaHoy });
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    api.pickup.listDailyPdfs(filter)
      .then((data) => {
        console.log("Respuesta de PDFs:", data);
        setPdfs(data.pdfs || []);
      })
      .catch(e => {
        console.error("Error en fetch:", e);
        setError(e.message);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, [filter]);

  return (
    <div className="card" style={{ maxWidth: 1000 }}>
      <h2>Reportes de Salida (PDFs)</h2>
      
      <div className="toolbar" style={{ flexWrap: 'wrap', gap: '.5rem', marginBottom: '1rem' }}>
        <label>Desde:</label>
        <input type="date" value={filter.from} onChange={e => setFilter(f => ({ ...f, from: e.target.value }))} />
        <label>Hasta:</label>
        <input type="date" value={filter.to} onChange={e => setFilter(f => ({ ...f, to: e.target.value }))} />
      </div>

      {loading && <p>Cargando reportes...</p>}
      
      {error && <p style={{ color: 'red', background: '#fee2e2', padding: '1rem', borderRadius: 8 }}>{error}</p>}
      
      {!loading && !error && pdfs.length === 0 && (
        <p style={{ color: '#888' }}>No hay reportes generados en este rango de fechas.</p>
      )}

      {!loading && pdfs.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Niño</th>
              <th>Fecha</th>
              <th>Estado</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {pdfs.map(p => (
              <tr key={p.id}>
                <td>{p.last_name}, {p.first_name}</td>
                <td>{p.summary_date?.slice(0,10)}</td>
                <td>
                  <span className="badge badge-aprobada">{p.status}</span>
                </td>
                <td>
                  <DownloadPdfButton 
                    url={`/api/children/${p.child_id}/daily-summary.pdf?date=${p.summary_date}`}
                    label="Descargar PDF"
                    filename={`resumen_${p.last_name}_${p.summary_date}.pdf`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}