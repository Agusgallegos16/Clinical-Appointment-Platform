import React, { useEffect, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Drawer,
  Grid,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import {
  AccessTime as AccessTimeIcon,
  CalendarToday as CalendarIcon,
  Cancel as CancelIcon,
  CheckCircle as CheckIcon,
  Close as CloseIcon,
  Email as EmailIcon,
  EventAvailable as EventAvailableIcon,
  LocalHospital as HospitalIcon,
  MedicalServices as MedicalServicesIcon,
  Notes as NotesIcon,
  Person as PersonIcon,
  PersonOff as PersonOffIcon,
  Phone as PhoneIcon,
  Badge as BadgeIcon,
  Cake as CakeIcon,
} from '@mui/icons-material';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import { pacienteService } from '../../../api/pacienteService';
import { DEFAULT_TURNO_DURATION_MINUTES, getStatusMeta } from './doctorAgendaEvents';

const TurnoDetailDrawer = ({
  open,
  turno,
  duracionMinutos = DEFAULT_TURNO_DURATION_MINUTES,
  updatingId,
  onClose,
  onCambiarEstado,
  onSolicitarCancelacion,
}) => {
  const [pacienteStats, setPacienteStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState('');

  const pacienteId = turno?.pacienteId;

  useEffect(() => {
    if (!open || !pacienteId) {
      setPacienteStats(null);
      setStatsError('');
      setLoadingStats(false);
      return;
    }

    let cancelled = false;
    setLoadingStats(true);
    setStatsError('');
    setPacienteStats(null);

    pacienteService
      .obtenerEstadisticas(pacienteId)
      .then((data) => {
        if (!cancelled) {
          setPacienteStats(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStatsError('No se pudo cargar la ficha y estadísticas del paciente.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingStats(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, pacienteId]);

  const statusMeta = getStatusMeta(turno?.estado);
  const start = turno?.fechaHora ? dayjs(turno.fechaHora).locale('es') : null;
  const end = start ? start.add(duracionMinutos || DEFAULT_TURNO_DURATION_MINUTES, 'minute') : null;
  const esAccionable =
    turno &&
    turno.estado !== 'COMPLETADO' &&
    turno.estado !== 'CANCELADO' &&
    turno.estado !== 'AUSENTE';
  const isUpdating = Boolean(turno && updatingId === turno.id);

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: '100%', sm: 430 },
          maxWidth: '100vw',
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      {turno && (
        <>
          {/* Header */}
          <Box
            px={2.5}
            py={2}
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            borderBottom="1px solid"
            borderColor="divider"
          >
            <Box display="flex" alignItems="center" gap={1.25} minWidth={0}>
              <Avatar sx={{ bgcolor: 'primary.main', width: 38, height: 38 }}>
                <PersonIcon fontSize="small" />
              </Avatar>
              <Box minWidth={0}>
                <Typography variant="subtitle1" fontWeight={700} noWrap>
                  {turno.pacienteNombre || 'Paciente'}
                </Typography>
                <Box display="flex" alignItems="center" gap={0.75} mt={0.25}>
                  <Chip
                    label={statusMeta.label}
                    color={statusMeta.chipColor}
                    size="small"
                    sx={{ fontWeight: 700, height: 22 }}
                  />
                  {turno.googleEventId && (
                    <Chip
                      icon={<EventAvailableIcon sx={{ fontSize: 14 }} />}
                      label="Google Calendar"
                      size="small"
                      color="info"
                      variant="outlined"
                      sx={{ height: 22 }}
                    />
                  )}
                </Box>
              </Box>
            </Box>
            <IconButton onClick={onClose} aria-label="Cerrar panel de detalle" size="small">
              <CloseIcon />
            </IconButton>
          </Box>

          {/* Body */}
          <Box p={2.5} sx={{ overflowY: 'auto', flex: 1 }} display="flex" flexDirection="column" gap={2.5}>
            {/* Detalle del turno */}
            <Box
              p={2}
              borderRadius={2}
              bgcolor="action.hover"
              border="1px solid"
              borderColor="divider"
              display="flex"
              flexDirection="column"
              gap={1.25}
            >
              {start && (
                <Box display="flex" alignItems="center" gap={1.25}>
                  <CalendarIcon fontSize="small" color="primary" />
                  <Typography variant="body2" fontWeight={600} sx={{ textTransform: 'capitalize' }}>
                    {start.format('dddd D [de] MMMM [de] YYYY')}
                  </Typography>
                </Box>
              )}

              {start && end && (
                <Box display="flex" alignItems="center" gap={1.25}>
                  <AccessTimeIcon fontSize="small" color="primary" />
                  <Typography variant="body2" fontWeight={600}>
                    {start.format('HH:mm')} – {end.format('HH:mm')} hs ({duracionMinutos} min)
                  </Typography>
                </Box>
              )}

              <Box display="flex" alignItems="center" gap={1.25}>
                <HospitalIcon fontSize="small" color="action" />
                <Typography variant="body2" color="text.secondary">
                  <strong>Especialidad:</strong> {turno.especialidadNombre || 'Consulta General'}
                </Typography>
              </Box>

              <Box display="flex" alignItems="center" gap={1.25}>
                <MedicalServicesIcon fontSize="small" color="action" />
                <Typography variant="body2" color="text.secondary">
                  <strong>Cobertura:</strong>{' '}
                  {turno.obraSocial || (turno.tieneObraSocial ? 'Obra Social' : 'Particular / Sin Obra Social')}
                </Typography>
              </Box>

              <Box display="flex" alignItems="flex-start" gap={1.25}>
                <NotesIcon fontSize="small" color="action" sx={{ mt: 0.2 }} />
                <Typography variant="body2" color="text.secondary">
                  <strong>Motivo:</strong> {turno.motivoConsulta || 'Sin especificar'}
                </Typography>
              </Box>

              {turno.estado === 'CANCELADO' && turno.motivoCancelacion && (
                <Alert severity="error" sx={{ mt: 0.5 }}>
                  <strong>Justificación:</strong> {turno.motivoCancelacion}
                </Alert>
              )}
            </Box>

            {/* Acciones de gestión */}
            {esAccionable && (onCambiarEstado || onSolicitarCancelacion) ? (
              <Box>
                <Typography variant="overline" color="text.secondary" fontWeight={700} display="block" mb={1}>
                  Acciones del Turno
                </Typography>
                <Stack spacing={1.25}>
                  {onCambiarEstado && (
                    <Button
                      fullWidth
                      variant="contained"
                      color="success"
                      startIcon={isUpdating ? <CircularProgress size={16} color="inherit" /> : <CheckIcon />}
                      disabled={isUpdating}
                      onClick={() => onCambiarEstado(turno.id, 'COMPLETADO', turno.fechaHora)}
                    >
                      Completar Turno
                    </Button>
                  )}

                  <Box display="flex" gap={1.25}>
                    {onCambiarEstado && (
                      <Button
                        fullWidth
                        variant="outlined"
                        color="warning"
                        startIcon={<PersonOffIcon />}
                        disabled={isUpdating}
                        onClick={() => onCambiarEstado(turno.id, 'AUSENTE', turno.fechaHora)}
                      >
                        Ausente
                      </Button>
                    )}
                    {onSolicitarCancelacion && (
                      <Button
                        fullWidth
                        variant="outlined"
                        color="error"
                        startIcon={<CancelIcon />}
                        disabled={isUpdating}
                        onClick={() => onSolicitarCancelacion(turno)}
                      >
                        Cancelar
                      </Button>
                    )}
                  </Box>
                </Stack>
              </Box>
            ) : !esAccionable ? (
              <Alert severity={turno.estado === 'COMPLETADO' ? 'success' : 'warning'} variant="outlined">
                Este turno ya se encuentra en estado <strong>{statusMeta.label}</strong> y no admite cambios.
              </Alert>
            ) : null}

            <Divider />

            {/* Ficha e historial de asistencia del paciente */}
            <Box>
              <Typography variant="overline" color="text.secondary" fontWeight={700} display="block" mb={1}>
                Ficha e Historial del Paciente
              </Typography>

              {loadingStats ? (
                <Box display="flex" alignItems="center" justifyContent="center" py={3} gap={1.5}>
                  <CircularProgress size={22} />
                  <Typography variant="body2" color="text.secondary">
                    Cargando datos del paciente...
                  </Typography>
                </Box>
              ) : statsError ? (
                <Alert severity="error" variant="outlined">
                  {statsError}
                </Alert>
              ) : pacienteStats ? (
                <Box display="flex" flexDirection="column" gap={2}>
                  <Stack spacing={0.85}>
                    <Box display="flex" alignItems="center" gap={1}>
                      <BadgeIcon fontSize="small" color="action" />
                      <Typography variant="body2" color="text.secondary">
                        <strong>DNI:</strong> {pacienteStats.dni || 'Sin especificar'}
                      </Typography>
                    </Box>
                    <Box display="flex" alignItems="center" gap={1}>
                      <PhoneIcon fontSize="small" color="action" />
                      <Typography variant="body2" color="text.secondary">
                        <strong>Teléfono:</strong> {pacienteStats.telefono || 'Sin registrar'}
                      </Typography>
                    </Box>
                    <Box display="flex" alignItems="center" gap={1}>
                      <EmailIcon fontSize="small" color="action" />
                      <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-word' }}>
                        <strong>Email:</strong> {pacienteStats.email || 'Sin cuenta web'}
                      </Typography>
                    </Box>
                    {pacienteStats.fechaNacimiento && (
                      <Box display="flex" alignItems="center" gap={1}>
                        <CakeIcon fontSize="small" color="action" />
                        <Typography variant="body2" color="text.secondary">
                          <strong>Nacimiento:</strong> {dayjs(pacienteStats.fechaNacimiento).format('DD/MM/YYYY')}{' '}
                          {pacienteStats.edad ? `(${pacienteStats.edad} años)` : ''}
                        </Typography>
                      </Box>
                    )}
                  </Stack>

                  <Box>
                    <Typography variant="subtitle2" fontWeight={700} mb={1}>
                      Distribución de Asistencia ({pacienteStats.totalTurnos || 0} citas)
                    </Typography>

                    <Box
                      sx={{
                        width: '100%',
                        height: 14,
                        borderRadius: 999,
                        bgcolor: 'action.hover',
                        overflow: 'hidden',
                        display: 'flex',
                        mb: 1.5,
                      }}
                    >
                      <Box
                        sx={{ width: `${pacienteStats.porcentajeCompletados || 0}%`, bgcolor: '#22c55e', transition: '0.3s' }}
                        title={`Completados: ${pacienteStats.porcentajeCompletados || 0}%`}
                      />
                      <Box
                        sx={{ width: `${pacienteStats.porcentajeAusentes || 0}%`, bgcolor: '#f59e0b', transition: '0.3s' }}
                        title={`Ausentes: ${pacienteStats.porcentajeAusentes || 0}%`}
                      />
                      <Box
                        sx={{ width: `${pacienteStats.porcentajeCancelados || 0}%`, bgcolor: '#ef4444', transition: '0.3s' }}
                        title={`Cancelados: ${pacienteStats.porcentajeCancelados || 0}%`}
                      />
                      <Box
                        sx={{ width: `${pacienteStats.porcentajePendientes || 0}%`, bgcolor: '#0284c7', transition: '0.3s' }}
                        title={`Pendientes: ${pacienteStats.porcentajePendientes || 0}%`}
                      />
                    </Box>

                    <Grid container spacing={1}>
                      {[
                        {
                          label: 'Completadas',
                          pct: pacienteStats.porcentajeCompletados || 0,
                          count: pacienteStats.totalCompletados || 0,
                          color: '#22c55e',
                        },
                        {
                          label: 'Ausencias',
                          pct: pacienteStats.porcentajeAusentes || 0,
                          count: pacienteStats.totalAusentes || 0,
                          color: '#f59e0b',
                        },
                        {
                          label: 'Cancelados',
                          pct: pacienteStats.porcentajeCancelados || 0,
                          count: pacienteStats.totalCancelados || 0,
                          color: '#ef4444',
                        },
                        {
                          label: 'Pendientes',
                          pct: pacienteStats.porcentajePendientes || 0,
                          count: pacienteStats.totalPendientes || 0,
                          color: '#0284c7',
                        },
                      ].map((item) => (
                        <Grid item xs={6} key={item.label}>
                          <Box
                            p={1}
                            borderRadius={1.5}
                            border="1px solid"
                            borderColor="divider"
                            display="flex"
                            alignItems="center"
                            gap={1}
                          >
                            <Box
                              sx={{
                                width: 10,
                                height: 10,
                                borderRadius: '50%',
                                bgcolor: item.color,
                                flexShrink: 0,
                              }}
                            />
                            <Box minWidth={0}>
                              <Typography variant="body2" fontWeight={700} lineHeight={1.1}>
                                {item.pct}%
                              </Typography>
                              <Typography variant="caption" color="text.secondary" noWrap display="block">
                                {item.label} ({item.count})
                              </Typography>
                            </Box>
                          </Box>
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                </Box>
              ) : null}
            </Box>
          </Box>
        </>
      )}
    </Drawer>
  );
};

export default TurnoDetailDrawer;
