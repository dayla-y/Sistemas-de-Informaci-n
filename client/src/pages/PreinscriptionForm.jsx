import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';

const INITIAL = {
  first_name: '',
  last_name: '',
  birth_date: '',
  gender: '',
  guardian_name: '',
  guardian_phone: '',
  guardian_email: '',
  notes: '',
};

export default function PreinscriptionForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [sending, setSending] = useState(false);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    const required = [
      'first_name', 'last_name', 'birth_date', 'gender',
      'guardian_name', 'guardian_phone',
    ];
    for (const f of required) {
      if (!form[f] || !form[f].trim()) {
        return 'Todos los campos marcados con * son obligatorios';
      }
    }

    const b = new Date(form.birth_date);
    if (isNaN(b)) return 'Fecha de nacimiento inválida';

    const today = new Date();
    const ageMonths =
      (today.getFullYear() - b.getFullYear()) * 12 +
      (today.getMonth() - b.getMonth());

    if (ageMonths < 0) return 'La fecha no puede ser futura';
    if (ageMonths < 1) return 'El niño debe tener al menos 1 mes de nacido';
    if (ageMonths > 4 * 12) return 'Solo se aceptan niños de hasta 4 años';

    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const err = validate();
    if (err) return setError(err);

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
      <div className="card">
        <h2>✅ Preinscripción enviada</h2>
        <p>
          Tu solicitud fue registrada. Un administrador la revisará y, si es
          aprobada, el niño quedará dado de alta automáticamente.
        </p>
        <div style={{ display: 'flex', gap: '.5rem', marginTop: '.5rem' }}>
          <button onClick={() => { setForm(INITIAL); setSuccess(false); }}>
            Preinscribir otro
          </button>
          <button
            onClick={() => navigate('/')}
            style={{ background: '#6b7280' }}
          >
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="card" style={{ maxWidth: 480 }} onSubmit={handleSubmit}>
      <h2>Preinscripción de niño</h2>
      <p style={{ fontSize: '.85rem', color: '#666' }}>
        Completa los datos del niño y del tutor. Edad permitida: 1 mes a 4 años.
      </p>
       <div style={{ padding: '1rem', background: '#eff6ff', borderRadius: 8, border: '1px solid #bfdbfe', marginBottom: '1rem' }}>
        <h4 style={{ margin: '0 0 0.5rem', color: '#1e40af' }}>¿Aún no nace?</h4>
        <p style={{ margin: '0 0 0.5rem', fontSize: '0.85rem', color: '#1e3a8a' }}>
          Si esperas un bebé, puedes apartar su lugar con hasta 4 meses de anticipación.
        </p>
        <Link to="/prenatal-preinscription" style={{ color: '#2563eb', fontWeight: 'bold', fontSize: '0.9rem', textDecoration: 'underline' }}>
          Ir a apartar lugar de bebé en camino →
        </Link>
      </div>

      <h2>Preinscripción de niño</h2>

      {error && <p className="error">{error}</p>}

      <h3 className="section-title">Datos del niño</h3>

      <input
        name="first_name"
        placeholder="Nombre(s) *"
        value={form.first_name}
        onChange={handleChange}
        required
      />
      <input
        name="last_name"
        placeholder="Apellidos *"
        value={form.last_name}
        onChange={handleChange}
        required
      />
      <input
        name="birth_date"
        type="date"
        max={new Date().toISOString().slice(0, 10)}
        value={form.birth_date}
        onChange={handleChange}
        required
      />
      <select
        name="gender"
        value={form.gender}
        onChange={handleChange}
        required
      >
        <option value="">Género *</option>
        <option value="M">Masculino</option>
        <option value="F">Femenino</option>
      </select>

      <h3 className="section-title">Datos del tutor</h3>

      <input
        name="guardian_name"
        placeholder="Nombre del tutor *"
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
        placeholder="Alergias, restricciones alimenticias, medicación, etc. (opcional)"
        value={form.notes}
        onChange={handleChange}
        rows={4}
        style={{
          padding: '.75rem',
          border: '1px solid #ddd',
          borderRadius: 8,
          fontFamily: 'inherit',
          fontSize: '1rem',
          resize: 'vertical',
        }}
      />

      <button type="submit" disabled={sending}>
        {sending ? 'Enviando...' : 'Enviar preinscripción'}
      </button>
    </form>
  );
}