import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ColorModeProvider, useColorMode } from './context/ColorModeContext';
import { getCustomTheme } from './theme/theme';

// Layout & Security
import MainLayout from './components/MainLayout';
import ProtectedRoute from './routes/ProtectedRoute';
import ErrorBoundary from './components/common/ErrorBoundary';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Paciente Pages
import PacienteDashboard from './pages/paciente/PacienteDashboard';
import ReservarTurno from './pages/paciente/ReservarTurno';
import MisTurnos from './pages/paciente/MisTurnos';
import GestionMenores from './pages/paciente/GestionMenores';

// Doctor Pages
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import DoctorAgenda from './pages/doctor/DoctorAgenda';
import DoctorBuscarTurnos from './pages/doctor/DoctorBuscarTurnos';
import DoctorHorarios from './pages/doctor/DoctorHorarios';
import DoctorPlantillas from './pages/doctor/DoctorPlantillas';

// Secretaria Pages
import SecretariaDashboard from './pages/secretaria/SecretariaDashboard';
import SecretariaAgenda from './pages/secretaria/SecretariaAgenda';
import SecretariaBuscarTurnos from './pages/secretaria/SecretariaBuscarTurnos';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminEspecialidades from './pages/admin/AdminEspecialidades';
import AdminDoctores from './pages/admin/AdminDoctores';
import AdminNuevoUsuario from './pages/admin/AdminNuevoUsuario';
import AdminReportes from './pages/admin/AdminReportes';
import AdminUsuarios from './pages/admin/AdminUsuarios';
import AdminGaleria from './pages/admin/AdminGaleria';

import ConfirmarEmail from './pages/auth/ConfirmarEmail';
import RecuperarPassword from './pages/auth/RecuperarPassword';
import ConfirmarRestablecimiento from './pages/auth/ConfirmarRestablecimiento';
import EstablecerPasswordDoctor from './pages/auth/EstablecerPasswordDoctor';
import OAuth2RedirectHandler from './pages/auth/OAuth2RedirectHandler';
import GoogleCalendarSuccess from './pages/GoogleCalendarSuccess';
import TerminosYCondiciones from './pages/public/TerminosYCondiciones';
import Contacto from './pages/public/Contacto';
import LandingPage from './pages/LandingPage';
import { CLINIC_CONFIG } from './config/clinicConfig';

// Redirección inteligente opcional si el usuario ya está en panel
const RootRedirect = () => {
  const { isAuthenticated, role } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (role === 'ADMIN') return <Navigate to="/admin" replace />;
  if (role === 'DOCTOR') return <Navigate to="/doctor" replace />;
  if (role === 'SECRETARIA') return <Navigate to="/secretaria" replace />;
  if (role === 'PACIENTE') return <Navigate to="/paciente" replace />;
  return <Navigate to="/login" replace />;
};

const AppContent = () => {
  const { mode } = useColorMode();
  const theme = getCustomTheme(mode);

  React.useEffect(() => {
    if (CLINIC_CONFIG.name) {
      document.title = CLINIC_CONFIG.name;
    }
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Routes>
          {/* Rutas Públicas */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Register />} />
          <Route path="/recuperar-password" element={<RecuperarPassword />} />
          <Route path="/confirmar-email" element={<ConfirmarEmail />} />
          <Route path="/confirmar-restablecimiento" element={<ConfirmarRestablecimiento />} />
          <Route path="/establecer-password-doctor" element={<EstablecerPasswordDoctor />} />
          <Route path="/oauth2/redirect" element={<OAuth2RedirectHandler />} />
          <Route path="/google-calendar/success" element={<GoogleCalendarSuccess />} />
          <Route path="/terminos-y-condiciones" element={<TerminosYCondiciones />} />
          <Route path="/contacto" element={<Contacto />} />

          {/* Rutas Protegidas dentro del MainLayout */}
          <Route element={<MainLayout />}>
            {/* Módulo Paciente */}
            <Route element={<ProtectedRoute allowedRoles={['PACIENTE']} />}>
              <Route path="/paciente" element={<PacienteDashboard />} />
              <Route path="/paciente/reservar" element={<ReservarTurno />} />
              <Route path="/paciente/turnos" element={<MisTurnos />} />
              <Route path="/paciente/menores" element={<GestionMenores />} />
            </Route>

            {/* Módulo Doctor */}
            <Route element={<ProtectedRoute allowedRoles={['DOCTOR']} />}>
              <Route path="/doctor" element={<DoctorDashboard />} />
              <Route path="/doctor/agenda" element={<DoctorAgenda />} />
              <Route path="/doctor/buscar-turnos" element={<DoctorBuscarTurnos />} />
              <Route path="/doctor/horarios" element={<DoctorHorarios />} />
              <Route path="/doctor/plantillas" element={<DoctorPlantillas />} />
            </Route>

            {/* Módulo Secretaría */}
            <Route element={<ProtectedRoute allowedRoles={['SECRETARIA', 'ADMIN']} />}>
              <Route path="/secretaria" element={<SecretariaDashboard />} />
              <Route path="/secretaria/agenda" element={<SecretariaAgenda />} />
              <Route path="/secretaria/buscar-turnos" element={<SecretariaBuscarTurnos />} />
            </Route>

            {/* Módulo Admin */}
            <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/usuarios" element={<AdminUsuarios />} />
              <Route path="/admin/usuarios/nuevo" element={<AdminNuevoUsuario />} />
              <Route path="/admin/especialidades" element={<AdminEspecialidades />} />
              <Route path="/admin/doctores" element={<AdminDoctores />} />
              <Route path="/admin/doctores/nuevo" element={<AdminNuevoUsuario />} />
              <Route path="/admin/reportes" element={<AdminReportes />} />
              <Route path="/admin/galeria" element={<AdminGaleria />} />
            </Route>
          </Route>

          {/* Ruta no encontrada */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
};

const App = () => (
  <ErrorBoundary isGlobal>
    <ColorModeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ColorModeProvider>
  </ErrorBoundary>
);

export default App;
