import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

// Componentes
import AuthorizedPersons from '../components/AuthorizedPersons';
import RestrainingOrders from '../components/RestrainingOrders';
import MedicalRecord from '../components/MedicalRecord';
import Payments from '../components/Payments';
import ChildSupplies from '../components/ChildSupplies';
import AgeCategoryBadge from '../components/AgeCategoryBadge';
import CheckinPanel from '../components/ChekinPanel';
import PickupPanel from '../components/PickupPanel';
import ClassroomChangeRequestForm from '../components/ClassroomChangeRequestForm';
import FeedingPanel from '../components/FeedingPanel';
import DietRestrictions from '../components/DietRestrictions';
import MedicationFollowup from '../components/MedicationFollowup';
import IncidentsPanel from '../components/IncidentsPanel';
import AnthropometricsPanel from '../components/AnthropometricsPanel';
import NursingPanel from '../components/NursingPanel';
import DailySummary from '../components/DailySummary';

export default function ChildDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [child, setChild] = useState(null);
  const [classroom, setClassroom] = useState(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('general');

  useEffect(() => {
    Promise.all([
      api.children.get(id),
      api.children.classroom(id).catch(() => ({ classroom: null }))
    ]).then(([childRes, classRes]) => {
      setChild(childRes.child);
      setClassroom(classRes.classroom);
    }).catch(e => {
      setError(e.message);
      // Si el niño no existe o hay error, volvemos a la lista
      setTimeout(() => navigate('/app/children'), 2000);
    });
  }, [id, navigate]);

  if (error) return <div className="card"><p className="error">{error} (Regresando a la lista...)</p></div>;
  if (!child) return <p style={{ padding: '2rem' }}>Cargando información del niño...</p>;

  // Calcular edad en meses
  let months = null;
  if (child.birth_date) {
    const b = new Date(child.birth_date);
    const today = new Date();
    months = (today.getFullYear() - b.getFullYear()) * 12 + (today.getMonth() - b.getMonth());
    if (today.getDate() < b.getDate()) months -= 1;
  }

  const isAdmin = user.role === 'admin';
  const isNurse = user.role === 'enfermeria';
  const isCaregiver = user.role === 'cuidador';

  // --- DEFINICIÓN DE PERMISOS SEGÚN TUS REGLAS ---

  // RECEPCIÓN Y SALIDA (Solo Admin)
  const canSeeCheckinAndPickup = isAdmin;

  // AUTORIZADOS Y RESTRICCIONES (Solo Admin)
  const canSeeAuthorized = isAdmin;

  // PAGOS (Solo Admin)
  const canSeePayments = isAdmin;

  // MEDICAMENTOS Y EXPEDIENTE CLÍNICO COMPLETO (Admin y Enfermería)
  const canSeeMedicalRecord = isNurse;
  
  // RESTRICCIONES ALIMENTARIAS (Admin, Enfermería y Cuidador)
  const canSeeDietRestrictions = isAdmin || isNurse || isCaregiver;

  // TRATAMIENTOS ACTIVOS (Admin y Enfermería ven todo. Cuidador SOLO ve horarios - esto se maneja dentro del componente MedicationFollowup)
  const canSeeMedications = isAdmin || isNurse || isCaregiver;

  // ALIMENTACIÓN (Solo Cuidador y Admin)
  const canSeeFeeding = isAdmin || isCaregiver;

  // INCIDENTES Y ENFERMERÍA (Admin, Enfermería y Cuidador)
  const canSeeIncidents =  isNurse;
  const canSeeNursingInterventions = isNurse;

  // PESO Y TALLA (Enfermería)
  const canSeeAnthropometrics = isNurse;

  // CAMBIO DE SALÓN (Cuidador solicita, Admin aprueba. Aquí solo mostramos el form al cuidador/admin)
  const canRequestClassroomChange = isCaregiver;

  // INSUMOS (Admin, Enfermería, Cuidador)
  const canSeeSupplies = isAdmin || isNurse || isCaregiver;

  // RESUMEN DIARIO / PDF (Admin y Enfermería)
  const canSeeDailySummary = isAdmin || isNurse;

  


  // --- RENDERIZADO POR PESTAÑAS ---
  const tabs = [
    { id: 'general', label: 'General', show: true },
    { id: 'health', label: 'Salud y Alimentación', show: canSeeMedicalRecord || canSeeDietRestrictions },
    { id: 'operations', label: 'Operación Diaria', show: canSeeFeeding || canSeeIncidents || canSeeDailySummary },
    { id: 'admin', label: 'Administración', show: canSeeAuthorized || canSeePayments },
  ].filter(t => t.show);

  return (
    <div className="card" style={{ maxWidth: 900 }}>
      {/* HEADER DEL NIÑO */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2>{child.first_name} {child.last_name}</h2>
          <p><strong>Nacimiento:</strong> {child.birth_date?.slice(0,10)} · <strong>Género:</strong> {child.gender}</p>
          <p>
            <strong>Estado:</strong> <span className={`badge badge-${child.status}`}>{child.status}</span> · 
            <strong> Categoría:</strong> <AgeCategoryBadge months={months} />
          </p>
          <p><strong>Salón actual:</strong> {classroom ? `${classroom.classroom_code} — ${classroom.classroom_name}` : <em>Sin asignar</em>}</p>
        </div>
        <Link to="/children" style={{ color: '#2563eb', textDecoration: 'none' }}>← Volver a la lista</Link>
      </div>

      {/* PESTAÑAS */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid #e5e7eb', marginTop: '1rem', marginBottom: '1rem', overflowX: 'auto' }}>
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            style={{
              padding: '0.75rem 1rem',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === t.id ? '2px solid #2563eb' : '2px solid transparent',
              color: activeTab === t.id ? '#2563eb' : '#6b7280',
              fontWeight: activeTab === t.id ? 'bold' : 'normal',
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

            {/* CONTENIDO DE LAS PESTAÑAS */}
      <div>
        {/* --- PESTAÑA GENERAL --- */}
        {activeTab === 'general' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {canSeeSupplies && <ChildSupplies childId={id} />}
            
            {/* SOLO EL CUIDADOR SOLICITA CAMBIO DE SALÓN AQUÍ */}
            {canRequestClassroomChange && (
              <ClassroomChangeRequestForm childId={id} currentClassroomId={classroom?.classroom_id} />
            )}

            {canSeeCheckinAndPickup && (
              <>
                <CheckinPanel child={child} />
                <PickupPanel childId={id} />
              </>
            )}
          </div>
        )}

        {/* --- PESTAÑA SALUD Y ALIMENTACIÓN --- */}
        {activeTab === 'health' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {canSeeMedicalRecord && <MedicalRecord childId={id} />}
            {canSeeDietRestrictions && <DietRestrictions childId={id} />}
            
            {/* Medicamentos: Admin/Enfermería ven todo, Cuidador solo horarios */}
            {canSeeMedications && <MedicationFollowup childId={id} userRole={user.role} />}
            
            {/* Peso y talla: SOLO Enfermería y Admin */}
            {canSeeAnthropometrics && <AnthropometricsPanel childId={id} />}
          </div>
        )}

        {/* --- PESTAÑA OPERACIÓN DIARIA --- */}
        {activeTab === 'operations' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Alimentación: SOLO Cuidador (o Admin si requiere auditar) */}
            {canSeeFeeding && <FeedingPanel childId={id} />}
            
            {canSeeIncidents && <IncidentsPanel childId={id} />}
            {canSeeNursingInterventions && <NursingPanel childId={id} />}

            {canSeeDailySummary && <DailySummary childId={id} />}
          </div>
        )}

        {/* --- PESTAÑA ADMINISTRACIÓN --- */}
        {activeTab === 'admin' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {canSeeAuthorized && <AuthorizedPersons childId={id} />}
            {canSeeAuthorized && <RestrainingOrders childId={id} />}
            {canSeePayments && <Payments childId={id} />}
          </div>
        )}
      </div>
    </div>
  );
}