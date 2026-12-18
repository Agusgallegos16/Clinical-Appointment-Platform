import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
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

import DoctorCalendarStyles from '../../pages/doctor/agenda/DoctorCalendarStyles';
import {
  AGENDA_FILTERS,
  STATUS_META,
  buildDoctorCalendarEvents,
  computeCalendarTimeBounds,
} from '../../pages/doctor/agenda/doctorAgendaEvents';

const LEGEND_KEYS = ['CONFIRMADO', 'COMPLETADO', 'AUSENTE', 'LIBRE'];

const DoctorAgendaCalendar = ({
  turnos,
  slots,
  loadingCalendar,
  calendarError,
  initialDate,
  onVisibleRangeChange,
  onRefreshCalendar,
  onSelectTurno,
  onSelectSlotLibre,
  onTitleChange,
  toolbarActions = null,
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
      if (onTitleChange) {
        onTitleChange(dateInfo.view.title);
      }
      setActiveView(dateInfo.view.type);

      const desde = dayjs(dateInfo.start).format('YYYY-MM-DD');
      const hasta = dayjs(dateInfo.end).subtract(1, 'day').format('YYYY-MM-DD');
      const referenceDate = dateInfo.view.currentStart || dateInfo.start;
      onVisibleRangeChange(desde, hasta, referenceDate);
    },
    [onVisibleRangeChange, onTitleChange]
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
      if (props?.kind === 'TURNO' && props.turno && onSelectTurno) {
        onSelectTurno(props.turno, props.duracionMinutos || 30);
      } else if (props?.kind === 'SLOT_LIBRE' && props.slot && onSelectSlotLibre) {
        onSelectSlotLibre({
          id: props.slot.id,
          fecha: props.fecha,
          horaInicio: props.horaInicio,
          horaFin: props.horaFin,
          duracionMinutos: props.duracionMinutos,
          especialidadId: props.slot.especialidadId,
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

          {/* Selector de vista + acciones opcionales + actualizar */}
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

            {toolbarActions}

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
            initialDate={initialDate || undefined}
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
    </>
  );
};

export default DoctorAgendaCalendar;
