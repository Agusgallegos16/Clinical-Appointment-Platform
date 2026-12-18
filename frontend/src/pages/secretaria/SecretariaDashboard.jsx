import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Stack, Alert } from '@mui/material';
import {
  CalendarMonth as CalendarIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { pacienteService } from '../../api/pacienteService';
import DashboardShell from '../../components/common/DashboardShell';
import DashboardActionButton from '../../components/common/DashboardActionButton';

const SecretariaDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    cargarPerfilSecretaria();
  }, []);

  const cargarPerfilSecretaria = async () => {
    try {
      const data = await pacienteService.obtenerMiPerfil();
      if (data && data.nombre && data.apellido) {
        setNombreCompleto(`${data.nombre} ${data.apellido}`);
      }
    } catch (err) {
      console.warn('Perfil detallado no encontrado para secretaria:', err);
    }
  };

  const nombreMostrar = nombreCompleto ||
    (user?.email?.toLowerCase().startsWith('secretaria') ? 'Secretaria' : user?.email?.split('@')[0]) ||
    'Secretaria';

  return (
    <DashboardShell title={`¡Hola, ${nombreMostrar}!`}>
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      <Stack spacing={1.5}>
        <DashboardActionButton
          icon={<CalendarIcon />}
          title="Revisar Agenda Médica"
          subtitle="Consultá disponibilidad y gestioná turnos por profesional"
          onClick={() => navigate('/secretaria/agenda')}
        />

        <DashboardActionButton
          icon={<SearchIcon />}
          title="Buscar Turnos por Paciente"
          subtitle="Consulta rápida por nombre, apellido o DNI"
          onClick={() => navigate('/secretaria/buscar-turnos')}
        />
      </Stack>
    </DashboardShell>
  );
};

export default SecretariaDashboard;
