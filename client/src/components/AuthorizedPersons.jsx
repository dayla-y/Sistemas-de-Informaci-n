import { useEffect, useState } from 'react';
import { api } from '../api';

const MAX = 2;

export default function AuthorizedPersons({ childId }) {
  const [list, setList] = useState([]);
  const [form, setForm] = useState({ full_name: '', relationship: '', phone: '', id_number: '' });
  const [error, setError] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);

  const load = () => {
    api.authorized.list(childId)
      .then(({ authorized }) => setList(authorized))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [childId]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    try {
      const res = await api.authorized.add(childId, form);
      setMsg({ type: 'ok', text: 'Persona autorizada agregada correctamente' });
      setForm({ full_name: '', relationship: '', phone: '', id_number: '' });
      load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    }
  };

  const handleRemove = async (id) => {
    if (!window.confirm('¿Eliminar esta persona autorizada?')) return;
    await api.authorized.remove(childId, id);
    load();
  };

  if (loading) return <p>Cargando personas autorizadas...</p>;

  return (
    <div className="subform" style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
      <h3>Personas autorizadas ({list.length}/{MAX})</h3>
      <p style={{ fontSize: '.85rem', color: '#666' }}>
        Solo pueden recoger al niño estas personas (máx. 2). Cada una recibe un gafete único.
      </p>

      {error && <p className="error">{error}</p>}

      {list.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr><th>Nombre</th><th>Parentesco</th><th>Teléfono</th><th>Gafete</th><th></th></tr>
          </thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id}>
                <td>{p.full_name}</td>
                <td>{p.relationship}</td>
                <td>{p.phone}</td>
                <td><code>{p.badge_code}</code></td>
                <td>
                  <button className="btn-danger" onClick={() => handleRemove(p.id)}>
                    Quitar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {list.length < MAX ? (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '.5rem', marginTop: '.75rem' }}>
          <input name="full_name" placeholder="Nombre completo" value={form.full_name} onChange={handleChange} required />
          <input name="relationship" placeholder="Parentesco (ej. abuela, tío)" value={form.relationship} onChange={handleChange} required />
          <input name="phone" placeholder="Teléfono" value={form.phone} onChange={handleChange} required />
          <input name="id_number" placeholder="Identificación (opcional)" value={form.id_number} onChange={handleChange} />
          <button type="submit">Agregar persona autorizada</button>
          {msg.text && <p className={msg.type}>{msg.text}</p>}
        </form>
      ) : (
        <p style={{ color: '#888' }}>Se alcanzó el máximo de {MAX} personas autorizadas.</p>
      )}
    </div>
  );
}