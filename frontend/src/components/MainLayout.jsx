import React, { useMemo, useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Box, CssBaseline, useTheme } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { useColorMode } from '../context/ColorModeContext';
import { canEditProfile, getNavigationItemsByRole } from '../config/navigationConfig';
import TopNavbar from './navigation/TopNavbar';
import MobileNavDrawer from './navigation/MobileNavDrawer';
import Footer from './Footer';
import EditarPerfilModal from './EditarPerfilModal';
import ErrorBoundary from './common/ErrorBoundary';

const MainLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openEditPerfil, setOpenEditPerfil] = useState(false);
  const { user, role, logout } = useAuth();
  const { toggleColorMode, mode } = useColorMode();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();

  const menuItems = useMemo(() => getNavigationItemsByRole(role), [role]);
  const canEdit = canEditProfile(role);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        backgroundColor: theme.palette.background.default,
      }}
    >
      <CssBaseline />

      <TopNavbar
        menuItems={menuItems}
        currentPath={location.pathname}
        onNavigate={navigate}
        onOpenMobileMenu={() => setMobileOpen(true)}
        userEmail={user?.email}
        role={role}
        canEdit={canEdit}
        onEditProfile={() => setOpenEditPerfil(true)}
        onLogout={handleLogout}
        mode={mode}
        onToggleColorMode={toggleColorMode}
      />

      <MobileNavDrawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        menuItems={menuItems}
        currentPath={location.pathname}
        onNavigate={navigate}
        userEmail={user?.email}
        role={role}
        canEdit={canEdit}
        onEditProfile={() => setOpenEditPerfil(true)}
      />

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          px: { xs: 2, sm: 3 },
          pt: { xs: 2, sm: 3 },
          pb: { xs: 4, sm: 5 },
          width: '100%',
          maxWidth: '100%',
          overflowX: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Box sx={{ flexGrow: 1 }}>
          <ErrorBoundary
            resetKeys={[location.pathname]}
            message="Se produjo un error al procesar esta sección. Podés reintentar la vista o seleccionar otra opción del menú."
          >
            <Outlet />
          </ErrorBoundary>
        </Box>
      </Box>

      <Footer />

      <EditarPerfilModal open={openEditPerfil} onClose={() => setOpenEditPerfil(false)} />
    </Box>
  );
};

export default MainLayout;
