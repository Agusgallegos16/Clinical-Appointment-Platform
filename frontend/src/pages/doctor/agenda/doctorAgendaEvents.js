import dayjs from 'dayjs';

export const DEFAULT_TURNO_DURATION_MINUTES = 30;

export const AGENDA_FILTERS = {
  TODOS: 'TODOS',
  RESERVADOS: 'RESERVADOS',
  LIBRES: 'LIBRES',
};

export const STATUS_META = {
  CONFIRMADO: {
    label: 'Confirmado',
    chipColor: 'primary',
    light: { bg: '#e0f2fe', border: '#0284c7', text: '#0c4a6e' },
    dark: { bg: 'rgba(2, 132, 199, 0.28)', border: '#38bdf8', text: '#e0f2fe' },
  },
  PENDIENTE: {
    label: 'Pendiente',
    chipColor: 'info',
    light: { bg: '#eef2ff', border: '#4f46e5', text: '#312e81' },
    dark: { bg: 'rgba(99, 102, 241, 0.28)', border: '#818cf8', text: '#e0e7ff' },
  },
  COMPLETADO: {
    label: 'Completado',
    chipColor: 'success',
    light: { bg: '#dcfce7', border: '#16a34a', text: '#14532d' },
    dark: { bg: 'rgba(22, 163, 74, 0.28)', border: '#4ade80', text: '#dcfce7' },
  },
  AUSENTE: {
    label: 'Ausente',
    chipColor: 'warning',
    light: { bg: '#fef3c7', border: '#d97706', text: '#78350f' },
    dark: { bg: 'rgba(217, 119, 6, 0.28)', border: '#fbbf24', text: '#fef3c7' },
  },
  CANCELADO: {
    label: 'Cancelado',
    chipColor: 'error',
    light: { bg: '#fee2e2', border: '#dc2626', text: '#7f1d1d' },
    dark: { bg: 'rgba(220, 38, 38, 0.28)', border: '#f87171', text: '#fee2e2' },
  },
  LIBRE: {
    label: 'Horario libre',
    chipColor: 'secondary',
    light: { bg: '#f0fdfa', border: '#0d9488', text: '#115e59' },
    dark: { bg: 'rgba(13, 148, 136, 0.18)', border: '#2dd4bf', text: '#ccfbf1' },
  },
};

export const getStatusMeta = (estado) => {
  return STATUS_META[estado] || STATUS_META.CONFIRMADO;
};

export const normalizeDateString = (raw) => {
  if (!raw) return null;
  if (typeof raw === 'string') {
    return raw.substring(0, 10);
  }
  if (Array.isArray(raw) && raw.length >= 3) {
    const y = String(raw[0]).padStart(4, '0');
    const m = String(raw[1]).padStart(2, '0');
    const d = String(raw[2]).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return null;
};

export const normalizeTimeString = (raw) => {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const parts = raw.split(':');
    if (parts.length >= 2) {
      return `${String(parts[0]).padStart(2, '0')}:${String(parts[1]).padStart(2, '0')}`;
    }
    return raw.substring(0, 5);
  }
  if (Array.isArray(raw) && raw.length >= 2) {
    const h = String(raw[0]).padStart(2, '0');
    const m = String(raw[1]).padStart(2, '0');
    return `${h}:${m}`;
  }
  return null;
};

const buildSlotKey = (fechaStr, horaHHmm) => `${fechaStr}|${horaHHmm}`;

const extractTurnoDateAndTime = (fechaHora) => {
  if (!fechaHora) return { fecha: null, hora: null, startIso: null };
  const parsed = dayjs(fechaHora);
  if (!parsed.isValid()) return { fecha: null, hora: null, startIso: null };
  return {
    fecha: parsed.format('YYYY-MM-DD'),
    hora: parsed.format('HH:mm'),
    startIso: parsed.format('YYYY-MM-DDTHH:mm:ss'),
  };
};

export const buildDoctorCalendarEvents = ({
  turnos = [],
  slots = [],
  filtro = AGENDA_FILTERS.TODOS,
  isDark = false,
}) => {
  const paletteKey = isDark ? 'dark' : 'light';
  const slotByKey = new Map();

  if (Array.isArray(slots)) {
    slots.forEach((slot) => {
      if (!slot) return;
      const fecha = normalizeDateString(slot.fecha);
      const horaInicio = normalizeTimeString(slot.horaInicio);
      if (fecha && horaInicio) {
        slotByKey.set(buildSlotKey(fecha, horaInicio), slot);
      }
    });
  }

  const occupiedRanges = [];
  const turnoEvents = [];

  if (Array.isArray(turnos)) {
    turnos.forEach((turno) => {
      if (!turno || turno.estado === 'CANCELADO') return;

      const { fecha, hora, startIso } = extractTurnoDateAndTime(turno.fechaHora);
      if (!fecha || !hora || !startIso) return;

      const key = buildSlotKey(fecha, hora);
      const matchingSlot = slotByKey.get(key);
      const duracionMinutos =
        Number(turno.duracionMinutos) > 0
          ? Number(turno.duracionMinutos)
          : matchingSlot && Number(matchingSlot.duracionMinutos) > 0
            ? Number(matchingSlot.duracionMinutos)
            : DEFAULT_TURNO_DURATION_MINUTES;

      const startMs = dayjs(startIso).valueOf();
      const endObj = dayjs(startIso).add(duracionMinutos, 'minute');
      const endIso = endObj.format('YYYY-MM-DDTHH:mm:ss');
      occupiedRanges.push({ startMs, endMs: endObj.valueOf() });

      const statusMeta = getStatusMeta(turno.estado);
      const colors = statusMeta[paletteKey];

      turnoEvents.push({
        id: `turno-${turno.id}`,
        title: turno.pacienteNombre || 'Paciente',
        start: startIso,
        end: endIso,
        backgroundColor: colors.bg,
        borderColor: colors.border,
        textColor: colors.text,
        classNames: ['fc-event-turno', `fc-event-estado-${String(turno.estado || '').toLowerCase()}`],
        extendedProps: {
          kind: 'TURNO',
          turno,
          duracionMinutos,
          statusMeta,
        },
      });
    });
  }

  const slotEvents = [];

  if (Array.isArray(slots)) {
    slots.forEach((slot) => {
      if (!slot) return;
      const fecha = normalizeDateString(slot.fecha);
      const horaInicio = normalizeTimeString(slot.horaInicio);
      if (!fecha || !horaInicio) return;

      const startIso = `${fecha}T${horaInicio}:00`;
      const horaFin = normalizeTimeString(slot.horaFin);
      const duracionMinutos =
        Number(slot.duracionMinutos) > 0 ? Number(slot.duracionMinutos) : DEFAULT_TURNO_DURATION_MINUTES;
      const endIso = horaFin
        ? `${fecha}T${horaFin}:00`
        : dayjs(startIso).add(duracionMinutos, 'minute').format('YYYY-MM-DDTHH:mm:ss');

      const slotStartMs = dayjs(startIso).valueOf();
      const slotEndMs = dayjs(endIso).valueOf();
      const overlapsOccupied = occupiedRanges.some(
        (r) => slotStartMs < r.endMs && r.startMs < slotEndMs
      );
      if (overlapsOccupied) {
        return; // Occupied or overlapped by an active appointment
      }

      const statusMeta = STATUS_META.LIBRE;
      const colors = statusMeta[paletteKey];
      const espNombre = slot.especialidadNombre || slot.especialidad?.nombre || null;

      slotEvents.push({
        id: `slot-${slot.id}`,
        title: espNombre ? `Libre · ${espNombre}` : 'Horario libre',
        start: startIso,
        end: endIso,
        backgroundColor: colors.bg,
        borderColor: colors.border,
        textColor: colors.text,
        classNames: ['fc-event-slot-libre'],
        extendedProps: {
          kind: 'SLOT_LIBRE',
          slot,
          fecha,
          horaInicio,
          horaFin: horaFin || dayjs(endIso).format('HH:mm'),
          duracionMinutos,
          especialidadNombre: espNombre,
          statusMeta,
        },
      });
    });
  }

  const counts = {
    reservados: turnoEvents.length,
    libres: slotEvents.length,
    todos: turnoEvents.length + slotEvents.length,
  };

  let events;
  if (filtro === AGENDA_FILTERS.RESERVADOS) {
    events = turnoEvents;
  } else if (filtro === AGENDA_FILTERS.LIBRES) {
    events = slotEvents;
  } else {
    events = [...turnoEvents, ...slotEvents];
  }

  return { events, counts };
};

export const computeCalendarTimeBounds = (events = []) => {
  let minHour = 7;
  let maxHour = 21;

  events.forEach((ev) => {
    if (!ev?.start) return;
    const start = dayjs(ev.start);
    const end = ev.end ? dayjs(ev.end) : start.add(DEFAULT_TURNO_DURATION_MINUTES, 'minute');
    if (start.isValid()) {
      minHour = Math.min(minHour, start.hour());
    }
    if (end.isValid()) {
      const endCeilingHour = end.minute() > 0 ? end.hour() + 1 : end.hour();
      maxHour = Math.max(maxHour, Math.min(24, endCeilingHour));
    }
  });

  const pad = (h) => `${String(Math.max(0, Math.min(24, h))).padStart(2, '0')}:00:00`;
  return {
    slotMinTime: pad(minHour),
    slotMaxTime: pad(maxHour),
  };
};
