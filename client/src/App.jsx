import { Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Login from './pages/Login';
import AdminUsers from './pages/AdminUsers';
import AdminPreinscriptions from './pages/AdminPreinscriptions';
import PreinscriptionForm from './pages/PreinscriptionForm';
import ChildrenList from './pages/ChildrenList';
import ChildDetail from './pages/ChildDetail';
import AdminClassrooms from './pages/AdminClassrooms';
import AdminClassroomDetail from './components/AdminClassroomDetail';
import AdminClassroomAssignment from './pages/AdminClassroomAssignment';
import AdminChangeRequests from './pages/AdminChangeRequests';
import MyClassrooms from './pages/MyClassrooms';
import ClassroomView from './pages/ClassroomView';
import ClassroomAttendance from './pages/ClassroomAttendance';
import AdminJustifications from './pages/AdminJustifications';
import ClassroomFeedingPage from './pages/ClassroomFeeding';
import ClassroomMedications from './pages/ClassroomMedications';
import NursingReports from './pages/NursingReports';
import AdminStaffReports from './pages/AdminStaffReports';
import NursingBoard from './pages/NursingBoard';
import ClassroomMedicationBoard from './pages/ClassroomMedicationBoard';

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
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app">
      <nav>
        <Link to="/">Inicio</Link>

        {user ? (
          <>
            <Link to="/profile">Perfil</Link>
            <Link to="/preinscription">Preinscribir niño</Link>

            {['admin', 'enfermeria', 'cuidador'].includes(user.role) && (
              <Link to="/children">Niños</Link>
            )}
            {['admin','enfermeria','cuidador'].includes(user?.role) && (
            <Link to="/my-classroom">Mi salón</Link>
            )}
            {['admin','enfermeria','cuidador'].includes(user?.role) && (
              <Link to="/nursing">Enfermería</Link>
            )}
            {['admin','enfermeria'].includes(user?.role) && (
              <Link to="/nursing-reports">Enfermería</Link>
            )}

            {user.role === 'admin' && (
              <>
                <Link to="/admin/users">Usuarios</Link>
                <Link to="/admin/preinscriptions">Preinscripciones</Link>
                <Link to="/admin/classrooms">Salones</Link>
                <Link to="/admin/classrooms/assignment">Asignar menores</Link>
                <Link to="/admin/classroom-change-requests">Cambios de salón</Link>
                <Link to="/admin/justifications">Justificantes</Link>
                <Link to="/admin/reports">Reportes</Link>
              </>
            )}

            <button onClick={handleLogout}>Salir</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Registro</Link>
          </>
        )}
      </nav>

      <Routes>
        <Route path="/" element={<h1>Bienvenido {user?.name || 'invitado'}</h1>} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/profile"
          element={<PrivateRoute><Profile /></PrivateRoute>}
        />

        <Route
          path="/preinscription"
          element={<PrivateRoute><PreinscriptionForm /></PrivateRoute>}
        />

        <Route
          path="/admin/users"
          element={<PrivateRoute roles={['admin']}><AdminUsers /></PrivateRoute>}
        />
        <Route
          path="/admin/preinscriptions"
          element={<PrivateRoute roles={['admin']}><AdminPreinscriptions /></PrivateRoute>}
        />

        <Route
          path="/children"
          element={
            <PrivateRoute roles={['admin', 'enfermeria', 'cuidador']}>
              <ChildrenList />
            </PrivateRoute>
          }
        />

        <Route
          path="/children/:id"
          element={
            <PrivateRoute roles={['admin', 'enfermeria', 'cuidador']}>
              <ChildDetail />
            </PrivateRoute>
          }
        />
        <Route
          path="/classrooms/:id/medications"
          element={
            <PrivateRoute roles={['admin','enfermeria','cuidador']}>
              <ClassroomMedicationBoard />
            </PrivateRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="/admin/classrooms"
          element={<PrivateRoute roles={['admin']}><AdminClassrooms /></PrivateRoute>} />
        <Route path="/admin/classrooms/:id"
          element={<PrivateRoute roles={['admin']}><AdminClassroomDetail /></PrivateRoute>} />
          <Route path="/admin/classrooms/assignment"
          element={<PrivateRoute roles={['admin']}><AdminClassroomAssignment /></PrivateRoute>} />
        <Route path="/admin/classroom-change-requests"
          element={<PrivateRoute roles={['admin']}><AdminChangeRequests /></PrivateRoute>} />
          <Route path="/my-classroom"
          element={<PrivateRoute roles={['admin','enfermeria','cuidador']}><MyClassrooms /></PrivateRoute>} />
        <Route path="/classrooms/:id"
          element={<PrivateRoute roles={['admin','enfermeria','cuidador']}><ClassroomView /></PrivateRoute>} />
          <Route
          path="/classrooms/:id/attendance"
          element={
            <PrivateRoute roles={['admin', 'enfermeria', 'cuidador']}>
              <ClassroomAttendance />
            </PrivateRoute>
          }
        />
        <Route
          path="/admin/justifications"
          element={<PrivateRoute roles={['admin']}><AdminJustifications /></PrivateRoute>}
        />
        <Route
          path="/classrooms/:id/feeding"
          element={
            <PrivateRoute roles={['admin', 'enfermeria', 'cuidador']}>
              <ClassroomFeedingPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/classrooms/:id/medications"
          element={
            <PrivateRoute roles={['admin','enfermeria','cuidador']}>
              <ClassroomMedications />
            </PrivateRoute>
          }
        />
        <Route
          path="/nursing-reports"
          element={
            <PrivateRoute roles={['admin','enfermeria','cuidador']}>
              <NursingReports />
            </PrivateRoute>
          }
        />
        <Route
          path="/nursing"
          element={
            <PrivateRoute roles={['admin','enfermeria','cuidador']}>
              <NursingBoard />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/reports"
          element={<PrivateRoute roles={['admin']}><AdminStaffReports /></PrivateRoute>}
        />
      </Routes>
    </div>
  );
}