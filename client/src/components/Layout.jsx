// components/Layout.jsx
import { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { api } from '../api';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [hasClassroom, setHasClassroom] = useState(false);

  useEffect(() => {
    if (user?.role === 'cuidador' || user?.role === 'admin') {
      api.classrooms.mine()
        .then(({ classrooms }) => setHasClassroom(classrooms.length > 0))
        .catch(() => setHasClassroom(false));
    }
  }, [user]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (!user) return null;

  const isActive = (path) => location.pathname.includes(path) ? 'active' : '';

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f4f5f7' }}>
      
      <aside style={{
        width: 260,
        background: 'white',
        borderRight: '1px solid #e5e7eb',
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        top: 0, bottom: 0, left: 0,
        zIndex: 10
      }}>
        <div style={{ padding: '1.5rem 1rem', borderBottom: '1px solid #e5e7eb' }}>
          <h2 style={{ margin: 0, fontSize: '1.25rem', color: '#3d9785' }}>Towalbk</h2>
          <p style={{ margin: 0, fontSize: '0.8rem', color: '#666' }}>{user.name} ({user.role})</p>
        </div>

        <nav style={{ flex: 1, padding: '1rem 0', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
          
          {/* MENÚ PARA USUARIO NORMAL (Solo perfil y volver) */}
          {user.role === 'usuario_normal' && (
            <>
              <div className="menu-section">Mi Cuenta</div>
              <MenuLink to="/app/profile" label="Mi Perfil" active={isActive('/profile')} />
              <MenuLink to="/" label="Volver al Inicio" active={false} />
            </>
          )}

          {/* MENÚ PARA ADMIN, ENFERMERÍA Y CUIDADOR */}
          {user.role !== 'usuario_normal' && (
            <>
              <MenuLink to="/app/profile" label="Mi Perfil" active={isActive('/profile')} />

              {user.role === 'admin' && (
                <>
                  <div className="menu-section">Administración</div>
                  <MenuLink to="/app/quick-attendance" label="Pase de Lista Rápido" active={isActive('/quick-attendance')} />
                  <MenuLink to="/app/children" label="Niños Inscritos" active={isActive('/children')} />
                  <MenuLink to="/app/admin/users" label="Usuarios y Roles" active={isActive('/admin/users')} />
                  <MenuLink to="/app/admin/preinscriptions" label="Bandeja Preinscripciones" active={isActive('/preinscriptions')} />
                  <MenuLink to="/app/admin/classrooms" label="Salones" active={isActive('/admin/classrooms')} />
                  <MenuLink to="/app/admin/classrooms/assignment" label="Asignar Menores" active={isActive('/assignment')} />
                  <MenuLink to="/app/admin/classroom-change-requests" label="Cambios de Salón" active={isActive('/change-requests')} />
                  <MenuLink to="/app/admin/reports" label="Reportes Administrativos" active={isActive('/reports')} />
                </>
              )}

              {user.role === 'enfermeria' && (
                <>
                  <div className="menu-section">Enfermería</div>
                  <MenuLink to="/app/quick-attendance" label="Control de Medicamentos" active={isActive('/quick-attendance')} />
                  <MenuLink to="/app/children" label="Directorio de Niños" active={isActive('/children')} /> 
                  <MenuLink to="/app/nursing" label="Bandeja de Enfermería" active={isActive('/nursing')} />
                </>
              )}

              {user.role === 'cuidador' && (
                <>
                  <div className="menu-section">Mi Salón</div>
                    <MenuLink to="/app/quick-attendance" label="Pase de Lista de mi Salón" active={isActive('/quick-attendance')} />
                    {hasClassroom && <MenuLink to="/app/my-classroom" label="Ir a mi salón" active={isActive('/my-classroom')} />}
                  </>
                )}
            </>
          )}

        </nav>

        <div style={{ padding: '1rem', borderTop: '1px solid #e5e7eb' }}>
          <button onClick={handleLogout} style={{ width: '100%', background: '#e11d48', color: 'white', border: 'none', padding: '0.75rem', borderRadius: 8, cursor: 'pointer', fontWeight: 'bold' }}>
            Cerrar Sesión
          </button>
        </div>
      </aside>

      <main style={{ marginLeft: 260, flex: 1, padding: '2rem' }}>
        <Outlet /> 
      </main>
    </div>
  );
}

function MenuLink({ to, label, active }) {
  return (
    <Link to={to} style={{
      display: 'block',
      padding: '0.75rem 1rem',
      color: active ? '#1e40af' : '#374151',
      background: active ? '#eff6ff' : 'transparent',
      textDecoration: 'none',
      fontWeight: active ? 'bold' : 'normal',
      borderRight: active ? '3px solid #1e40af' : '3px solid transparent',
      transition: 'all 0.2s'
    }}>
      {label}
    </Link>
  );
}