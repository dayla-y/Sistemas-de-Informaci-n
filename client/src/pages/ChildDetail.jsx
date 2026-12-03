import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import AuthorizedPersons from '../components/AuthorizedPersons';
import MedicalRecord from '../components/MedicalRecord';
import Payments from '../components/Payments';
import ChildSupplies from '../components/ChildSupplies';
import AgeCategoryBadge from '../components/AgeCategoryBadge';
import CheckinPanel from '../components/ChekinPanel';
import ClassroomChangeRequestForm from '../components/ClassroomChangeRequestForm';
import AttendancePanel from '../components/AttendancePanel';
import JustificationsPanel from '../components/JustificationsPanel';
import ActivitiesPanel from '../components/ActivitiesPanel';
import FeedingPanel from '../components/FeedingPanel';
import DietRestrictions from '../components/DietRestrictions';
import MedicationFollowup from '../components/MedicationFollowup';
import NursingPanel from '../components/NursingPanel';
import IncidentsPanel from '../components/IncidentsPanel';
import AnthropometricsPanel from '../components/AnthropometricsPanel';
import UnifiedMedicationPanel from '../components/UnifiedMedicationPanel';
import PickupPanel from '../components/PickupPanel';
import RestrainingOrders from '../components/RestrainingOrders';

export default function ChildDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [child, setChild] = useState(null);
  const [error, setError] = useState('');
  
  const [classroom, setClassroom] = useState(null);

  useEffect(() => {
    api.children.get(id)
      .then(({ child }) => setChild(child))
      .catch((e) => setError(e.message));
  }, [id]);
  useEffect(() => {
    api.children.classroom(id).then(({ classroom }) => setClassroom(classroom)).catch(() => {});
  }, [id]);

  useEffect(() => {
    api.children.classroom(id)
      .then(({ classroom }) => setClassroom(classroom))
      .catch(() => {});
  }, [id]);

  if (error) return <p className="error">{error}</p>;
  if (!child) return <p>Cargando...</p>;

  const canEdit = ['admin', 'enfermeria'].includes(user?.role);

  let months = null;
  if (child.birth_date) {
    const b = new Date(child.birth_date);
    const today = new Date();
    months = (today.getFullYear() - b.getFullYear()) * 12 + (today.getMonth() - b.getMonth());
    if (today.getDate() < b.getDate()) months -= 1;
  }

  return (
    <div className="card" style={{ maxWidth: 720 }}>
      <h2>{child.first_name} {child.last_name}</h2>
      <p><strong>Nacimiento:</strong> {child.birth_date?.slice(0,10)}</p>
      <p><strong>Género:</strong> {child.gender}</p>
      <p><strong>Estado:</strong> <span className={`badge badge-${child.status}`}>{child.status}</span></p>
      <p><strong>Salón:</strong> {classroom ? `${classroom.classroom_code} — ${classroom.classroom_name}` : <em>Sin asignar</em>}</p>
      <ClassroomChangeRequestForm childId={id} currentClassroomId={classroom?.classroom_id} />
      <p><strong>Categoría:</strong> <AgeCategoryBadge months={months} /></p>
      <ChildSupplies childId={id} />
      <CheckinPanel child={child} />
      <PickupPanel childId={id}/>
      <RestrainingOrders childId={id} />
      <FeedingPanel childId={id} />
      <DietRestrictions childId={id} />
      <AttendancePanel childId={id} />
      <JustificationsPanel childId={id} />
      <ActivitiesPanel childId={id} />

      <AuthorizedPersons childId={id} />
      <UnifiedMedicationPanel childId={id} />
      <MedicalRecord childId={id} />
      <MedicationFollowup childId={id} />
      <NursingPanel childId={id} />
      <IncidentsPanel childId={id} />
      <AnthropometricsPanel childId={id} />

      <Payments childId={id} />

    </div>
  );
}