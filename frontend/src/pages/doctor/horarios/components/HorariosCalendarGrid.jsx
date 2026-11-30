import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  IconButton,
  LinearProgress,
  Paper,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  Add as AddIcon,
  CalendarViewDay as DayViewIcon,
  CalendarViewMonth as MonthViewIcon,
  CalendarViewWeek as WeekViewIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Delete as DeleteIcon,
  DeleteSweep as DeleteSweepIcon,
  EventNote as TemplateIcon,
  MedicalServices as MedicalIcon,
  Refresh as RefreshIcon,
  Settings as SettingsIcon,
  Today as TodayIcon,
} from '@mui/icons-material';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import esLocale from '@fullcalendar/core/locales/es';
import dayjs from 'dayjs';
import 'dayjs/locale/es';

import DoctorCalendarStyles from '../../agenda/DoctorCalendarStyles';
import {
  AGENDA_FILTERS,
  STATUS_META,
  buildDoctorCalendarEvents,
  computeCalendarTimeBounds,
} from '../../agenda/doctorAgendaEvents';
import {
  calcularFechaInicioVigencia,
  calcularFechaHastaVigencia,
} from '../utils/horariosFormatters';

const LEGEND_KEYS = ['CONFIRMADO', 'PENDIENTE', 'COMPLETADO', 'AUSENTE', 'LIBRE'];

const HorariosCalendarGrid = ({
  turnos,
  slots,
  loadingCalendar,
  calendarError,
  onVisibleRangeChange,
  onRefreshCalendar,
  onSelectTurno,
  onSelectSlotLibre,
  currentWeekStart,
  setShowClearWeekModal,
  handleOpenManualWizard,
  plantillas,
  handleOpenTemplateWizard,
  horariosVisiblesEnPeriodo,
  loadingHorarios,
  handleOpenEditModal,
  setSelectedHorarioDelete,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const calendarRef = useRef(null);
  const userPickedViewRef = useRef(false);

  const [activeView, setActiveView] = useState(() => (isMobile ? 'timeGridDay' : 'timeGridWeek'));
  const [calendarTitle, setCalendarTitle] = useState('');
  const [filtro, setFiltro] = useState(AGENDA_FILTERS.TODOS);

  useEffect(() => {
    if (userPickedViewRef.current) return;
    const targetView = isMobile ? 'timeGridDay' : 'timeGridWeek';
    const api = calendarRef.current?.getApi();
    if (api && api.view.type !== targetView) {
      api.changeView(targetView);
    }
    setActiveView(targetView);
  }, [isMobile]);

  const handleDatesSet = useCallback(
    (dateInfo) => {
      setCalendarTitle(dateInfo.view.title);
      setActiveView(dateInfo.view.type);

      const desde = dayjs(dateInfo.start).format('YYYY-MM-DD');
      const hasta = dayjs(dateInfo.end).subtract(1, 'day').format('YYYY-MM-DD');
      const referenceDate = dateInfo.view.currentStart || dateInfo.start;
      onVisibleRangeChange(desde, hasta, referenceDate);
    },
    [onVisibleRangeChange]
  );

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

  const handleEventClick = useCallback(
    (clickInfo) => {
      const props = clickInfo.event.extendedProps;
      if (props?.kind === 'TURNO' && props.turno) {
        onSelectTurno(props.turno, props.duracionMinutos || 30);
      } else if (props?.kind === 'SLOT_LIBRE' && props.slot) {
        onSelectSlotLibre({
          id: props.slot.id,
          fecha: props.fecha,
          horaInicio: props.horaInicio,
          horaFin: props.horaFin,
          duracionMinutos: props.duracionMinutos,
          especialidadNombre: props.especialidadNombre,
        });
      }
    },
    [onSelectTurno, onSelectSlotLibre]
  );

  const handleDateClick = useCallback((info) => {
    const api = calendarRef.current?.getApi();
    if (api && api.view.type === 'dayGridMonth') {
      userPickedViewRef.current = true;
      api.changeView('timeGridDay', info.dateStr);
    }
  }, []);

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
    <>
      {calendarError && (
        <Alert
          severity="error"
          sx={{ mb: 2, borderRadius: 2 }}
          action={
            <Button color="inherit" size="small" onClick={onRefreshCalendar}>
              Reintentar
            </Button>
          }
        >
          {calendarError}
        </Alert>
      )}

      {/* BARRA DE CONTROLES DEL CALENDARIO */}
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

          {/* Selector de vista + limpiar semana + actualizar */}
          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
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

            <Tooltip title={`Borrar horarios de la semana del ${currentWeekStart.format('DD/MM')} al ${currentWeekStart.add(6, 'day').format('DD/MM')}`}>
              <Button
                variant="outlined"
                color="error"
                size="small"
                startIcon={<DeleteSweepIcon fontSize="small" />}
                onClick={() => setShowClearWeekModal(true)}
                sx={{ py: 0.65 }}
              >
                <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
                  Limpiar Semana
                </Box>
              </Button>
            </Tooltip>

            <Tooltip title="Actualizar calendario">
              <span>
                <IconButton
                  size="small"
                  color="primary"
                  onClick={onRefreshCalendar}
                  disabled={loadingCalendar}
                  aria-label="Actualizar calendario"
                  sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}
                >
                  <RefreshIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </Box>
        </Box>

        {/* Filtros rápidos + leyenda */}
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

      {/* CALENDARIO FULLCALENDAR V6 */}
      <Paper
        elevation={0}
        sx={{
          mb: 3.5,
          borderRadius: 3,
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <Box sx={{ height: 3, width: '100%' }}>
          {loadingCalendar && <LinearProgress sx={{ height: 3 }} />}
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
            contentHeight={isMobile ? 540 : 640}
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

      {/* PARTE INFERIOR: ACCIONES DE CARGA DE HORARIOS | FRANJAS CONFIGURADAS */}
      <Grid container spacing={3} alignItems="flex-start">
        <Grid item xs={12} md={5}>
          <Paper elevation={0} sx={{ p: 3, borderRadius: 3 }}>
            <Box display="flex" flexDirection="column" gap={2}>
              <Button
                variant="contained"
                color="primary"
                size="large"
                fullWidth
                startIcon={<AddIcon sx={{ fontSize: 28 }} />}
                onClick={handleOpenManualWizard}
                sx={{
                  py: 1.8,
                  px: 2.5,
                  borderRadius: 2.5,
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  justifyContent: 'flex-start',
                  textAlign: 'left',
                }}
              >
                <Box textTransform="none">
                  <Typography variant="subtitle1" fontWeight={700} lineHeight={1.2}>
                    Agregar Franja De Turnos
                  </Typography>
                  <Typography variant="caption" sx={{ opacity: 0.92 }}>
                    Configurá un día, rango horario y especialidad manualmente.
                  </Typography>
                </Box>
              </Button>

              {plantillas.length > 0 && (
                <Button
                  variant="contained"
                  color="secondary"
                  size="large"
                  fullWidth
                  startIcon={<TemplateIcon sx={{ fontSize: 28 }} />}
                  onClick={handleOpenTemplateWizard}
                  sx={{
                    py: 1.8,
                    px: 2.5,
                    borderRadius: 2.5,
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    justifyContent: 'flex-start',
                    textAlign: 'left',
                  }}
                >
                  <Box textTransform="none">
                    <Typography variant="subtitle1" fontWeight={700} lineHeight={1.2}>
                      Aplicar una Plantilla
                    </Typography>
                    <Typography variant="caption" sx={{ opacity: 0.92 }}>
                      Reutilizá un modelo de horario guardado previamente.
                    </Typography>
                  </Box>
                </Button>
              )}
            </Box>
          </Paper>
        </Grid>

        <Grid item xs={12} md={7}>
          <Paper elevation={0} sx={{ p: 3, borderRadius: 3, height: '100%' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={2.5}>
              <Box display="flex" alignItems="center" gap={1}>
                <MedicalIcon color="primary" />
                <Typography variant="h6" fontWeight={700}>
                  Franjas Vigentes ({horariosVisiblesEnPeriodo.length})
                </Typography>
              </Box>
              <Typography variant="caption" color="text.secondary" fontWeight={500} sx={{ textTransform: 'capitalize' }}>
                {calendarTitle}
              </Typography>
            </Box>

            {loadingHorarios ? (
              <Box display="flex" justifyContent="center" py={4}>
                <CircularProgress />
              </Box>
            ) : horariosVisiblesEnPeriodo.length === 0 ? (
              <Alert severity="info" sx={{ borderRadius: 2 }}>
                No tenés franjas horarias configuradas para este período. Usá <strong>&quot;Agregar Franja De Turnos&quot;</strong> o <strong>&quot;Aplicar una Plantilla&quot;</strong> para habilitar tus horarios.
              </Alert>
            ) : (
              <Grid container spacing={2}>
                {horariosVisiblesEnPeriodo.map((h) => (
                  <Grid item xs={12} key={h.id}>
                    <Card
                      variant="outlined"
                      sx={{
                        borderRadius: 2.5,
                        transition: '0.2s',
                        '&:hover': { borderColor: 'primary.main' },
                      }}
                    >
                      <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                        <Box display="flex" justifyContent="space-between" alignItems="center" gap={1}>
                          <Box display="flex" alignItems="center" gap={1.5} minWidth={0}>
                            <MedicalIcon color="primary" />
                            <Box minWidth={0}>
                              <Typography fontWeight={700}>
                                {h.especialidad ? h.especialidad.nombre : 'General'} —{' '}
                                {h.diaSemana ? `Todos los ${h.diaSemana}` : `Fecha Puntual: ${h.fecha}`}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" display="block">
                                {h.horaInicio} hs a {h.horaFin} hs ({h.duracionTurnoMinutos} min/turno)
                              </Typography>
                              {(h.diaSemana || h.fechaDesde || h.fechaHasta) && (
                                <Typography variant="caption" color="primary.main" fontWeight={600} display="block">
                                  Vigencia: {calcularFechaInicioVigencia(h.fechaDesde, h.diaSemana)} ➔{' '}
                                  {calcularFechaHastaVigencia(h.fechaDesde, h.fechaHasta, h.diaSemana)}
                                </Typography>
                              )}
                            </Box>
                          </Box>

                          <Box display="flex" gap={0.5} flexShrink={0}>
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => handleOpenEditModal(h)}
                              title="Editar Franja"
                              aria-label={`Configurar franja horaria ${h.horaInicio} a ${h.horaFin}`}
                            >
                              <SettingsIcon fontSize="small" />
                            </IconButton>
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => setSelectedHorarioDelete(h)}
                              title="Eliminar Franja"
                              aria-label={`Eliminar franja horaria ${h.horaInicio} a ${h.horaFin}`}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </Paper>
        </Grid>
      </Grid>
    </>
  );
};

export default HorariosCalendarGrid;
