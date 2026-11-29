import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Box,
  CssBaseline,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Avatar,
  Chip,
  Button,
  Tooltip,
  useTheme,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  CalendarMonth as CalendarIcon,
  EventNote as EventNoteIcon,
  Schedule as ScheduleIcon,
  FolderCopy as TemplateIcon,
  LocalHospital as HospitalIcon,
  MedicalServices as MedicalIcon,
  PersonAdd as PersonAddIcon,
  Assessment as ReportIcon,
  ManageAccounts as ManageAccountsIcon,
  LightMode as LightModeIcon,
  DarkMode as DarkModeIcon,
  Logout as LogoutIcon,
  ChildCare as ChildIcon,
  Edit as EditIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useColorMode } from '../context/ColorModeContext';
import Footer from './Footer';
import EditarPerfilModal from './EditarPerfilModal';
import ErrorBoundary from './common/ErrorBoundary';
import { CLINIC_CONFIG } from '../config/clinicConfig';

const drawerWidth = 260;

const MainLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openEditPerfil, setOpenEditPerfil] = useState(false);
  const { user, role, logout } = useAuth();
  const { toggleColorMode, mode } = useColorMode();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Obtener items del menú según el rol autenticado
  const getMenuItems = () => {
    switch (role) {
      case 'PACIENTE':
        return [
          { text: 'Inicio', icon: <DashboardIcon />, path: '/paciente' },
          { text: 'Reservar Turno', icon: <EventNoteIcon />, path: '/paciente/reservar' },
          { text: 'Mis Turnos', icon: <CalendarIcon />, path: '/paciente/turnos' },
          { text: 'Gestionar menores a cargo', icon: <ChildIcon />, path: '/paciente/menores' },
        ];
      case 'DOCTOR':
        return [
          { text: 'Inicio', icon: <DashboardIcon />, path: '/doctor' },
          { text: 'Mi Agenda', icon: <CalendarIcon />, path: '/doctor/agenda' },
          { text: 'Mis Horarios', icon: <ScheduleIcon />, path: '/doctor/horarios' },
          { text: 'Mis Plantillas', icon: <TemplateIcon />, path: '/doctor/plantillas' },
        ];
      case 'SECRETARIA':
        return [
          { text: 'Inicio', icon: <DashboardIcon />, path: '/secretaria' },
          { text: 'Agenda Médica', icon: <CalendarIcon />, path: '/secretaria/agenda' },
          { text: 'Buscar Turnos', icon: <SearchIcon />, path: '/secretaria/buscar-turnos' },
        ];
      case 'ADMIN':
        return [
          { text: 'Inicio', icon: <DashboardIcon />, path: '/admin' },
          { text: 'Gestionar Usuarios', icon: <ManageAccountsIcon />, path: '/admin/usuarios' },
          { text: 'Especialidades', icon: <MedicalIcon />, path: '/admin/especialidades' },
          { text: 'Doctores', icon: <HospitalIcon />, path: '/admin/doctores' },
          { text: 'Registrar Usuario', icon: <PersonAddIcon />, path: '/admin/usuarios/nuevo' },
          { text: 'Reportes y Notificaciones', icon: <ReportIcon />, path: '/admin/reportes' },
        ];
      default:
        return [];
    }
  };

  const menuItems = getMenuItems();

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar sx={{ px: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <HospitalIcon color="primary" sx={{ fontSize: 32 }} />
        <Box>
          <Typography variant="h6" color="primary" noWrap sx={{ fontWeight: 700, lineHeight: 1.2, maxWidth: 180 }}>
            {CLINIC_CONFIG.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Gestión de Turnos
          </Typography>
        </Box>
      </Toolbar>
      <Divider />
      <List sx={{ flexGrow: 1, px: 1.5, py: 2 }}>
        {menuItems.map((item) => {
          const isSelected = location.pathname === item.path;
          return (
            <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                onClick={() => {
                  navigate(item.path);
                  if (mobileOpen) setMobileOpen(false);
                }}
                selected={isSelected}
                sx={{
                  borderRadius: 2,
                  '&.Mui-selected': {
                    backgroundColor: theme.palette.primary.main,
                    color: '#ffffff',
                    '& .MuiListItemIcon-root': { color: '#ffffff' },
                    '&:hover': {
                      backgroundColor: theme.palette.primary.dark,
                    },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 40, color: isSelected ? '#ffffff' : 'text.secondary' }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText primary={item.text} primaryTypographyProps={{ fontWeight: isSelected ? 600 : 500 }} />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>
      <Divider />
      {/* Perfil inferior en el menú lateral con botón Editar Perfil */}
      <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ overflow: 'hidden', flexGrow: 1 }}>
            <Typography variant="subtitle2" noWrap sx={{ fontWeight: 600 }}>
              {user?.email}
            </Typography>
            <Chip label={role} size="small" color="primary" variant="outlined" sx={{ height: 20, fontSize: '0.7rem' }} />
          </Box>
        </Box>

        {(role === 'PACIENTE' || role === 'DOCTOR' || role === 'SECRETARIA') && (
          <Button
            variant="outlined"
            size="small"
            fullWidth
            startIcon={<EditIcon />}
            onClick={() => {
              setOpenEditPerfil(true);
              if (mobileOpen) setMobileOpen(false);
            }}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 600,
              color: theme.palette.primary.main,
              borderColor: theme.palette.primary.light,
              '&:hover': {
                borderColor: theme.palette.primary.main,
                bgcolor: theme.palette.action.hover,
              },
            }}
          >
            Editar Perfil
          </Button>
        )}
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <CssBaseline />
      
      {/* AppBar flotante (Solo visible en dispositivos móviles) */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          display: { xs: 'flex', sm: 'none' },
          backgroundColor: theme.palette.background.paper,
          color: theme.palette.text.primary,
          borderBottom: `1px solid ${theme.palette.divider}`,
        }}
      >
        <Toolbar display="flex" justifyContent="space-between">
          <IconButton
            color="inherit"
            edge="start"
            onClick={handleDrawerToggle}
            aria-label="Abrir menú de navegación lateral"
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" fontWeight={700} color="primary" noWrap sx={{ maxWidth: 200 }}>
            {CLINIC_CONFIG.name}
          </Typography>
        </Toolbar>
      </AppBar>

      {/* Drawer Navegación Lateral */}
      <Box component="nav" sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
        >
          {drawerContent}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth, borderRight: `1px solid ${theme.palette.divider}` },
          }}
          open
        >
          {drawerContent}
        </Drawer>
      </Box>

      {/* Contenido Principal */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3 },
          width: { xs: '100%', sm: `calc(100% - ${drawerWidth}px)` },
          maxWidth: '100%',
          overflowX: 'hidden',
          minHeight: '100vh',
          backgroundColor: theme.palette.background.default,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Toolbar sx={{ display: { xs: 'block', sm: 'none' } }} />

        {/* Barra Transparente / Invisible en Esquina Superior Derecha */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 1.5,
            mb: 1,
            backgroundColor: 'transparent',
          }}
        >
          {/* Toggle Modo Oscuro / Claro */}
          <Tooltip title={mode === 'dark' ? 'Modo Claro' : 'Modo Oscuro'}>
            <IconButton
              onClick={toggleColorMode}
              color="inherit"
              aria-label={mode === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {mode === 'dark' ? <LightModeIcon sx={{ color: '#fba919' }} /> : <DarkModeIcon />}
            </IconButton>
          </Tooltip>

          {/* Botón Logout */}
          <Button
            variant="outlined"
            color="error"
            size="small"
            startIcon={<LogoutIcon />}
            onClick={handleLogout}
            sx={{ borderRadius: 2 }}
          >
            Salir
          </Button>
        </Box>

        <Box sx={{ flexGrow: 1 }}>
          <ErrorBoundary resetKeys={[location.pathname]} message="Se produjo un error al procesar esta sección. Podés reintentar la vista o seleccionar otra opción del menú.">
            <Outlet />
          </ErrorBoundary>
        </Box>
        <Footer />
      </Box>

      {/* Modal de edición de perfil (Pacientes y Doctores) */}
      <EditarPerfilModal open={openEditPerfil} onClose={() => setOpenEditPerfil(false)} />
    </Box>
  );
};

export default MainLayout;
