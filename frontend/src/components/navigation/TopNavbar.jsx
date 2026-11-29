import React, { useState } from 'react';
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  DarkMode as DarkModeIcon,
  Edit as EditIcon,
  LightMode as LightModeIcon,
  LocalHospital as HospitalIcon,
  Logout as LogoutIcon,
  Menu as MenuIcon,
} from '@mui/icons-material';
import { CLINIC_CONFIG } from '../../config/clinicConfig';

const TopNavbar = ({
  menuItems,
  currentPath,
  onNavigate,
  onOpenMobileMenu,
  userEmail,
  role,
  canEdit,
  onEditProfile,
  onLogout,
  mode,
  onToggleColorMode,
}) => {
  const theme = useTheme();
  const [profileAnchorEl, setProfileAnchorEl] = useState(null);
  const profileMenuOpen = Boolean(profileAnchorEl);

  const homePath = menuItems[0]?.path || '/';
  const userInitial = (userEmail?.trim()?.[0] || role?.[0] || 'U').toUpperCase();

  const handleOpenProfileMenu = (event) => {
    setProfileAnchorEl(event.currentTarget);
  };

  const handleCloseProfileMenu = () => {
    setProfileAnchorEl(null);
  };

  const handleEditProfileClick = () => {
    handleCloseProfileMenu();
    onEditProfile();
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: theme.palette.background.paper,
        color: theme.palette.text.primary,
        borderBottom: `1px solid ${theme.palette.divider}`,
      }}
    >
      <Toolbar
        sx={{
          display: { xs: 'flex', md: 'grid' },
          gridTemplateColumns: { md: 'minmax(0, 1fr) auto minmax(0, 1fr)' },
          alignItems: 'center',
          gap: { xs: 1, md: 2 },
          minHeight: { xs: 60, md: 64 },
          py: 0.75,
        }}
      >
        {/* Mobile Drawer Trigger */}
        <IconButton
          color="inherit"
          edge="start"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menú de navegación lateral"
          sx={{ display: { xs: 'inline-flex', md: 'none' } }}
        >
          <MenuIcon />
        </IconButton>

        {/* Brand */}
        <Box
          component="button"
          type="button"
          onClick={() => onNavigate(homePath)}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            border: 0,
            background: 'transparent',
            padding: 0,
            cursor: 'pointer',
            minWidth: 0,
            flexShrink: { xs: 1, md: 0 },
            justifySelf: { md: 'start' },
            textAlign: 'left',
          }}
        >
          <HospitalIcon
            color="primary"
            sx={{ fontSize: 28, flexShrink: 0, display: { xs: 'none', sm: 'block' } }}
          />
          <Typography
            variant="h6"
            fontWeight={700}
            color="primary"
            sx={{
              fontSize: { xs: '0.95rem', sm: '1.05rem', lg: '1.15rem' },
              lineHeight: 1.15,
              whiteSpace: 'normal',
              overflowWrap: 'break-word',
            }}
          >
            {CLINIC_CONFIG.name}
          </Typography>
        </Box>

        {/* Desktop Horizontal Navigation */}
        <Box
          component="nav"
          aria-label="Navegación principal"
          sx={{
            display: { xs: 'none', md: 'flex' },
            alignItems: 'center',
            justifyContent: 'center',
            justifySelf: { md: 'center' },
            gap: 0.5,
            minWidth: 0,
            maxWidth: '100%',
            overflowX: 'auto',
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
          }}
        >
          {menuItems.map((item) => {
            const Icon = item.Icon;
            const isSelected = currentPath === item.path;
            return (
              <Button
                key={item.path}
                size="small"
                variant="text"
                color="primary"
                startIcon={<Icon fontSize="small" />}
                onClick={() => onNavigate(item.path)}
                aria-current={isSelected ? 'page' : undefined}
                disableRipple
                sx={{
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  borderRadius: 0,
                  borderBottom: `2px solid ${isSelected ? theme.palette.primary.main : 'transparent'}`,
                  textTransform: 'none',
                  fontWeight: isSelected ? 700 : 500,
                  px: 1.5,
                  py: 1,
                  boxShadow: 'none',
                  color: isSelected ? theme.palette.primary.main : theme.palette.text.secondary,
                  transition: 'color 0.15s ease, border-color 0.15s ease',
                  '&:hover': {
                    backgroundColor: 'transparent',
                    boxShadow: 'none',
                    color: theme.palette.primary.main,
                  },
                }}
              >
                {item.text}
              </Button>
            );
          })}
        </Box>

        {/* Mobile Spacer */}
        <Box sx={{ flexGrow: 1, display: { xs: 'block', md: 'none' } }} />

        {/* Right Actions: Theme Toggle, Unified Account Menu (Desktop), Visible Logout */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            flexShrink: 0,
            justifySelf: { md: 'end' },
          }}
        >
          <Tooltip title={mode === 'dark' ? 'Modo Claro' : 'Modo Oscuro'}>
            <IconButton
              onClick={onToggleColorMode}
              color="inherit"
              aria-label={mode === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {mode === 'dark' ? <LightModeIcon sx={{ color: '#fba919' }} /> : <DarkModeIcon />}
            </IconButton>
          </Tooltip>

          <Tooltip title={userEmail || 'Mi cuenta'}>
            <IconButton
              onClick={handleOpenProfileMenu}
              size="small"
              aria-label="Abrir menú de perfil"
              aria-controls={profileMenuOpen ? 'navbar-profile-menu' : undefined}
              aria-haspopup="true"
              aria-expanded={profileMenuOpen ? 'true' : undefined}
              sx={{ display: { xs: 'none', md: 'inline-flex' }, p: 0.25 }}
            >
              <Avatar
                sx={{
                  width: 34,
                  height: 34,
                  bgcolor: 'primary.main',
                  fontSize: '0.875rem',
                  fontWeight: 700,
                }}
              >
                {userInitial}
              </Avatar>
            </IconButton>
          </Tooltip>

          <Menu
            id="navbar-profile-menu"
            anchorEl={profileAnchorEl}
            open={profileMenuOpen}
            onClose={handleCloseProfileMenu}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            PaperProps={{
              sx: { mt: 1, minWidth: 230, borderRadius: 2 },
            }}
          >
            <Box sx={{ px: 2, py: 1.5 }}>
              <Typography variant="subtitle2" noWrap sx={{ fontWeight: 600, maxWidth: 220 }}>
                {userEmail}
              </Typography>
              <Chip
                label={role}
                size="small"
                color="primary"
                variant="outlined"
                sx={{ mt: 0.75, height: 20, fontSize: '0.7rem' }}
              />
            </Box>
            {canEdit && <Divider />}
            {canEdit && (
              <MenuItem onClick={handleEditProfileClick}>
                <ListItemIcon>
                  <EditIcon fontSize="small" color="primary" />
                </ListItemIcon>
                <ListItemText>Editar Perfil</ListItemText>
              </MenuItem>
            )}
          </Menu>

          <Button
            variant="outlined"
            color="error"
            size="small"
            startIcon={<LogoutIcon />}
            onClick={onLogout}
            sx={{ borderRadius: 2, whiteSpace: 'nowrap' }}
          >
            Salir
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default TopNavbar;
