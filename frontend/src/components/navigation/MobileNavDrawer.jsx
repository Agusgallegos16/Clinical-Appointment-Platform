import React from 'react';
import {
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Edit as EditIcon,
  LocalHospital as HospitalIcon,
} from '@mui/icons-material';
import { CLINIC_CONFIG } from '../../config/clinicConfig';

const DRAWER_WIDTH = 260;

const MobileNavDrawer = ({
  open,
  onClose,
  menuItems,
  currentPath,
  onNavigate,
  userEmail,
  role,
  canEdit,
  onEditProfile,
}) => {
  const theme = useTheme();

  const handleSelectItem = (path) => {
    onNavigate(path);
    onClose();
  };

  const handleEditClick = () => {
    onEditProfile();
    onClose();
  };

  return (
    <Drawer
      variant="temporary"
      open={open}
      onClose={onClose}
      ModalProps={{ keepMounted: true }}
      sx={{
        display: { xs: 'block', md: 'none' },
        '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH },
      }}
    >
      <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <Toolbar sx={{ px: 2, py: 1.25, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <HospitalIcon color="primary" sx={{ fontSize: 32, flexShrink: 0 }} />
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="h6"
              color="primary"
              sx={{
                fontWeight: 700,
                fontSize: '1.05rem',
                lineHeight: 1.2,
                whiteSpace: 'normal',
                overflowWrap: 'break-word',
              }}
            >
              {CLINIC_CONFIG.name}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" mt={0.25}>
              Gestión de Turnos
            </Typography>
          </Box>
        </Toolbar>
        <Divider />
        <List sx={{ flexGrow: 1, px: 1.5, py: 2 }}>
          {menuItems.map((item) => {
            const Icon = item.Icon;
            const isSelected = currentPath === item.path;
            return (
              <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton
                  onClick={() => handleSelectItem(item.path)}
                  selected={isSelected}
                  sx={{
                    borderRadius: 2,
                    '&.Mui-selected': {
                      backgroundColor: theme.palette.primary.main,
                      color: theme.palette.primary.contrastText,
                      '& .MuiListItemIcon-root': { color: theme.palette.primary.contrastText },
                      '&:hover': {
                        backgroundColor: theme.palette.primary.dark,
                      },
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: 40,
                      color: isSelected ? theme.palette.primary.contrastText : 'text.secondary',
                    }}
                  >
                    <Icon />
                  </ListItemIcon>
                  <ListItemText
                    primary={item.text}
                    primaryTypographyProps={{ fontWeight: isSelected ? 600 : 500 }}
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
        <Divider />
        <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ overflow: 'hidden', flexGrow: 1 }}>
              <Typography variant="subtitle2" noWrap sx={{ fontWeight: 600 }}>
                {userEmail}
              </Typography>
              <Chip
                label={role}
                size="small"
                color="primary"
                variant="outlined"
                sx={{ height: 20, fontSize: '0.7rem' }}
              />
            </Box>
          </Box>

          {canEdit && (
            <Button
              variant="outlined"
              size="small"
              fullWidth
              startIcon={<EditIcon />}
              onClick={handleEditClick}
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
    </Drawer>
  );
};

export default MobileNavDrawer;
