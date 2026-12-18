import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Stack } from '@mui/material';
import {
  MedicalServices as MedicalIcon,
  LocalHospital as HospitalIcon,
  PersonAdd as PersonAddIcon,
  Assessment as ReportIcon,
  ManageAccounts as ManageAccountsIcon,
  Collections as GalleryIcon,
} from '@mui/icons-material';
import DashboardShell from '../../components/common/DashboardShell';
import DashboardActionButton from '../../components/common/DashboardActionButton';

const AdminDashboard = () => {
  const navigate = useNavigate();

  return (
    <DashboardShell title="Panel de Administración 🛡️">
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
    </DashboardShell>
  );
};

export default AdminDashboard;
