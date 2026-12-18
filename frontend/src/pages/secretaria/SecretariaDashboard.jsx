import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Stack,
  Alert,
} from '@mui/material';
import {
  CalendarMonth as CalendarIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { pacienteService } from '../../api/pacienteService';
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
        <Box mb={4} display="flex" flexDirection="column" alignItems="center">
          <Typography variant="h4" fontWeight={700} color="primary" gutterBottom>
            ¡Hola, {nombreMostrar}!
          </Typography>
          <Typography variant="body1" color="text.secondary" mb={2}>
            ¿Qué te gustaría hacer hoy?
          </Typography>
        </Box>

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
      </Box>
    </Box>
  );
};

export default SecretariaDashboard;
