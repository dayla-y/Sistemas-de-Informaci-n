import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Layout from './components/Layout';
import LandingPage from './pages/LandingPage';

// Páginas
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import PreinscriptionForm from './pages/PreinscriptionForm';
import ChildrenList from './pages/ChildrenList';
import ChildDetail from './pages/ChildDetail';
import AdminUsers from './pages/AdminUsers';
import AdminPreinscriptions from './pages/AdminPreinscriptions';
import AdminClassrooms from './pages/AdminClassrooms';
import AdminClassroomDetail from './components/AdminClassroomDetail';
import AdminClassroomAssignment from './pages/AdminClassroomAssignment';
import AdminChangeRequests from './pages/AdminChangeRequests';
import AdminStaffReports from './pages/AdminStaffReports';
import NursingBoard from './pages/NursingBoard';
import MyClassrooms from './pages/MyClassrooms';
import ClassroomView from './pages/ClassroomView';
import ClassroomAttendance from './pages/ClassroomAttendance';
import ClassroomFeedingPage from './pages/ClassroomFeeding';
import ClassroomMedications from './pages/ClassroomMedications';
import QuickAttendance from './pages/QuickAttendance';
import PickupReports from './pages/PickupReports';
import PrenatalPreinscriptionForm from './pages/PrenatalPreinscriptionForm';

function PrivateRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <p>Cargando...</p>;
  if (!user) return <Navigate to="/login" replace />;
  
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />; 
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      {/* 1. RUTAS PÚBLICAS */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/preinscription" element={<PreinscriptionForm />} />
      <Route path="/prenatal-preinscription" element={<PrenatalPreinscriptionForm />} />

      {/* 2. RUTAS PRIVADAS ENVUELTAS EN EL LAYOUT */}
      <Route path="/app" element={<PrivateRoute><Layout /></PrivateRoute>}>
        
        <Route index element={<Navigate to="/app/profile" replace />} />
        <Route path="profile" element={<Profile />} />
        
        {/* Rutas de Niños */}
        <Route path="children" element={<PrivateRoute roles={['admin', 'enfermeria', 'cuidador']}><ChildrenList /></PrivateRoute>} />
        <Route path="children/:id" element={<PrivateRoute roles={['admin', 'enfermeria', 'cuidador']}><ChildDetail /></PrivateRoute>} />

        {/* Rutas de Administrador */}
        <Route path="admin/users" element={<PrivateRoute roles={['admin']}><AdminUsers /></PrivateRoute>} />
        <Route path="admin/preinscriptions" element={<PrivateRoute roles={['admin']}><AdminPreinscriptions /></PrivateRoute>} />
        <Route path="admin/classrooms" element={<PrivateRoute roles={['admin']}><AdminClassrooms /></PrivateRoute>} />
        <Route path="admin/classrooms/assignment" element={<PrivateRoute roles={['admin']}><AdminClassroomAssignment /></PrivateRoute>} />
        <Route path="admin/classrooms/:id" element={<PrivateRoute roles={['admin']}><AdminClassroomDetail /></PrivateRoute>} />
        <Route path="admin/classroom-change-requests" element={<PrivateRoute roles={['admin']}><AdminChangeRequests /></PrivateRoute>} />
        <Route path="admin/reports" element={<PrivateRoute roles={['admin']}><AdminStaffReports /></PrivateRoute>} />
        <Route path="admin/pickup-reports" element={<PrivateRoute roles={['admin']}><PickupReports /></PrivateRoute>} />

        {/* Rutas de Enfermería */}
        <Route path="nursing" element={<PrivateRoute roles={['admin', 'enfermeria']}><NursingBoard /></PrivateRoute>} />

        {/* Rutas de Salón (Admin, Cuidador, Enfermería pueden ver) */}
        <Route path="my-classroom" element={<PrivateRoute roles={['admin', 'cuidador']}><MyClassrooms /></PrivateRoute>} />
        <Route path="classrooms/:id" element={<PrivateRoute roles={['admin', 'cuidador', 'enfermeria']}><ClassroomView /></PrivateRoute>} />
        <Route path="classrooms/:id/attendance" element={<PrivateRoute roles={['admin', 'cuidador']}><ClassroomAttendance /></PrivateRoute>} />
        <Route path="classrooms/:id/feeding" element={<PrivateRoute roles={['admin', 'cuidador']}><ClassroomFeedingPage /></PrivateRoute>} />
        <Route path="classrooms/:id/medications" element={<PrivateRoute roles={['admin', 'cuidador', 'enfermeria']}><ClassroomMedications /></PrivateRoute>} />

        <Route path="quick-attendance" element={
          <PrivateRoute roles={['admin', 'cuidador', 'enfermeria']}>
            <QuickAttendance />
          </PrivateRoute>
        } />
      </Route>

      {/* 3. CUALQUIER OTRA RUTA */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}