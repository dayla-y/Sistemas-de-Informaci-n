import { useEffect, useState } from 'react';
import { api } from '../api';
import { Link } from 'react-router-dom';

export default function AdminClassrooms() {
  const [cycles, setCycles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Formulario de salón
  const [form, setForm] = useState({
    code: '', name: '', age_category_id: '', cycle_id: '', capacity: 10, notes: '',
  });
  
  // Formulario de ciclo
  const [cycleForm, setCycleForm] = useState({ name: '', start_date: '', end_date: '' });
  const [cycleMsg, setCycleMsg] = useState({ type: '', text: '' });
  
  const [msg, setMsg] = useState({ type: '', text: '' });

  const loadAll = () => {
    setLoading(true);
    Promise.all([
      api.cycles.list(),
      api.ageCategories.list(),
      api.classrooms.list(),
    ])
      .then(([cy, ca, cl]) => {
        setCycles(cy.cycles);
        setCategories(ca.categories);
        setClassrooms(cl.classrooms);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(loadAll, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    try {
      await api.classrooms.create({
        ...form,
        age_category_id: Number(form.age_category_id),
        cycle_id: Number(form.cycle_id),
        capacity: Number(form.capacity),
      });
      setForm({ code: '', name: '', age_category_id: '', cycle_id: '', capacity: 10, notes: '' });
      loadAll();
      setMsg({ type: 'ok', text: 'Salón creado' });
    } catch (e) { setMsg({ type: 'error', text: e.message }); }
  };

  // Nueva función para crear ciclo
  const handleCreateCycle = async (e) => {
    e.preventDefault();
    setCycleMsg({ type: '', text: '' });
    try {
      await api.cycles.create(cycleForm);
      setCycleForm({ name: '', start_date: '', end_date: '' });
      setCycleMsg({ type: 'ok', text: 'Ciclo creado correctamente' });
      loadAll(); // Recarga los ciclos para que aparezcan en el select
    } catch (e) {
      setCycleMsg({ type: 'error', text: e.message });
    }
  };

  if (loading) return <p>Cargando salones...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div className="card" style={{ maxWidth: 1000 }}>
      <h2>Salones y grupos</h2>

      {msg.text && <p className={msg.type}>{msg.text}</p>}

      {/* --- SECCIÓN CREAR CICLO --- */}
      <div style={{ background: '#f8f8fb', padding: '1rem', borderRadius: 8, marginBottom: '1.5rem' }}>
        <h3>Crear Ciclo Escolar</h3>
        {cycleMsg.text && <p className={cycleMsg.type}>{cycleMsg.text}</p>}
        <form onSubmit={handleCreateCycle} style={{ display: 'flex', gap: '.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <input placeholder="Nombre (ej. 2025-2026) *" value={cycleForm.name}
                 onChange={e => setCycleForm({ ...cycleForm, name: e.target.value })} required />
          <input type="date" value={cycleForm.start_date} title="Fecha de inicio"
                 onChange={e => setCycleForm({ ...cycleForm, start_date: e.target.value })} required />
          <input type="date" value={cycleForm.end_date} title="Fecha de fin"
                 onChange={e => setCycleForm({ ...cycleForm, end_date: e.target.value })} required />
          <button type="submit" style={{ width: 'auto', padding: '.5rem 1rem' }}>Crear Ciclo</button>
        </form>
      </div>

      <h3>Crear salón</h3>
      <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
        <input placeholder="Código (ej. G0-A) *" value={form.code}
               onChange={e => setForm({ ...form, code: e.target.value })} required />
        <input placeholder="Nombre (ej. Sala 0 - A) *" value={form.name}
               onChange={e => setForm({ ...form, name: e.target.value })} required />
        <select value={form.age_category_id}
                onChange={e => setForm({ ...form, age_category_id: e.target.value })} required>
          <option value="">Categoría de edad *</option>
          {categories.map(c => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.min_months}–{c.max_months} meses)
            </option>
          ))}
        </select>
        <select value={form.cycle_id}
                onChange={e => setForm({ ...form, cycle_id: e.target.value })} required>
          <option value="">Ciclo escolar *</option>
          {cycles.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input type="number" min="1" placeholder="Capacidad" value={form.capacity}
               onChange={e => setForm({ ...form, capacity: e.target.value })} />
        <input placeholder="Notas (opcional)" value={form.notes}
               onChange={e => setForm({ ...form, notes: e.target.value })} />
        <button type="submit">Crear salón</button>
      </form>

      <h3 style={{ marginTop: '1.5rem' }}>Salones existentes</h3>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Código</th><th>Nombre</th><th>Categoría</th><th>Ciclo</th>
            <th>Responsable</th><th>Inscritos</th><th>Capacidad</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {classrooms.map(c => (
            <tr key={c.id}>
              <td><strong>{c.code}</strong></td>
              <td>{c.name}</td>
              <td>{c.category_name}</td>
              <td>{c.cycle_name}</td>
              <td>{c.teacher_name || <em>Sin asignar</em>}</td>
              <td>{c.enrolled_count}</td>
              <td>{c.capacity}</td>
              <td>
                <Link to={`/app/admin/classrooms/${c.id}`} style={{ color: '#2563eb', fontWeight: 'bold' }}>
                  Gestionar
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}