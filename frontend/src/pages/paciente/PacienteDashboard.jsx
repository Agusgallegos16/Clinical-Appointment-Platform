import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Alert,
  Stack,
} from '@mui/material';
import {
  EventNote as EventNoteIcon,
  CalendarMonth as CalendarIcon,
  ChildCare as ChildCareIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { turnoService } from '../../api/turnoService';
import { pacienteService } from '../../api/pacienteService';
import { isCancel } from '../../api/axiosClient';
import DashboardActionButton from '../../components/common/DashboardActionButton';
import dayjs from 'dayjs';

const MAX_TIMEOUT_MS = 2_147_483_647;

const PacienteDashboard = () => {
  const { user, entidadId } = useAuth();
  const [pacienteInfo, setPacienteInfo] = useState(null);
  const [proximoTurno, setProximoTurno] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!entidadId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    cargarDatos(controller.signal);
    return () => controller.abort();
  }, [entidadId]);

  useEffect(() => {
    if (!entidadId || !proximoTurno?.fechaHora) return;

    const fechaTurno = dayjs(proximoTurno.fechaHora);
    if (!fechaTurno.isValid()) return;

    const msRestantes = fechaTurno.diff(dayjs());
    if (msRestantes <= 0 || msRestantes > MAX_TIMEOUT_MS - 1000) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const siguiente = await turnoService.obtenerProximoPorPaciente(entidadId, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setProximoTurno(siguiente);
        }
      } catch (err) {
        if (!isCancel(err)) {
          setProximoTurno(null);
        }
      }
    }, msRestantes + 1000);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [entidadId, proximoTurno]);

  const cargarDatos = async (signal) => {
    setLoading(true);
    setError('');
    try {
      const [pacienteData, proximoTurnoData] = await Promise.all([
        pacienteService.obtenerPorId(entidadId, { signal }),
        turnoService.obtenerProximoPorPaciente(entidadId, { signal }),
      ]);
      if (pacienteData) setPacienteInfo(pacienteData);
      setProximoTurno(proximoTurnoData || null);
    } catch (err) {
      if (isCancel(err)) return;
      console.error('Error al cargar datos del dashboard de paciente:', err);
      setError('No se pudieron cargar tus datos de perfil y turnos. Verifique su conexión.');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  };

  const nombreMostrar = pacienteInfo
    ? `${pacienteInfo.nombre} ${pacienteInfo.apellido}`
    : user?.email?.split('@')[0] || '';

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
        {/* Header de Saludo */}
        <Box mb={4}>
          <Typography variant="h4" fontWeight={700} color="primary" gutterBottom>
            ¡Hola, {nombreMostrar}!
          </Typography>
          <Typography variant="body1" color="text.secondary">
            ¿Qué te gustaría hacer hoy?
          </Typography>
        </Box>

        {error && (
          <Alert
            severity="error"
            sx={{ mb: 3 }}
            action={
              <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={() => cargarDatos()}>
                Reintentar
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        {/* Próximo Turno Agendado (si existe) */}
        {proximoTurno && (
          <Card sx={{ mb: 3.5, bgcolor: 'primary.light', borderColor: 'primary.main', borderRadius: '12px' }}>
            <CardContent>
              <Typography variant="subtitle2" color="primary.dark" fontWeight={700}>
                📌 PRÓXIMO TURNO AGENDADO
              </Typography>
              <Typography variant="h6" color="primary.dark" fontWeight={700} mt={1}>
                {proximoTurno.especialidadNombre} — Dr/a. {proximoTurno.doctorNombre}
              </Typography>
              <Typography variant="body1" fontWeight={600} color="primary.dark" mt={0.5}>
                {dayjs(proximoTurno.fechaHora).format('DD/MM/YYYY')} a las {dayjs(proximoTurno.fechaHora).format('HH:mm')} hs
              </Typography>
            </CardContent>
          </Card>
        )}

        <Stack spacing={1.5}>
          <DashboardActionButton
            icon={<EventNoteIcon />}
            title="Reservar Nuevo Turno"
            subtitle="Elegí especialidad, médico y fecha para agendar tu cita"
            onClick={() => navigate('/paciente/reservar')}
          />

          <DashboardActionButton
            icon={<CalendarIcon />}
            title="Ver Mis Turnos"
            subtitle="Consultá tus turnos activos e historial de atenciones"
            onClick={() => navigate('/paciente/turnos')}
          />

          <DashboardActionButton
            icon={<ChildCareIcon />}
            title="Gestionar Menores a Cargo"
            subtitle="Registrá o administrá las citas de tus hijos a cargo"
            onClick={() => navigate('/paciente/menores')}
          />
        </Stack>
      </Box>
    </Box>
  );
};

export default PacienteDashboard;
