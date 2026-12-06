// pages/PrenatalPreinscriptionForm.jsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../api';

const INITIAL = {
  is_born: false,
  expected_birth_date: '',
  guardian_name: '',
  guardian_phone: '',
  guardian_email: '',
  notes: '',
};

export default function PrenatalPreinscriptionForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [sending, setSending] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      await api.preinscriptions.create(form);
      setSuccess(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setSending(false);
    }
  };

  if (success) {
    return (
      <div className="card" style={{ maxWidth: 480, margin: '2rem auto', textAlign: 'center' }}>
        <h2>👶 ¡Lugar apartado!</h2>
        <p>
          Hemos registrado tu interés. Cuando el bebé nazca, te pediremos sus datos 
          para completar la inscripción formal.
        </p>
        <button onClick={() => navigate('/')} style={{ marginTop: '1rem' }}>
          Volver al inicio
        </button>
      </div>
    );
  }

  return (
    <form className="card" style={{ maxWidth: 480, margin: '2rem auto' }} onSubmit={handleSubmit}>
      <h2>Apartar lugar (Bebé en camino)</h2>
      <p style={{ fontSize: '.85rem', color: '#666', marginBottom: '1rem' }}>
        No necesitamos los datos del bebé todavía. Solo dinos cuándo esperas que nazca 
        y cómo contactarte.
      </p>

      {error && <p className="error">{error}</p>}

      <h3 className="section-title">Datos del futuro bebé</h3>
      
      <label>Fecha probable de parto *</label>
      <input
        name="expected_birth_date"
        type="date"
        min={new Date().toISOString().slice(0, 10)} // No permite fechas pasadas
        value={form.expected_birth_date}
        onChange={handleChange}
        required
        style={{ marginBottom: '1rem' }}
      />

      <h3 className="section-title">Datos del tutor</h3>

      <input
        name="guardian_name"
        placeholder="Nombre completo del tutor *"
        value={form.guardian_name}
        onChange={handleChange}
        required
      />
      <input
        name="guardian_phone"
        type="tel"
        placeholder="Teléfono de contacto *"
        value={form.guardian_phone}
        onChange={handleChange}
        required
      />
      <input
        name="guardian_email"
        type="email"
        placeholder="Email del tutor (opcional)"
        value={form.guardian_email}
        onChange={handleChange}
      />

      <h3 className="section-title">Notas adicionales</h3>
      <textarea
        name="notes"
        placeholder="¿Algún detalle que debamos saber? (opcional)"
        value={form.notes}
        onChange={handleChange}
        rows={3}
        style={{ padding: '.75rem', border: '1px solid #ddd', borderRadius: 8, fontFamily: 'inherit', fontSize: '1rem' }}
      />

      <button type="submit" disabled={sending} style={{ marginTop: '1rem' }}>
        {sending ? 'Enviando...' : 'Apartar lugar'}
      </button>

      <p style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.9rem' }}>
        ¿El bebé ya nació? <Link to="/preinscription">Inscribir niño</Link>
      </p>
    </form>
  );
}