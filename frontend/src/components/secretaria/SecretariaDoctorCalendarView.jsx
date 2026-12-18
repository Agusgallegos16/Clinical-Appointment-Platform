import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Paper,
  Snackbar,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  AddCircleOutline as AddCircleOutlineIcon,
  ArrowBack as ArrowBackIcon,
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { turnoService } from '../../api/turnoService';
import { useDoctorCalendarRange } from '../../hooks/useDoctorCalendarRange';
import DoctorAgendaCalendar from '../agenda/DoctorAgendaCalendar';
import TurnoDetailDrawer from '../../pages/doctor/agenda/TurnoDetailDrawer';
import ModalAgendarSecretaria from './ModalAgendarSecretaria';
import ModalAgregarSlotSecretaria from './ModalAgregarSlotSecretaria';
import ModalCancelarTurnoSecretaria from './ModalCancelarTurnoSecretaria';
import {
  buildFechaHoraISO,
  formatLocalTimeToHHmm,
  isPastSlot,
  normalizeFechaISO,
} from '../../utils/turnoSlotUtils';

const SecretariaDoctorCalendarView = ({ doctor, initialDate, onBack }) => {
  const {
    turnos,
    slots,
    loadingCalendar,
    calendarError,
    handleVisibleRangeChange,
    recargarCalendarioActual,
  } = useDoctorCalendarRange(doctor?.id, {
    enabled: Boolean(doctor?.id),
    initialReferenceDate: initialDate,
  });

  const [selectedTurnoId, setSelectedTurnoId] = useState(null);
  const [selectedTurnoDuration, setSelectedTurnoDuration] = useState(30);

  const [modalAgendarOpen, setModalAgendarOpen] = useState(false);
  const [selectedSlotParaAgendar, setSelectedSlotParaAgendar] = useState(null);

  const [modalAgregarSlotOpen, setModalAgregarSlotOpen] = useState(false);

  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [turnoACancelar, setTurnoACancelar] = useState(null);
  const [submittingCancel, setSubmittingCancel] = useState(false);

  const [toast, setToast] = useState({ open: false, message: '', severity: 'success', key: 0 });

  const mostrarToast = useCallback((message, severity = 'success') => {
    setToast({ open: true, message, severity, key: Date.now() });
  }, []);

  const selectedTurno = useMemo(() => {
    if (!selectedTurnoId) return null;
    return turnos.find((t) => t.id === selectedTurnoId) || null;
  }, [turnos, selectedTurnoId]);

  const handleSelectTurno = useCallback((turno, duracionMinutos = 30) => {
    setSelectedTurnoId(turno.id);
    setSelectedTurnoDuration(duracionMinutos);
  }, []);

  const handleCloseTurnoDrawer = useCallback(() => {
    setSelectedTurnoId(null);
  }, []);

  const openBookingModal = useCallback(
    ({ fecha, horaInicio, especialidadId, especialidadNombre }) => {
      const espId = especialidadId || doctor?.especialidades?.[0]?.id;
      const espObj =
        doctor?.especialidades?.find((e) => Number(e.id) === Number(espId)) ||
        doctor?.especialidades?.[0];

      setSelectedSlotParaAgendar({
        fechaHora: buildFechaHoraISO(fecha, horaInicio),
        especialidadId: espObj ? espObj.id : espId,
        especialidadNombre: espObj ? espObj.nombre : (especialidadNombre || 'Consulta General'),
      });
      setModalAgendarOpen(true);
    },
    [doctor]
  );

  const handleSelectSlotLibre = useCallback(
    (slotInfo) => {
      if (!slotInfo?.fecha || !slotInfo?.horaInicio) return;

      if (isPastSlot(slotInfo.fecha, slotInfo.horaInicio)) {
        mostrarToast('No se pueden agendar turnos en un horario ya pasado.', 'warning');
        return;
      }

      openBookingModal({
        fecha: slotInfo.fecha,
        horaInicio: slotInfo.horaInicio,
        especialidadId: slotInfo.especialidadId,
        especialidadNombre: slotInfo.especialidadNombre,
      });
    },
    [mostrarToast, openBookingModal]
  );

  const handleCloseAgendarModal = useCallback(() => {
    setModalAgendarOpen(false);
    setSelectedSlotParaAgendar(null);
  }, []);

  const handleBookingSuccess = useCallback(() => {
    recargarCalendarioActual();
    mostrarToast('Turno agendado correctamente.', 'success');
  }, [recargarCalendarioActual, mostrarToast]);

  const handleSlotIndividualCreado = useCallback(
    (slotCreado, agendarAhora = false) => {
      if (!slotCreado) return;
      recargarCalendarioActual();
      mostrarToast('Horario puntual agregado a la agenda.', 'success');

      if (agendarAhora) {
        const fechaNorm = normalizeFechaISO(slotCreado.fecha) || dayjs().format('YYYY-MM-DD');
        const horaHHmm = formatLocalTimeToHHmm(slotCreado.horaInicio);
        openBookingModal({
          fecha: fechaNorm,
          horaInicio: horaHHmm,
          especialidadId: slotCreado.especialidadId,
          especialidadNombre: slotCreado.especialidadNombre,
        });
      }
    },
    [recargarCalendarioActual, mostrarToast, openBookingModal]
  );

  const handleOpenCancelDialog = useCallback((turno) => {
    setTurnoACancelar(turno);
    setCancelDialogOpen(true);
  }, []);

  const handleCloseCancelDialog = useCallback(() => {
    setCancelDialogOpen(false);
    setTurnoACancelar(null);
  }, []);

  const handleConfirmarCancelacion = useCallback(
    async (motivo) => {
      if (!turnoACancelar || !motivo?.trim()) return;
      setSubmittingCancel(true);
      try {
        await turnoService.cancelarPorDoctor(turnoACancelar.id, motivo.trim());
        handleCloseCancelDialog();
        setSelectedTurnoId(null);
        recargarCalendarioActual();
        mostrarToast('Turno cancelado correctamente.', 'success');
      } catch (err) {
        console.error('Error al cancelar turno:', err);
        mostrarToast(
          err.response?.data?.mensaje || err.response?.data?.message || 'No se pudo cancelar el turno.',
          'error'
        );
      } finally {
        setSubmittingCancel(false);
      }
    },
    [turnoACancelar, handleCloseCancelDialog, recargarCalendarioActual, mostrarToast]
  );

  const todayStr = dayjs().format('YYYY-MM-DD');
  const fechaBaseSlot =
    initialDate && !dayjs(initialDate).isBefore(dayjs(), 'day') ? initialDate : todayStr;
  const puedeAgregarSlot = Boolean(doctor?.disponibleParaTurnos);

  const addSlotToolbarAction = (
    <Tooltip
      title={
        puedeAgregarSlot
          ? 'Agregar horario puntual al profesional'
          : 'El profesional no está habilitado para recibir turnos.'
      }
    >
      <span>
        <Button
          variant="contained"
          color="primary"
          size="small"
          startIcon={<AddCircleOutlineIcon fontSize="small" />}
          onClick={() => setModalAgregarSlotOpen(true)}
          disabled={!puedeAgregarSlot || loadingCalendar}
          sx={{ py: 0.65, fontWeight: 600, whiteSpace: 'nowrap' }}
        >
          Agregar horario
        </Button>
      </span>
    </Tooltip>
  );

  return (
    <Box>
      {/* Cabecera contextual del profesional y botón Volver */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 2,
          borderRadius: 3,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box display="flex" alignItems="center" gap={2} minWidth={0}>
          <Avatar
            src={doctor.fotoUrl}
            alt={`${doctor.nombre} ${doctor.apellido}`}
            sx={{
              width: 48,
              height: 48,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              fontWeight: 700,
              fontSize: '1.2rem',
            }}
          >
            {doctor.nombre?.charAt(0).toUpperCase()}
          </Avatar>
          <Box minWidth={0}>
            <Typography variant="h6" fontWeight={700} color="primary" noWrap>
              Agenda de Dr. {doctor.nombre} {doctor.apellido}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {doctor.especialidades?.map((e) => e.nombre).join(', ') || 'Medicina General'}
            </Typography>
          </Box>
        </Box>

        <Button
          variant="text"
          color="primary"
          size="small"
          startIcon={<ArrowBackIcon />}
          onClick={onBack}
          sx={{ fontWeight: 600, whiteSpace: 'nowrap', '&:hover': { boxShadow: 'none' } }}
        >
          Volver
        </Button>
      </Paper>

      {doctor.disponibleParaTurnos === false && (
        <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }}>
          Este profesional tiene su perfil oculto para reservas web de pacientes.
        </Alert>
      )}

      {/* Calendario unificado FullCalendar v6 (reutilizado del módulo Doctor) */}
      <DoctorAgendaCalendar
        turnos={turnos}
        slots={slots}
        loadingCalendar={loadingCalendar}
        calendarError={calendarError}
        initialDate={initialDate}
        onVisibleRangeChange={handleVisibleRangeChange}
        onRefreshCalendar={recargarCalendarioActual}
        onSelectTurno={handleSelectTurno}
        onSelectSlotLibre={handleSelectSlotLibre}
        toolbarActions={addSlotToolbarAction}
      />

      {/* Drawer lateral contextual para turnos reservados (sin acciones clínicas de DOCTOR) */}
      <TurnoDetailDrawer
        open={Boolean(selectedTurno)}
        turno={selectedTurno}
        duracionMinutos={selectedTurnoDuration}
        updatingId={submittingCancel ? selectedTurno?.id : null}
        onClose={handleCloseTurnoDrawer}
        onSolicitarCancelacion={handleOpenCancelDialog}
      />

      {/* Modal de agendado al clickear un horario libre */}
      {modalAgendarOpen && selectedSlotParaAgendar && (
        <ModalAgendarSecretaria
          open={modalAgendarOpen}
          onClose={handleCloseAgendarModal}
          onSuccess={handleBookingSuccess}
          doctor={doctor}
          especialidadId={selectedSlotParaAgendar.especialidadId}
          especialidadNombre={selectedSlotParaAgendar.especialidadNombre}
          fechaHora={selectedSlotParaAgendar.fechaHora}
        />
      )}

      {/* Modal para agregar horario puntual */}
      <ModalAgregarSlotSecretaria
        open={modalAgregarSlotOpen}
        onClose={() => setModalAgregarSlotOpen(false)}
        doctor={doctor}
        fecha={fechaBaseSlot}
        defaultEspecialidadId={doctor?.especialidades?.[0]?.id || ''}
        onSlotCreado={handleSlotIndividualCreado}
      />

      {/* Modal de cancelación de turno */}
      <ModalCancelarTurnoSecretaria
        open={cancelDialogOpen}
        turno={turnoACancelar}
        submitting={submittingCancel}
        onClose={handleCloseCancelDialog}
        onConfirm={handleConfirmarCancelacion}
      />

      <Snackbar
        key={toast.key}
        open={toast.open}
        autoHideDuration={3000}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setToast((prev) => ({ ...prev, open: false }))}
          severity={toast.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default SecretariaDoctorCalendarView;
