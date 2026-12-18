import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Stack,
} from '@mui/material';
import {
  MedicalServices as MedicalIcon,
  LocalHospital as HospitalIcon,
  PersonAdd as PersonAddIcon,
  Assessment as ReportIcon,
  ManageAccounts as ManageAccountsIcon,
  Collections as GalleryIcon,
} from '@mui/icons-material';
import DashboardActionButton from '../../components/common/DashboardActionButton';

const AdminDashboard = () => {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        minHeight: '75vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
        py: 3,
      }}
    >
      <Box maxWidth="520px" width="100%" textAlign="center">
        {/* Banner de Saludo Unificado */}
        <Box mb={4}>
          <Typography variant="h4" fontWeight={700} color="primary" gutterBottom>
            Panel de Administración 🛡️
          </Typography>
          <Typography variant="body1" color="text.secondary">
            ¿Qué te gustaría hacer hoy?
          </Typography>
        </Box>

        <Stack spacing={1.5}>
          <DashboardActionButton
            icon={<ManageAccountsIcon />}
            title="Buscar y Gestionar Usuarios"
            subtitle="Administrá doctores, secretarias y pacientes registrados"
            onClick={() => navigate('/admin/usuarios')}
          />

          <DashboardActionButton
            icon={<MedicalIcon />}
            title="Catálogo de Especialidades Médicas"
            subtitle="Creá, editá o eliminá especialidades del consultorio"
            onClick={() => navigate('/admin/especialidades')}
          />

          <DashboardActionButton
            icon={<HospitalIcon />}
            title="Nómina Completa de Médicos"
            subtitle="Gestioná la lista de profesionales, perfiles y especialidades"
            onClick={() => navigate('/admin/doctores')}
          />

          <DashboardActionButton
            icon={<PersonAddIcon />}
            title="Registrar Usuario en el Sistema"
            subtitle="Dar de alta un nuevo doctor, secretaria o paciente"
            onClick={() => navigate('/admin/usuarios/nuevo')}
          />

          <DashboardActionButton
            icon={<GalleryIcon />}
            title="Galería de Fotos del Instituto"
            subtitle="Subí o desvinculá fotos institucionales del consultorio"
            onClick={() => navigate('/admin/galeria')}
          />

          <DashboardActionButton
            icon={<ReportIcon />}
            title="Reportes y Resúmenes Automáticos"
            subtitle="Activá o desactivá envíos automáticos a médicos y ejecutá reportes por correo"
            onClick={() => navigate('/admin/reportes')}
          />
        </Stack>
      </Box>
    </Box>
  );
};

export default AdminDashboard;
