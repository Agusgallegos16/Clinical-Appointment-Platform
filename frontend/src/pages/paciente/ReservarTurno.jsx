import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stepper,
  Step,
  StepLabel,
  Button,
  Grid,
  Chip,
  TextField,
  Alert,
  CircularProgress,
  Divider,
  Paper,
  Avatar,
  Radio,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from '@mui/material';
import {
  MedicalServices as SpecialtyIcon,
  Person as DoctorIcon,
  Event as DateIcon,
  AccessTime as TimeIcon,
  CheckCircle as CheckIcon,
  CalendarMonth as CalendarIcon,
  ChildCare as ChildIcon,
  Person as PersonIcon,
  ArrowForward as ArrowForwardIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { especialidadService } from '../../api/especialidadService';
import { doctorService } from '../../api/doctorService';
import { turnoService } from '../../api/turnoService';
import { pacienteService } from '../../api/pacienteService';
import { pacienteMenorService } from '../../api/pacienteMenorService';
import { isCancel } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import CompletarPerfilModal from '../../components/paciente/CompletarPerfilModal';
import BotonProximoTurnoDisponible from '../../components/turnos/BotonProximoTurnoDisponible';
import { useProximoTurnoDisponible } from '../../hooks/useProximoTurnoDisponible';
import { formatFechaHoraResumen, normalizarSlotDisponibilidad } from '../../utils/turnoSlotUtils';
import dayjs from 'dayjs';

const ReservarTurno = () => {
  const { entidadId, updateUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const queryPacienteId = searchParams.get('pacienteId') || null;
  const queryNombre = searchParams.get('nombre');

  const todayStr = dayjs().format('YYYY-MM-DD');

  // Pacientes (Titular + Menores)
  const [titular, setTitular] = useState(null);
  const [titularPerfil, setTitularPerfil] = useState(null);
  const [modalCompletarPerfilOpen, setModalCompletarPerfilOpen] = useState(false);
  const [menores, setMenores] = useState([]);
  const [selectedPaciente, setSelectedPaciente] = useState(null);
  const [loadingPacientes, setLoadingPacientes] = useState(true);

  // Modal Advertencia del Doctor
  const [warningDoctorModal, setWarningDoctorModal] = useState(null);

  // Pasos de navegación
  const [activeStep, setActiveStep] = useState(0);

  // Estados de datos médicos
  const [especialidades, setEspecialidades] = useState([]);
  const [doctores, setDoctores] = useState([]);
  const [slotsDisponibles, setSlotsDisponibles] = useState([]);

  // Selecciones del usuario
  const [selectedEspecialidad, setSelectedEspecialidad] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedFecha, setSelectedFecha] = useState(todayStr);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [motivoConsulta, setMotivoConsulta] = useState('');
  const [tieneObraSocial, setTieneObraSocial] = useState(false);
  const [obraSocial, setObraSocial] = useState('');

  // Estados de interfaz
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [mensajeProximoTurno, setMensajeProximoTurno] = useState(null);

  useEffect(() => {
    if (!entidadId) return;
    const controller = new AbortController();
    cargarDatosIniciales(controller.signal);
    return () => controller.abort();
  }, [entidadId]);

  const cargarDatosIniciales = async (signal) => {
    setLoadingPacientes(true);
    setError('');
    try {
      const [titularData, menoresData, especialidadesData] = await Promise.all([
        pacienteService.obtenerPorId(entidadId, { signal }),
        pacienteMenorService.listarMenores({ signal }).catch(() => []),
        especialidadService.listarTodas({ signal }),
      ]);

      const titularObj = titularData
        ? { id: titularData.id, nombre: `${titularData.nombre} ${titularData.apellido}`, esMenor: false }
        : { id: entidadId, nombre: 'Titular', esMenor: false };

      setTitular(titularObj);
      setTitularPerfil(titularData || null);
      setMenores(menoresData || []);
      setEspecialidades(especialidadesData || []);

      // Si viene query parameter o si no hay menores, seleccionar paciente por defecto
      if (queryPacienteId) {
        const menorMatch = (menoresData || []).find((m) => m.id === queryPacienteId);
        if (menorMatch) {
          setSelectedPaciente({ id: menorMatch.id, nombre: `${menorMatch.nombre} ${menorMatch.apellido}`, esMenor: true });
        } else {
          setSelectedPaciente(titularObj);
        }
      } else {
        setSelectedPaciente(titularObj);
      }
    } catch (err) {
      if (isCancel(err)) return;
      console.error('Error al cargar datos iniciales de reserva:', err);
      setError('Error al cargar la información inicial de especialidades. Verifique la conexión con el servidor.');
    } finally {
      if (!signal?.aborted) {
        setLoadingPacientes(false);
      }
    }
  };

  const tieneMenores = menores.length > 0;
  const steps = tieneMenores
    ? ['¿Para quién?', 'Especialidad', 'Profesional', 'Fecha y Horario', 'Obra Social', 'Confirmar Reserva']
    : ['Especialidad', 'Profesional', 'Fecha y Horario', 'Obra Social', 'Confirmar Reserva'];

  const pasoEspecialidadIndex = tieneMenores ? 1 : 0;
  const pasoDoctorIndex = tieneMenores ? 2 : 1;
  const pasoHorarioIndex = tieneMenores ? 3 : 2;
  const pasoObraSocialIndex = tieneMenores ? 4 : 3;
  const pasoConfirmarIndex = tieneMenores ? 5 : 4;

  const handleSelectEspecialidad = async (especialidad) => {
    setSelectedEspecialidad(especialidad);
    setLoading(true);
    setError('');
    try {
      const data = await doctorService.listarDoctores(especialidad.id, true);
      setDoctores(data);
      setActiveStep(pasoDoctorIndex);
    } catch (err) {
      setError('Error al obtener la lista de médicos para la especialidad seleccionada.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectDoctor = async (doctor) => {
    // 1. Prioridad: Advertencia Bloqueante (Impide reserva web)
    if (doctor.tieneAdvertenciaBloqueante && doctor.mensajeAdvertenciaBloqueante) {
      setWarningDoctorModal({ doctor, type: 'BLOQUEANTE' });
      return;
    }

    // 2. Advertencia Informativa (Permite continuar a la reserva web tras confirmación)
    if (doctor.tieneAdvertenciaInformativa && doctor.mensajeAdvertenciaInformativa) {
      setWarningDoctorModal({ doctor, type: 'INFORMATIVA' });
      return;
    }

    procederASeleccionHorario(doctor);
  };

  const procederASeleccionHorario = (doctor) => {
    setSelectedDoctor(doctor);
    setMensajeProximoTurno(null);
    limpiarEstadoProximoTurno();
    setActiveStep(pasoHorarioIndex);
    cargarDisponibilidad(doctor.id, selectedFecha, selectedEspecialidad?.id);
  };

  const handleContinuarTrasAdvertenciaInformativa = () => {
    if (!warningDoctorModal?.doctor) return;
    const doc = warningDoctorModal.doctor;
    setWarningDoctorModal(null);
    procederASeleccionHorario(doc);
  };

  const cargarDisponibilidad = async (doctorId, fechaStr, especialidadId) => {
    setLoading(true);
    setError('');
    setSelectedSlot(null);
    try {
      const targetEspId = especialidadId || selectedEspecialidad?.id;
      const data = await doctorService.obtenerDisponibilidad(doctorId, fechaStr, targetEspId);

      const now = dayjs();
      const slotsConFechaHora = (data || [])
        .filter((s) => s.disponible)
        .map((s) => {
          const normalizado = normalizarSlotDisponibilidad(s, fechaStr, now);
          return {
            ...s,
            horaTexto: normalizado.hora,
            fechaHoraIso: normalizado.fechaHoraISO,
            pasado: normalizado.pasado,
          };
        })
        .filter((s) => !s.pasado);

      setSlotsDisponibles(slotsConFechaHora);
      return slotsConFechaHora;
    } catch (err) {
      setError('Error al consultar horarios disponibles para la fecha elegida.');
      return [];
    } finally {
      setLoading(false);
    }
  };

  const {
    buscarProximoTurno,
    loading: loadingProximoTurno,
    sinDisponibilidad: sinProximoTurno,
    error: errorProximoTurno,
    limpiarEstado: limpiarEstadoProximoTurno,
  } = useProximoTurnoDisponible({
    doctorId: selectedDoctor?.id,
    especialidadId: selectedEspecialidad?.id,
    onFound: async (proximo) => {
      if (!selectedDoctor) return;
      setSelectedFecha(proximo.fecha);
      const slotsDelDia = await cargarDisponibilidad(
        selectedDoctor.id,
        proximo.fecha,
        selectedEspecialidad?.id
      );
      const slotCoincidente =
        slotsDelDia.find((s) => s.id === proximo.slotId) ||
        slotsDelDia.find((s) => s.horaTexto === proximo.hora) ||
        null;
      if (slotCoincidente) {
        setSelectedSlot(slotCoincidente);
      }
      setMensajeProximoTurno(
        `Próximo turno disponible seleccionado: ${formatFechaHoraResumen(proximo.fecha, proximo.hora)}`
      );
    },
  });

  const handleFechaChange = (e) => {
    const nuevaFecha = e.target.value;
    setSelectedFecha(nuevaFecha);
    setMensajeProximoTurno(null);
    limpiarEstadoProximoTurno();
    if (selectedDoctor) {
      cargarDisponibilidad(selectedDoctor.id, nuevaFecha, selectedEspecialidad?.id);
    }
  };

  const isPerfilIncompleto = (perfil) => {
    if (!perfil) return false;
    return !perfil.dni || !String(perfil.telefono || '').trim() || !perfil.fechaNacimiento;
  };

  const ejecutarReserva = async (pacienteTarget = selectedPaciente) => {
    if (!selectedSlot || !pacienteTarget) return;
    setLoading(true);
    setError('');

    try {
      await turnoService.reservar({
        pacienteId: pacienteTarget.id,
        doctorId: selectedDoctor.id,
        especialidadId: selectedEspecialidad.id,
        fechaHora: selectedSlot.fechaHoraIso,
        motivoConsulta: motivoConsulta || 'Consulta General',
        tieneObraSocial: tieneObraSocial,
        obraSocial: tieneObraSocial ? (obraSocial.trim() || 'Obra Social') : 'Particular / Sin Obra Social',
      });

      setSuccess(true);
      setTimeout(() => {
        if (pacienteTarget.esMenor) {
          navigate(`/paciente/turnos?pacienteId=${pacienteTarget.id}&nombre=${encodeURIComponent(pacienteTarget.nombre)}`);
        } else {
          navigate('/paciente/turnos');
        }
      }, 2000);
    } catch (err) {
      if (err.response?.status === 428 || err.response?.data?.error === 'PERFIL_INCOMPLETO') {
        setModalCompletarPerfilOpen(true);
        return;
      }
      setError(err.response?.data?.mensaje || err.response?.data?.message || 'Error al reservar el turno seleccionado.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmarReserva = () => {
    if (!selectedSlot || !selectedPaciente) return;

    // Validación preventiva JIT: si el turno es para el paciente titular y le faltan datos obligatorios
    if (!selectedPaciente.esMenor && isPerfilIncompleto(titularPerfil)) {
      setModalCompletarPerfilOpen(true);
      return;
    }

    ejecutarReserva(selectedPaciente);
  };

  const handlePerfilCompletadoExitoso = async (pacienteActualizado) => {
    setModalCompletarPerfilOpen(false);
    const nuevoPerfil = { ...titularPerfil, ...pacienteActualizado };
    setTitularPerfil(nuevoPerfil);
    if (updateUser) {
      updateUser({ perfilCompleto: true });
    }
    const nuevoTitularObj = {
      id: pacienteActualizado.id || titularPerfil?.id || selectedPaciente.id,
      nombre: `${pacienteActualizado.nombre || titularPerfil?.nombre || ''} ${pacienteActualizado.apellido || titularPerfil?.apellido || ''}`.trim(),
      esMenor: false,
    };
    setTitular(nuevoTitularObj);
    setSelectedPaciente(nuevoTitularObj);

    // Reanudación transparente e inmediata de la reserva sin reiniciar selección
    await ejecutarReserva(nuevoTitularObj);
  };

  if (loadingPacientes) {
    return (
      <Box display="flex" justifyContent="center" py={6}>
        <CircularProgress size={44} />
      </Box>
    );
  }

  return (
    <Box sx={{ width: { xs: '100%', md: '900px' }, mx: 'auto', boxSizing: 'border-box' }}>
      <Typography variant="h4" fontWeight={700} color="primary" mb={1}>
        Reservar Turno Médico
      </Typography>
      <Typography variant="body1" color="text.secondary" mb={3}>
        Completá los pasos para agendar tu cita médica.
      </Typography>

      <Stepper activeStep={activeStep} alternativeLabel sx={{ mb: 4, width: '100%' }}>
        {steps.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={() => cargarDatosIniciales()}>
              Reintentar
            </Button>
          }
        >
          {error}
        </Alert>
      )}
      {success && <Alert severity="success" sx={{ mb: 3 }}>¡Turno reservado exitosamente! Redirigiendo a tus turnos...</Alert>}

      {/* PASO 0 (Opcional): ¿Para quién es el turno? (Solo si posee menores a cargo) */}
      {tieneMenores && activeStep === 0 && (
        <Box sx={{ width: '100%', minHeight: '380px' }}>
          <Typography variant="h6" fontWeight={700} mb={1}>
            ¿Para quién es el turno que estás agendando?
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Seleccioná si el turno es para vos o para algún menor.
          </Typography>

          <Grid container spacing={2.5} mb={4}>
            {/* Opción 1: Paciente Titular */}
            <Grid item xs={12} sm={6}>
              <Card
                onClick={() => setSelectedPaciente(titular)}
                sx={{
                  cursor: 'pointer',
                  border: selectedPaciente?.id === titular?.id ? '2px solid #0284c7' : '1px solid #e2e8f0',
                  bgcolor: selectedPaciente?.id === titular?.id ? 'action.selected' : 'background.paper',
                  borderRadius: 3,
                  transition: '0.2s',
                  '&:hover': { borderColor: 'primary.main', transform: 'translateY(-2px)' },
                }}
              >
                <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Radio checked={selectedPaciente?.id === titular?.id} color="primary" />
                  <Avatar sx={{ bgcolor: 'primary.main', width: 48, height: 48 }}>
                    <PersonIcon />
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle1" fontWeight={700}>
                      Para mí
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {titular?.nombre} (Titular)
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            {/* Opciones Menores a Cargo */}
            {menores.map((menor) => {
              const menorObj = { id: menor.id, nombre: `${menor.nombre} ${menor.apellido}`, esMenor: true };
              const isSelected = selectedPaciente?.id === menor.id;
              return (
                <Grid item xs={12} sm={6} key={menor.id}>
                  <Card
                    onClick={() => setSelectedPaciente(menorObj)}
                    sx={{
                      cursor: 'pointer',
                      border: isSelected ? '2px solid #0284c7' : '1px solid #e2e8f0',
                      bgcolor: isSelected ? 'action.selected' : 'background.paper',
                      borderRadius: 3,
                      transition: '0.2s',
                      '&:hover': { borderColor: 'primary.main', transform: 'translateY(-2px)' },
                    }}
                  >
                    <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Radio checked={isSelected} color="primary" />
                      <Avatar sx={{ bgcolor: 'info.main', width: 48, height: 48 }}>
                        <ChildIcon />
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle1" fontWeight={700}>
                          Para {menor.nombre} {menor.apellido}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {menor.edad} años — DNI: {menor.dni}
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>

          <Box display="flex" justifyContent="flex-end">
            <Button
              variant="contained"
              size="large"
              disabled={!selectedPaciente}
              onClick={() => setActiveStep(pasoEspecialidadIndex)}
              endIcon={<ArrowForwardIcon />}
              sx={{ borderRadius: 3, px: 4, fontWeight: 700 }}
            >
              Continuar a Especialidades
            </Button>
          </Box>
        </Box>
      )}

      {/* PASO ESPECIALIDAD */}
      {activeStep === pasoEspecialidadIndex && (
        <Box sx={{ width: '100%', minHeight: '380px' }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6" fontWeight={600}>
              Seleccioná una Especialidad
            </Typography>
            {tieneMenores && (
              <Chip
                label={`Cita para: ${selectedPaciente?.nombre}`}
                color={selectedPaciente?.esMenor ? 'info' : 'primary'}
                variant="outlined"
                sx={{ fontWeight: 600 }}
              />
            )}
          </Box>
          <Grid container spacing={2}>
            {especialidades.map((esp) => (
              <Grid item xs={12} sm={6} md={4} key={esp.id}>
                <Card
                  onClick={() => handleSelectEspecialidad(esp)}
                  sx={{
                    width: '100%',
                    height: '100%',
                    cursor: 'pointer',
                    transition: '0.2s',
                    '&:hover': { borderColor: 'primary.main', transform: 'translateY(-2px)' },
                  }}
                >
                  <CardContent>
                    <Box display="flex" alignItems="center" gap={1.5} mb={1}>
                      <SpecialtyIcon color="primary" />
                      <Typography variant="subtitle1" fontWeight={700}>
                        {esp.nombre}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {esp.descripcion}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {tieneMenores && (
            <Box mt={3}>
              <Button variant="outlined" onClick={() => setActiveStep(0)}>
                Volver a Elección de Paciente
              </Button>
            </Box>
          )}
        </Box>
      )}

      {/* PASO DOCTOR */}
      {activeStep === pasoDoctorIndex && (
        <Box sx={{ width: '100%', minHeight: '380px', boxSizing: 'border-box' }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6" fontWeight={600}>
              Seleccioná un Profesional en {selectedEspecialidad?.nombre}
            </Typography>
            <Button variant="outlined" size="small" onClick={() => setActiveStep(pasoEspecialidadIndex)}>
              Cambiar Especialidad
            </Button>
          </Box>

          {loading ? (
            <Box display="flex" justifyContent="center" py={4}><CircularProgress /></Box>
          ) : doctores.length === 0 ? (
            <Alert severity="info">No hay médicos disponibles actualmente para esta especialidad.</Alert>
          ) : (
            <Grid container spacing={2}>
              {doctores.map((doc) => (
                <Grid item xs={12} sm={6} md={4} key={doc.id}>
                  <Card
                    onClick={() => handleSelectDoctor(doc)}
                    sx={{
                      width: '100%',
                      height: '100%',
                      cursor: 'pointer',
                      transition: '0.2s',
                      '&:hover': { borderColor: 'primary.main', transform: 'translateY(-2px)' },
                    }}
                  >
                    <CardContent>
                      <Box display="flex" alignItems="center" gap={2} mb={1.5}>
                        <Avatar
                          src={doc.fotoUrl}
                          alt={doc.nombre}
                          sx={{ width: 54, height: 54 }}
                          imgProps={{ style: { objectFit: 'cover', imageRendering: '-webkit-optimize-contrast' } }}
                        >
                          {doc.nombre?.charAt(0)}
                        </Avatar>
                        <Box>
                          <Typography variant="subtitle1" fontWeight={600}>
                            Dr/a. {doc.nombre} {doc.apellido}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {selectedEspecialidad?.nombre}
                          </Typography>
                        </Box>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Box>
      )}

      {/* PASO HORARIO */}
      {activeStep === pasoHorarioIndex && (
        <Box sx={{ width: '100%', minHeight: '380px', boxSizing: 'border-box' }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6" fontWeight={600}>
              Dr/a. {selectedDoctor?.nombre} {selectedDoctor?.apellido}
            </Typography>
            <Button variant="outlined" size="small" onClick={() => setActiveStep(pasoDoctorIndex)}>
              Cambiar Médico
            </Button>
          </Box>

          <Grid container spacing={2} alignItems="flex-start" mb={3}>
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                fullWidth
                label="Seleccionar Fecha"
                type="date"
                value={selectedFecha}
                onChange={handleFechaChange}
                InputLabelProps={{ shrink: true }}
                inputProps={{ min: todayStr }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={8}>
              <BotonProximoTurnoDisponible
                onClick={() => {
                  setMensajeProximoTurno(null);
                  buscarProximoTurno();
                }}
                loading={loadingProximoTurno}
                disabled={!selectedDoctor || loading}
                sinDisponibilidad={sinProximoTurno}
                error={errorProximoTurno}
                mensajeExito={mensajeProximoTurno}
                sx={{ mt: { xs: 0, sm: 0.5 } }}
              />
            </Grid>
          </Grid>

          {loading ? (
            <Box display="flex" justifyContent="center" py={4}><CircularProgress /></Box>
          ) : slotsDisponibles.length === 0 ? (
            <Alert severity="warning">No hay horarios disponibles para la fecha seleccionada.</Alert>
          ) : (
            <Box mb={3}>
              <Typography variant="subtitle2" color="text.secondary" mb={1}>
                Horarios Disponibles:
              </Typography>
              <Grid container spacing={1.5}>
                {slotsDisponibles.map((slot) => (
                  <Grid item key={slot.horaTexto}>
                    <Chip
                      icon={<TimeIcon />}
                      label={`${slot.horaTexto} hs`}
                      clickable
                      color={selectedSlot?.horaTexto === slot.horaTexto ? 'primary' : 'default'}
                      variant={selectedSlot?.horaTexto === slot.horaTexto ? 'filled' : 'outlined'}
                      onClick={() => setSelectedSlot(slot)}
                      sx={{ fontSize: '0.95rem', py: 2, px: 1 }}
                    />
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}

          <Box display="flex" gap={2}>
            <Button variant="outlined" onClick={() => setActiveStep(pasoDoctorIndex)}>
              Volver
            </Button>
            <Button
              variant="contained"
              color="primary"
              disabled={!selectedSlot}
              onClick={() => setActiveStep(pasoObraSocialIndex)}
            >
              Continuar a Obra Social
            </Button>
          </Box>
        </Box>
      )}

      {/* PASO OBRA SOCIAL */}
      {activeStep === pasoObraSocialIndex && (
        <Box sx={{ width: '100%', minHeight: '380px', boxSizing: 'border-box' }}>
          <Typography variant="h6" fontWeight={600} mb={1}>
            Cobertura Médica / Obra Social
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Indicá si la consulta se atenderá de forma Particular o a través de una Obra Social / Prepaga.
          </Typography>

          <Paper sx={{ p: 3, mb: 3 }}>
            <Box mb={3}>
              <Typography variant="subtitle1" fontWeight={700} mb={1.5}>
                ¿Contás con Obra Social o Medicina Prepaga para este turno?
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Paper
                    variant="outlined"
                    onClick={() => setTieneObraSocial(false)}
                    sx={{
                      p: 2,
                      cursor: 'pointer',
                      borderRadius: 3,
                      border: '2px solid',
                      borderColor: !tieneObraSocial ? 'primary.main' : 'divider',
                      bgcolor: !tieneObraSocial ? 'action.selected' : 'background.paper',
                      transition: '0.2s',
                    }}
                  >
                    <Box display="flex" alignItems="center" gap={1.5}>
                      <Radio checked={!tieneObraSocial} onChange={() => setTieneObraSocial(false)} />
                      <Box>
                        <Typography variant="subtitle2" fontWeight={700}>
                          Atención Particular / Sin Obra Social
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Consulta privada sin cobertura de salud
                        </Typography>
                      </Box>
                    </Box>
                  </Paper>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Paper
                    variant="outlined"
                    onClick={() => setTieneObraSocial(true)}
                    sx={{
                      p: 2,
                      cursor: 'pointer',
                      borderRadius: 3,
                      border: '2px solid',
                      borderColor: tieneObraSocial ? 'primary.main' : 'divider',
                      bgcolor: tieneObraSocial ? 'action.selected' : 'background.paper',
                      transition: '0.2s',
                    }}
                  >
                    <Box display="flex" alignItems="center" gap={1.5}>
                      <Radio checked={tieneObraSocial} onChange={() => setTieneObraSocial(true)} />
                      <Box>
                        <Typography variant="subtitle2" fontWeight={700}>
                          Sí, tengo Obra Social / Prepaga
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Cobertura por mutual o medicina privada
                        </Typography>
                      </Box>
                    </Box>
                  </Paper>
                </Grid>
              </Grid>
            </Box>

            {tieneObraSocial && (
              <Box mt={2}>
                <TextField
                  fullWidth
                  label="Nombre de la Obra Social / Prepaga *"
                  placeholder="Ej: OSDE, Swiss Medical, Galeno, PAMI, IOMA, Omint..."
                  value={obraSocial}
                  onChange={(e) => setObraSocial(e.target.value)}
                  required
                  error={tieneObraSocial && !obraSocial.trim()}
                  helperText={
                    tieneObraSocial && !obraSocial.trim()
                      ? 'Por favor indicá el nombre de tu obra social o prepaga.'
                      : ''
                  }
                />
              </Box>
            )}
          </Paper>

          <Box display="flex" gap={2}>
            <Button
              variant="outlined"
              onClick={() => {
                setActiveStep(pasoHorarioIndex);
                if (selectedDoctor && selectedFecha) {
                  cargarDisponibilidad(selectedDoctor.id, selectedFecha, selectedEspecialidad?.id);
                }
              }}
            >
              Volver
            </Button>
            <Button
              variant="contained"
              color="primary"
              disabled={tieneObraSocial && !obraSocial.trim()}
              onClick={() => setActiveStep(pasoConfirmarIndex)}
            >
              Continuar a Confirmación
            </Button>
          </Box>
        </Box>
      )}

      {/* PASO CONFIRMACIÓN */}
      {activeStep === pasoConfirmarIndex && (
        <Box sx={{ width: '100%', minHeight: '380px', boxSizing: 'border-box' }}>
          <Typography variant="h6" fontWeight={600} mb={2}>
            Resumen y Confirmación de Cita
          </Typography>

          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="subtitle1" fontWeight={700} color="primary" gutterBottom>
              Especialidad: {selectedEspecialidad?.nombre}
            </Typography>
            <Divider sx={{ my: 1.5 }} />
            <Typography variant="body1" mb={1}>
              👤 <strong>Paciente:</strong> {selectedPaciente?.nombre}{' '}
              {selectedPaciente?.esMenor && <Chip label="Menor a cargo" size="small" color="info" sx={{ ml: 1, fontWeight: 600 }} />}
            </Typography>
            <Typography variant="body1" mb={1}>
              👨‍⚕️ <strong>Profesional:</strong> Dr/a. {selectedDoctor?.nombre} {selectedDoctor?.apellido}
            </Typography>
            <Typography variant="body1" mb={1}>
              📅 <strong>Fecha:</strong> {dayjs(selectedFecha).format('DD/MM/YYYY')}
            </Typography>
            <Typography variant="body1" mb={1}>
              ⏰ <strong>Hora:</strong> {selectedSlot?.horaTexto} hs
            </Typography>
            <Typography variant="body1" mb={2}>
              💳 <strong>Cobertura / Obra Social:</strong> {tieneObraSocial ? (obraSocial.trim() || 'Obra Social') : 'Particular / Sin Obra Social'}
            </Typography>

            <TextField
              fullWidth
              multiline
              rows={3}
              label="Motivo de la Consulta / Comentarios para el médico (Opcional)"
              value={motivoConsulta}
              onChange={(e) => setMotivoConsulta(e.target.value)}
              placeholder="Ej: Chequeo de rutina, el turno es para un menor..."
            />
          </Paper>

          <Box display="flex" gap={2}>
            <Button variant="outlined" onClick={() => setActiveStep(pasoObraSocialIndex)}>
              Volver
            </Button>
            <Button
              variant="contained"
              color="success"
              size="large"
              disabled={loading || success}
              onClick={handleConfirmarReserva}
              startIcon={<CheckIcon />}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : 'Confirmar Reserva'}
            </Button>
          </Box>
        </Box>
      )}

      {/* Modal Advertencia (Bloqueante vs Informativa) */}
      <Dialog open={!!warningDoctorModal} onClose={() => setWarningDoctorModal(null)} maxWidth="sm" fullWidth aria-labelledby="aviso-doctor-dialog-title">
        <DialogTitle id="aviso-doctor-dialog-title" sx={{ color: warningDoctorModal?.type === 'BLOQUEANTE' ? 'warning.dark' : 'info.dark', display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700 }}>
          {warningDoctorModal?.type === 'BLOQUEANTE' ? (
            <WarningIcon color="warning" fontSize="large" />
          ) : (
            <InfoIcon color="info" fontSize="large" />
          )}
          {warningDoctorModal?.type === 'BLOQUEANTE' ? 'Advertencia Importante — ' : 'Aviso Importante — '}
          Dr/a. {warningDoctorModal?.doctor?.nombre} {warningDoctorModal?.doctor?.apellido}
        </DialogTitle>
        <DialogContent dividers>
          <Alert
            severity={warningDoctorModal?.type === 'BLOQUEANTE' ? 'warning' : 'info'}
            icon={false}
            sx={{
              borderRadius: 2,
              mb: 2,
              border: warningDoctorModal?.type === 'BLOQUEANTE' ? '1px solid #fde047' : '1px solid #7dd3fc',
              bgcolor: warningDoctorModal?.type === 'BLOQUEANTE' ? '#fefce8' : '#f0f9ff',
            }}
          >
            <Typography variant="body1" fontWeight={600} color={warningDoctorModal?.type === 'BLOQUEANTE' ? '#854d0e' : '#0369a1'} sx={{ whiteSpace: 'pre-line' }}>
              {warningDoctorModal?.type === 'BLOQUEANTE'
                ? warningDoctorModal?.doctor?.mensajeAdvertenciaBloqueante
                : warningDoctorModal?.doctor?.mensajeAdvertenciaInformativa}
            </Typography>
          </Alert>
          <Typography variant="caption" color="text.secondary">
            {warningDoctorModal?.type === 'BLOQUEANTE'
              ? 'Este profesional ha suspendido la reserva web de sus turnos. Por favor seguí las instrucciones indicadas arriba.'
              : ''}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, justifyContent: 'space-between' }}>
          {warningDoctorModal?.type === 'BLOQUEANTE' ? (
            <Button onClick={() => setWarningDoctorModal(null)} color="primary" variant="contained" fullWidth sx={{ fontWeight: 700 }}>
              Entendido
            </Button>
          ) : (
            <>
              <Button onClick={() => setWarningDoctorModal(null)} variant="outlined">
                Cancelar
              </Button>
              <Button onClick={handleContinuarTrasAdvertenciaInformativa} color="primary" variant="contained" sx={{ fontWeight: 700 }}>
                Entendido, continuar con la reserva
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>

      {/* Modal Completar Perfil Progresivo (Google OAuth Onboarding JIT) */}
      <CompletarPerfilModal
        open={modalCompletarPerfilOpen}
        onClose={() => setModalCompletarPerfilOpen(false)}
        onSuccess={handlePerfilCompletadoExitoso}
        initialData={titularPerfil || {}}
      />
    </Box>
  );
};

export default ReservarTurno;
