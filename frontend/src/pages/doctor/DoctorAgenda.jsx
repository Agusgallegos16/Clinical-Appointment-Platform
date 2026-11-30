import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  LinearProgress,
  Paper,
  Snackbar,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  CalendarViewDay as DayViewIcon,
  CalendarViewMonth as MonthViewIcon,
  CalendarViewWeek as WeekViewIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Refresh as RefreshIcon,
  Today as TodayIcon,
} from '@mui/icons-material';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import esLocale from '@fullcalendar/core/locales/es';
import dayjs from 'dayjs';
import 'dayjs/locale/es';

import { useAuth } from '../../context/AuthContext';
import { doctorService } from '../../api/doctorService';
import { turnoService } from '../../api/turnoService';
import { isCancel } from '../../api/axiosClient';
import GoogleCalendarButton from '../../components/GoogleCalendarButton';

import DoctorCalendarStyles from './agenda/DoctorCalendarStyles';
import TurnoDetailDrawer from './agenda/TurnoDetailDrawer';
import CancelarTurnoDialog from './agenda/CancelarTurnoDialog';
import SlotConfirmDialog from './agenda/SlotConfirmDialog';
import {
  AGENDA_FILTERS,
  STATUS_META,
  buildDoctorCalendarEvents,
  computeCalendarTimeBounds,
} from './agenda/doctorAgendaEvents';

const LEGEND_KEYS = ['CONFIRMADO', 'PENDIENTE', 'COMPLETADO', 'AUSENTE', 'LIBRE'];

const DoctorAgenda = () => {
  const { entidadId } = useAuth();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const calendarRef = useRef(null);
  const fetchAbortRef = useRef(null);
  const userPickedViewRef = useRef(false);

  const [activeView, setActiveView] = useState(() => (isMobile ? 'timeGridDay' : 'timeGridWeek'));
  const [calendarTitle, setCalendarTitle] = useState('');
  const [visibleRange, setVisibleRange] = useState(null);

  const [turnos, setTurnos] = useState([]);
  const [slots, setSlots] = useState([]);
  const [filtro, setFiltro] = useState(AGENDA_FILTERS.TODOS);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [toast, setToast] = useState({ open: false, message: '', severity: 'warning', key: 0 });

  // Contextual appointment drawer
  const [selectedTurnoId, setSelectedTurnoId] = useState(null);
  const [selectedTurnoDuration, setSelectedTurnoDuration] = useState(30);

  // Cancel appointment modal
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [turnoACancelar, setTurnoACancelar] = useState(null);
  const [motivoCancelacion, setMotivoCancelacion] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [submittingCancel, setSubmittingCancel] = useState(false);

  // Disable free slot confirmation modal
  const [slotToDisable, setSlotToDisable] = useState(null);
  const [slotDisableError, setSlotDisableError] = useState('');
  const [submittingSlotDisable, setSubmittingSlotDisable] = useState(false);

  const mostrarToast = useCallback((message, severity = 'warning') => {
    setToast({ open: true, message, severity, key: Date.now() });
  }, []);

  // Automatically adapt default view when crossing mobile/desktop breakpoint if user hasn't forced a view
  useEffect(() => {
    if (userPickedViewRef.current) return;
    const targetView = isMobile ? 'timeGridDay' : 'timeGridWeek';
    const api = calendarRef.current?.getApi();
    if (api && api.view.type !== targetView) {
      api.changeView(targetView);
    }
    setActiveView(targetView);
  }, [isMobile]);

  const cargarAgendaRango = useCallback(
    async (desde, hasta) => {
      if (!entidadId || !desde || !hasta) return;

      if (fetchAbortRef.current) {
        fetchAbortRef.current.abort();
      }
      const controller = new AbortController();
      fetchAbortRef.current = controller;

      setLoading(true);
      setError('');
      try {
        const [dataTurnos, dataSlots] = await Promise.all([
          doctorService.obtenerAgendaRango(entidadId, desde, hasta, { signal: controller.signal }),
          doctorService.obtenerSlots(entidadId, desde, hasta, { signal: controller.signal }),
        ]);
        setTurnos(Array.isArray(dataTurnos) ? dataTurnos : []);
        setSlots(Array.isArray(dataSlots) ? dataSlots : []);
      } catch (err) {
        if (isCancel(err)) {
          return;
        }
        console.error('Error al consultar agenda médica por rango:', err);
        const mensaje =
          err.response?.data?.mensaje ||
          err.response?.data?.message ||
          'No se pudo cargar la agenda médica para el período seleccionado.';
        setError(mensaje);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [entidadId]
  );

  useEffect(() => {
    if (!visibleRange) return;
    cargarAgendaRango(visibleRange.desde, visibleRange.hasta);
  }, [visibleRange, cargarAgendaRango]);

  useEffect(() => {
    return () => {
      if (fetchAbortRef.current) {
        fetchAbortRef.current.abort();
      }
    };
  }, []);

  const recargarActual = useCallback(() => {
    if (visibleRange) {
      cargarAgendaRango(visibleRange.desde, visibleRange.hasta);
    }
  }, [visibleRange, cargarAgendaRango]);

  const handleDatesSet = useCallback((dateInfo) => {
    setCalendarTitle(dateInfo.view.title);
    setActiveView(dateInfo.view.type);

    const desde = dayjs(dateInfo.start).format('YYYY-MM-DD');
    const hasta = dayjs(dateInfo.end).subtract(1, 'day').format('YYYY-MM-DD');
    setVisibleRange((prev) => {
      if (prev && prev.desde === desde && prev.hasta === hasta) {
        return prev;
      }
      return { desde, hasta };
    });
  }, []);

  const handleNavigate = (action) => {
    const api = calendarRef.current?.getApi();
    if (!api) return;
    if (action === 'prev') api.prev();
    if (action === 'next') api.next();
    if (action === 'today') api.today();
  };

  const handleChangeView = (_, nextView) => {
    if (!nextView) return;
    userPickedViewRef.current = true;
    const api = calendarRef.current?.getApi();
    if (api) {
      api.changeView(nextView);
    }
    setActiveView(nextView);
  };

  const { events, counts } = useMemo(
    () => buildDoctorCalendarEvents({ turnos, slots, filtro, isDark }),
    [turnos, slots, filtro, isDark]
  );

  const { slotMinTime, slotMaxTime } = useMemo(
    () => computeCalendarTimeBounds(events),
    [events]
  );

  const selectedTurno = useMemo(() => {
    if (!selectedTurnoId) return null;
    return turnos.find((t) => t.id === selectedTurnoId) || null;
  }, [turnos, selectedTurnoId]);

  const handleEventClick = useCallback((clickInfo) => {
    const props = clickInfo.event.extendedProps;
    if (props?.kind === 'TURNO' && props.turno) {
      setSelectedTurnoId(props.turno.id);
      setSelectedTurnoDuration(props.duracionMinutos || 30);
    } else if (props?.kind === 'SLOT_LIBRE' && props.slot) {
      setSlotDisableError('');
      setSlotToDisable({
        id: props.slot.id,
        fecha: props.fecha,
        horaInicio: props.horaInicio,
        horaFin: props.horaFin,
        duracionMinutos: props.duracionMinutos,
        especialidadNombre: props.especialidadNombre,
      });
    }
  }, []);

  const handleDateClick = useCallback((info) => {
    const api = calendarRef.current?.getApi();
    if (api && api.view.type === 'dayGridMonth') {
      userPickedViewRef.current = true;
      api.changeView('timeGridDay', info.dateStr);
    }
  }, []);

  const handleCambiarEstado = async (turnoId, nuevoEstado, fechaHora = null) => {
    if (
      (nuevoEstado === 'COMPLETADO' || nuevoEstado === 'AUSENTE') &&
      fechaHora &&
      dayjs(fechaHora).isAfter(dayjs())
    ) {
      mostrarToast('El horario del turno todavía no pasó. Volvé a intentarlo más tarde.', 'warning');
      return;
    }

    setUpdatingId(turnoId);
    try {
      await turnoService.cambiarEstado(turnoId, nuevoEstado);
      mostrarToast(
        nuevoEstado === 'COMPLETADO'
          ? 'Turno marcado como completado.'
          : 'Turno marcado como ausente.',
        'success'
      );
      recargarActual();
    } catch (err) {
      const mensajeBackend = err.response?.data?.mensaje || err.response?.data?.message;
      const esErrorRegla = err.response?.status >= 400 && err.response?.status < 500;
      mostrarToast(
        mensajeBackend || 'No se pudo actualizar el estado del turno.',
        esErrorRegla ? 'warning' : 'error'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleOpenCancelDialog = (turno) => {
    setTurnoACancelar(turno);
    setMotivoCancelacion('');
    setCancelError('');
    setCancelDialogOpen(true);
  };

  const handleCloseCancelDialog = () => {
    if (submittingCancel) return;
    setCancelDialogOpen(false);
    setTurnoACancelar(null);
    setMotivoCancelacion('');
    setCancelError('');
  };

  const handleConfirmarCancelacionDoctor = async () => {
    if (!motivoCancelacion.trim()) {
      setCancelError('La justificación de cancelación es obligatoria.');
      return;
    }

    setSubmittingCancel(true);
    setCancelError('');
    try {
      await turnoService.cancelarPorDoctor(turnoACancelar.id, motivoCancelacion.trim());
      handleCloseCancelDialog();
      setSelectedTurnoId(null);
      mostrarToast('Turno cancelado correctamente.', 'success');
      recargarActual();
    } catch (err) {
      setCancelError(err.response?.data?.mensaje || 'Error al procesar la cancelación.');
    } finally {
      setSubmittingCancel(false);
    }
  };

  const handleConfirmarDeshabilitarSlot = async () => {
    if (!slotToDisable?.id) return;
    setSubmittingSlotDisable(true);
    setSlotDisableError('');
    try {
      await doctorService.eliminarSlot(slotToDisable.id);
      setSlotToDisable(null);
      mostrarToast('Horario libre deshabilitado.', 'success');
      recargarActual();
    } catch (err) {
      setSlotDisableError(
        err.response?.data?.mensaje ||
          err.response?.data?.message ||
          'No se pudo deshabilitar el horario libre.'
      );
    } finally {
      setSubmittingSlotDisable(false);
    }
  };

  const renderEventContent = useCallback((eventInfo) => {
    const props = eventInfo.event.extendedProps;
    const isMonthView = eventInfo.view.type === 'dayGridMonth';

    if (props?.kind === 'SLOT_LIBRE') {
      return (
        <Box
          display="flex"
          alignItems="center"
          gap={0.5}
          sx={{ overflow: 'hidden', width: '100%', lineHeight: 1.2 }}
        >
          <Typography
            variant="caption"
            fontWeight={600}
            noWrap
            sx={{ color: 'inherit', fontSize: isMonthView ? '0.72rem' : '0.74rem' }}
          >
            {eventInfo.timeText ? `${eventInfo.timeText} · ` : ''}
            {props.especialidadNombre ? `Libre (${props.especialidadNombre})` : 'Horario libre'}
          </Typography>
        </Box>
      );
    }

    const turno = props?.turno;
    const isCompact = isMonthView || (props?.duracionMinutos || 30) <= 20;

    return (
      <Box sx={{ overflow: 'hidden', width: '100%', lineHeight: 1.2 }}>
        <Typography
          variant="caption"
          fontWeight={700}
          noWrap
          display="block"
          sx={{ color: 'inherit', fontSize: isMonthView ? '0.73rem' : '0.78rem' }}
        >
          {eventInfo.timeText ? `${eventInfo.timeText} ` : ''}
          {turno?.pacienteNombre || eventInfo.event.title}
        </Typography>
        {!isCompact && turno?.especialidadNombre && (
          <Typography
            variant="caption"
            noWrap
            display="block"
            sx={{ color: 'inherit', opacity: 0.82, fontSize: '0.7rem' }}
          >
            {turno.especialidadNombre}
          </Typography>
        )}
      </Box>
    );
  }, []);

  return (
    <Box>
      {/* Encabezado principal */}
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="flex-start"
        flexWrap="wrap"
        gap={2}
        mb={2.5}
      >
        <Box>
          <Typography variant="h4" fontWeight={700} color="primary" mb={0.5}>
            Mi Agenda
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Visualizá tus turnos y horarios disponibles en una grilla unificada. Tocá un turno para gestionarlo o un horario libre para deshabilitarlo.
          </Typography>
        </Box>
        <GoogleCalendarButton />
      </Box>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2, borderRadius: 2 }}
          action={
            <Button color="inherit" size="small" onClick={recargarActual}>
              Reintentar
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Barra de controles del calendario */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 1.5, md: 2 },
          mb: 2,
          borderRadius: 3,
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
        }}
      >
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap={1.5}
        >
          {/* Navegación temporal */}
          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
            <Box
              display="inline-flex"
              alignItems="center"
              border="1px solid"
              borderColor="divider"
              borderRadius={2}
              overflow="hidden"
            >
              <Tooltip title="Período anterior">
                <IconButton size="small" onClick={() => handleNavigate('prev')} aria-label="Período anterior">
                  <ChevronLeftIcon />
                </IconButton>
              </Tooltip>
              <Button
                size="small"
                color="inherit"
                startIcon={<TodayIcon fontSize="small" />}
                onClick={() => handleNavigate('today')}
                sx={{ px: 1.5, py: 0.5, borderRadius: 0, minWidth: 'auto' }}
              >
                Hoy
              </Button>
              <Tooltip title="Período siguiente">
                <IconButton size="small" onClick={() => handleNavigate('next')} aria-label="Período siguiente">
                  <ChevronRightIcon />
                </IconButton>
              </Tooltip>
            </Box>

            <Typography
              variant="h6"
              fontWeight={700}
              sx={{ textTransform: 'capitalize', ml: { xs: 0, sm: 0.5 } }}
            >
              {calendarTitle}
            </Typography>
          </Box>

          {/* Selector de vista + recargar */}
          <Box display="flex" alignItems="center" gap={1}>
            <ToggleButtonGroup
              value={activeView}
              exclusive
              onChange={handleChangeView}
              size="small"
              aria-label="Cambiar vista del calendario"
            >
              <ToggleButton value="timeGridWeek" aria-label="Vista semanal">
                <WeekViewIcon fontSize="small" sx={{ mr: { xs: 0, sm: 0.5 } }} />
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  Semana
                </Box>
              </ToggleButton>
              <ToggleButton value="timeGridDay" aria-label="Vista diaria">
                <DayViewIcon fontSize="small" sx={{ mr: { xs: 0, sm: 0.5 } }} />
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  Día
                </Box>
              </ToggleButton>
              <ToggleButton value="dayGridMonth" aria-label="Vista mensual">
                <MonthViewIcon fontSize="small" sx={{ mr: { xs: 0, sm: 0.5 } }} />
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  Mes
                </Box>
              </ToggleButton>
            </ToggleButtonGroup>

            <Tooltip title="Actualizar agenda">
              <span>
                <IconButton
                  size="small"
                  color="primary"
                  onClick={recargarActual}
                  disabled={loading}
                  aria-label="Actualizar agenda"
                  sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}
                >
                  <RefreshIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </Box>
        </Box>

        {/* Filtros rápidos + leyenda compacta */}
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap={1.5}
          pt={1}
          borderTop="1px solid"
          borderColor="divider"
        >
          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
            {[
              { key: AGENDA_FILTERS.TODOS, label: `Todos (${counts.todos})` },
              { key: AGENDA_FILTERS.RESERVADOS, label: `Reservados (${counts.reservados})` },
              { key: AGENDA_FILTERS.LIBRES, label: `Libres (${counts.libres})` },
            ].map((item) => (
              <Chip
                key={item.key}
                label={item.label}
                clickable
                size="small"
                color={filtro === item.key ? 'primary' : 'default'}
                variant={filtro === item.key ? 'filled' : 'outlined'}
                onClick={() => setFiltro(item.key)}
                sx={{ fontWeight: 600 }}
              />
            ))}
          </Box>

          <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap">
            {LEGEND_KEYS.map((key) => {
              const meta = STATUS_META[key];
              const swatch = isDark ? meta.dark : meta.light;
              return (
                <Box key={key} display="inline-flex" alignItems="center" gap={0.6}>
                  <Box
                    sx={{
                      width: 11,
                      height: 11,
                      borderRadius: '3px',
                      bgcolor: swatch.bg,
                      border: key === 'LIBRE' ? `1.5px dashed ${swatch.border}` : `2px solid ${swatch.border}`,
                    }}
                  />
                  <Typography variant="caption" color="text.secondary" fontWeight={500}>
                    {meta.label}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </Box>
      </Paper>

      {/* Contenedor FullCalendar v6 */}
      <Paper
        elevation={0}
        sx={{
          borderRadius: 3,
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <Box sx={{ height: 3, width: '100%' }}>
          {loading && <LinearProgress sx={{ height: 3 }} />}
        </Box>

        <DoctorCalendarStyles sx={{ p: { xs: 1, sm: 1.5 } }}>
          <FullCalendar
            ref={calendarRef}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            locale={esLocale}
            initialView={activeView}
            headerToolbar={false}
            firstDay={1}
            allDaySlot={false}
            nowIndicator
            stickyHeaderDates
            expandRows
            dayMaxEvents={3}
            slotDuration="00:30:00"
            slotMinTime={slotMinTime}
            slotMaxTime={slotMaxTime}
            slotLabelFormat={{
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            }}
            eventTimeFormat={{
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            }}
            height="auto"
            contentHeight={isMobile ? 560 : 660}
            events={events}
            datesSet={handleDatesSet}
            eventClick={handleEventClick}
            dateClick={handleDateClick}
            eventContent={renderEventContent}
            moreLinkText={(num) => `+${num} más`}
            noEventsText="No hay turnos ni horarios cargados en este período."
          />
        </DoctorCalendarStyles>
      </Paper>

      {/* Drawer lateral contextual del turno */}
      <TurnoDetailDrawer
        open={Boolean(selectedTurno)}
        turno={selectedTurno}
        duracionMinutos={selectedTurnoDuration}
        updatingId={updatingId}
        onClose={() => setSelectedTurnoId(null)}
        onCambiarEstado={handleCambiarEstado}
        onSolicitarCancelacion={handleOpenCancelDialog}
      />

      {/* Modal de justificación de cancelación obligatoria */}
      <CancelarTurnoDialog
        open={cancelDialogOpen}
        turno={turnoACancelar}
        motivo={motivoCancelacion}
        error={cancelError}
        submitting={submittingCancel}
        onChangeMotivo={setMotivoCancelacion}
        onClose={handleCloseCancelDialog}
        onConfirm={handleConfirmarCancelacionDoctor}
      />

      {/* Modal de confirmación para deshabilitar horario libre */}
      <SlotConfirmDialog
        open={Boolean(slotToDisable)}
        slotInfo={slotToDisable}
        submitting={submittingSlotDisable}
        error={slotDisableError}
        onClose={() => setSlotToDisable(null)}
        onConfirm={handleConfirmarDeshabilitarSlot}
      />

      {/* Toast de feedback */}
      <Snackbar
        key={toast.key}
        open={toast.open}
        autoHideDuration={2500}
        onClose={(_, reason) => {
          if (reason === 'clickaway') return;
          setToast((prev) => ({ ...prev, open: false }));
        }}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setToast((prev) => ({ ...prev, open: false }))}
          severity={toast.severity}
          variant="filled"
          elevation={6}
          sx={{ width: '100%' }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default DoctorAgenda;
