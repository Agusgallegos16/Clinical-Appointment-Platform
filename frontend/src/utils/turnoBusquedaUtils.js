const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const isValidCalendarDate = (year, month, day) => {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

export const cleanTurnoSearchParams = (params) =>
  Object.fromEntries(
    Object.entries(params || {}).filter(
      ([, value]) => value !== '' && value !== null && value !== undefined
    )
  );

export const extractFechaTurnoISO = (fechaHora, fallbackDate = '') => {
  if (typeof fechaHora === 'string') {
    const candidate = fechaHora.trim().slice(0, 10);
    const match = ISO_DATE_PATTERN.exec(candidate);
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      if (isValidCalendarDate(year, month, day)) {
        return candidate;
      }
    }
  }
  return fallbackDate;
};

export const resolveAgendaDateFromState = (locationState, fallbackDate) => {
  const rawFecha = locationState?.fecha;
  if (typeof rawFecha !== 'string') {
    return fallbackDate;
  }
  const trimmed = rawFecha.trim();
  const match = ISO_DATE_PATTERN.exec(trimmed);
  if (!match) {
    return fallbackDate;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return isValidCalendarDate(year, month, day) ? trimmed : fallbackDate;
};
