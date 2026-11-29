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
  ArrowForward as ArrowForwardIcon,
  ChildCare as ChildCareIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { turnoService } from '../../api/turnoService';
import { pacienteService } from '../../api/pacienteService';
import { isCancel } from '../../api/axiosClient';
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
      <Box maxWidth="480px" width="100%" textAlign="center">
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
          <Card sx={{ mb: 4, bgcolor: 'primary.light', borderColor: 'primary.main', borderRadius: 3 }}>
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

        {/* Botones de Acción con Estética Premium */}
        <Stack spacing={2.5}>
          <Button
            variant="contained"
            color="primary"
            size="large"
            fullWidth
            onClick={() => navigate('/paciente/reservar')}
            startIcon={<EventNoteIcon sx={{ fontSize: 36 }} />}
            endIcon={<ArrowForwardIcon />}
            sx={{
              py: 2.8,
              px: 3.5,
              justifyContent: 'space-between',
              fontSize: '1.15rem',
              fontWeight: 700,
              borderRadius: 3,
              boxShadow: '0 6px 20px rgba(2, 132, 199, 0.28)',
              transition: '0.2s',
              '&:hover': {
                transform: 'translateY(-2px)',
                boxShadow: '0 8px 24px rgba(2, 132, 199, 0.35)',
              },
            }}
          >
            <Box textAlign="left">
              <Typography variant="h6" fontWeight={700}>
                Reservar Nuevo Turno
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.9, display: 'block', fontWeight: 400, mt: 0.3 }}>
                Elegí especialidad, médico y fecha para agendar tu cita
              </Typography>
            </Box>
          </Button>

          <Button
            variant="contained"
            color="primary"
            size="large"
            fullWidth
            onClick={() => navigate('/paciente/turnos')}
            startIcon={<CalendarIcon sx={{ fontSize: 36 }} />}
            endIcon={<ArrowForwardIcon />}
            sx={{
              py: 2.8,
              px: 3.5,
              justifyContent: 'space-between',
              fontSize: '1.15rem',
              fontWeight: 700,
              borderRadius: 3,
              boxShadow: '0 6px 20px rgba(2, 132, 199, 0.28)',
              transition: '0.2s',
              '&:hover': {
                transform: 'translateY(-2px)',
                boxShadow: '0 8px 24px rgba(2, 132, 199, 0.35)',
              },
            }}
          >
            <Box textAlign="left">
              <Typography variant="h6" fontWeight={700}>
                Ver Mis Turnos
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.9, display: 'block', fontWeight: 400, mt: 0.3 }}>
                Consultá tus turnos activos e historial de atenciones
              </Typography>
            </Box>
          </Button>

          <Button
            variant="outlined"
            color="primary"
            size="large"
            fullWidth
            onClick={() => navigate('/paciente/menores')}
            startIcon={<ChildCareIcon sx={{ fontSize: 36 }} />}
            endIcon={<ArrowForwardIcon />}
            sx={{
              py: 2.8,
              px: 3.5,
              justifyContent: 'space-between',
              fontSize: '1.15rem',
              fontWeight: 700,
              borderRadius: 3,
              borderWidth: 2,
              transition: '0.2s',
              '&:hover': {
                borderWidth: 2,
                transform: 'translateY(-2px)',
                boxShadow: '0 6px 18px rgba(2, 132, 199, 0.15)',
              },
            }}
          >
            <Box textAlign="left">
              <Typography variant="h6" fontWeight={700}>
                Gestionar Menores a Cargo
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 400, mt: 0.3 }}>
                Registrá o administrá las citas de tus hijos a cargo
              </Typography>
            </Box>
          </Button>
        </Stack>
      </Box>
    </Box>
  );
};

export default PacienteDashboard;
