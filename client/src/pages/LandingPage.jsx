// pages/LandingPage.jsx
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div style={{ background: '#f9fafb', minHeight: '100vh', fontFamily: 'system-ui, sans-serif' }}>
      
      
      {/* HEADER PÚBLICO */}
      <header style={{ background: 'white', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
        <h1 style={{ margin: 0, color: '#1e40af', fontSize: '1.5rem' }}>Towalbk</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          {user ? (
            <Link to="/app/profile" style={{ textDecoration: 'none', color: '#374151', fontWeight: 'bold', padding: '0.5rem 1rem', background: '#f3f4f6', borderRadius: 8 }}>
              Ir a mi perfil
            </Link>
          ) : (
            <>
              <Link to="/login" style={{ textDecoration: 'none', color: '#374151', padding: '0.5rem 1rem', alignSelf: 'center' }}>Iniciar sesión</Link>
              <Link to="/register" style={{ textDecoration: 'none', background: '#2563eb', color: 'white', padding: '0.5rem 1rem', borderRadius: 8, fontWeight: 'bold' }}>
                Registrarse
              </Link>
            </>
          )}
        </div>
      </header>

      {/* HERO SECTION (La primera impresión) */}
      <section style={{ padding: '5rem 2rem', textAlign: 'center', background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)' }}>
        <h2 style={{ fontSize: '3rem', margin: '0 0 1rem', color: '#1e3a8a', lineHeight: 1.1 }}>
          Cuidamos a los pequeños, <br />
          <span style={{ color: '#2563eb' }}>impulsamos su futuro.</span>
        </h2>
        <p style={{ fontSize: '1.2rem', color: '#4b5563', maxWidth: 600, margin: '0 auto 2rem' }}>
          Una guardería con atención personalizada, ambiente seguro y estimulación temprana para niños de 1 mes a 4 años de edad.
        </p>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <Link to="/preinscription" style={{ textDecoration: 'none', background: '#2563eb', color: 'white', padding: '1rem 2rem', borderRadius: 8, fontWeight: 'bold', fontSize: '1.1rem' }}>
            Preinscribir a mi hijo
          </Link>
          <a href="#servicios" style={{ textDecoration: 'none', background: 'white', color: '#1e40af', padding: '1rem 2rem', borderRadius: 8, fontWeight: 'bold', fontSize: '1.1rem', border: '1px solid #bfdbfe' }}>
            Conocer servicios
          </a>
        </div>
      </section>

      {/* DESCRIPCIÓN / QUIÉNES SOMOS */}
      <section style={{ padding: '4rem 2rem', maxWidth: 1000, margin: '0 auto', textAlign: 'center' }}>
        <h3 style={{ fontSize: '2rem', color: '#111827', marginBottom: '1rem' }}>Un segundo hogar para tu familia</h3>
        <p style={{ fontSize: '1.1rem', color: '#4b5563', lineHeight: 1.6 }}>
          En <strong>Towalbk</strong> entendemos que dejar a tus hijos en manos de otros es una decisión importante. 
          Por eso, contamos con un equipo de cuidadores y enfermeras altamente capacitados, instalaciones diseñadas 
          para la seguridad de los más pequeños, y un sistema de comunicación diaria donde te mantenemos informado 
          de absolutamente todo lo que sucede durante el día. Desde sus comidas y siestas, hasta su desarrollo y salud.
        </p>
      </section>

      {/* SERVICIOS (GRILLA) */}
      <section id="servicios" style={{ padding: '4rem 2rem', background: 'white' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          <h3 style={{ fontSize: '2rem', color: '#111827', textAlign: 'center', marginBottom: '3rem' }}>Nuestros Servicios</h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
            
            {/* Servicio 1 */}
            <div style={{ padding: '2rem', background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '2rem' }}>👶</span>
              <h4 style={{ fontSize: '1.25rem', color: '#1e40af', margin: '1rem 0 0.5rem' }}>Estimulación Temprana</h4>
              <p style={{ color: '#64748b', lineHeight: 1.5 }}>Actividades enfocadas en el desarrollo motriz, cognitivo y del lenguaje, adaptadas a cada etapa de crecimiento.</p>
            </div>

            {/* Servicio 2 */}
            <div style={{ padding: '2rem', background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '2rem' }}>🍎</span>
              <h4 style={{ fontSize: '1.25rem', color: '#1e40af', margin: '1rem 0 0.5rem' }}>Alimentación Saludable</h4>
              <p style={{ color: '#64748b', lineHeight: 1.5 }}>Comidas balanceadas preparadas con altos estándares de higiene y adaptadas a cualquier restricción alimentaria o alergia.</p>
            </div>

            {/* Servicio 3 */}
            <div style={{ padding: '2rem', background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '2rem' }}>🩺</span>
              <h4 style={{ fontSize: '1.25rem', color: '#1e40af', margin: '1rem 0 0.5rem' }}>Enfermería y Salud</h4>
              <p style={{ color: '#64748b', lineHeight: 1.5 }}>Monitoreo de peso y talla, control de medicamentos y personal de enfermería capacitado siempre disponible en las instalaciones.</p>
            </div>

            {/* Servicio 4 */}
            <div style={{ padding: '2rem', background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '2rem' }}>🛡️</span>
              <h4 style={{ fontSize: '1.25rem', color: '#1e40af', margin: '1rem 0 0.5rem' }}>Seguridad y Control</h4>
              <p style={{ color: '#64748b', lineHeight: 1.5 }}>Registro de recepción y salida, validación estricta de personas autorizadas y protocolos de protección para los niños.</p>
            </div>

            {/* Servicio 5 */}
            <div style={{ padding: '2rem', background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '2rem' }}>🎨</span>
              <h4 style={{ fontSize: '1.25rem', color: '#1e40af', margin: '1rem 0 0.5rem' }}>Juego y Arte</h4>
              <p style={{ color: '#64748b', lineHeight: 1.5 }}>Espacios de recreación, música, pintura y juego libre que fomentan la creatividad y la socialización entre los pequeños.</p>
            </div>

            {/* Servicio 6 */}
            <div style={{ padding: '2rem', background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '2rem' }}>📱</span>
              <h4 style={{ fontSize: '1.25rem', color: '#1e40af', margin: '1rem 0 0.5rem' }}>Reporte Diario a Padres</h4>
              <p style={{ color: '#64748b', lineHeight: 1.5 }}>Al recoger a tu hijo, recibirás un reporte de su día: qué comió, cómo se sintió, si durmió, sus actividades y más.</p>
            </div>

          </div>
        </div>
      </section>

      {/* CALL TO ACTION FINAL */}
      <section style={{ padding: '4rem 2rem', textAlign: 'center', background: '#1e3a8a', color: 'white' }}>
        <h3 style={{ fontSize: '2rem', marginBottom: '1rem' }}>¿Listo para darle lo mejor a tu hijo?</h3>
        <p style={{ fontSize: '1.1rem', marginBottom: '2rem', opacity: 0.9 }}>Los lugares son limitados. Inicia el proceso de preinscripción en línea hoy mismo.</p>
        <Link to="/preinscription" style={{ textDecoration: 'none', background: 'white', color: '#1e3a8a', padding: '1rem 2rem', borderRadius: 8, fontWeight: 'bold', fontSize: '1.1rem' }}>
          Preinscribir ahora
        </Link>
      </section>

      {/* FOOTER */}
      <footer style={{ textAlign: 'center', padding: '2rem', background: '#111827', color: '#9ca3af', fontSize: '0.9rem' }}>
        <p>© {new Date().getFullYear()} Towalbk Guardería. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}