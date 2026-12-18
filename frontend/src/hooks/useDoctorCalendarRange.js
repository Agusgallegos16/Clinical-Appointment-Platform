import { useCallback, useEffect, useRef, useState } from 'react';
import dayjs from 'dayjs';
import { doctorService } from '../api/doctorService';
import { isCancel } from '../api/axiosClient';

export const getMondayOf = (dateLike) => {
  const d = dayjs(dateLike).startOf('day');
  const day = d.day(); // 0 = Sunday, 1 = Monday ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  return d.add(diffToMonday, 'day');
};

export const useDoctorCalendarRange = (doctorId, { enabled = true, initialReferenceDate = null } = {}) => {
  const rangeAbortRef = useRef(null);

  const [slots, setSlots] = useState([]);
  const [turnos, setTurnos] = useState([]);
  const [loadingCalendar, setLoadingCalendar] = useState(Boolean(enabled && doctorId));
  const [calendarError, setCalendarError] = useState('');
  const [visibleRange, setVisibleRange] = useState(null);
  const [currentWeekStart, setCurrentWeekStart] = useState(() =>
    getMondayOf(initialReferenceDate || dayjs())
  );

  const cargarCalendarioRango = useCallback(
    async (desde, hasta) => {
      if (!enabled || !doctorId || !desde || !hasta) return;

      if (rangeAbortRef.current) {
        rangeAbortRef.current.abort();
      }
      const controller = new AbortController();
      rangeAbortRef.current = controller;

      setLoadingCalendar(true);
      setCalendarError('');
      try {
        const [dataTurnos, dataSlots] = await Promise.all([
          doctorService.obtenerAgendaRango(doctorId, desde, hasta, { signal: controller.signal }),
          doctorService.obtenerSlots(doctorId, desde, hasta, { signal: controller.signal }),
        ]);
        setTurnos(Array.isArray(dataTurnos) ? dataTurnos : []);
        setSlots(Array.isArray(dataSlots) ? dataSlots : []);
      } catch (err) {
        if (isCancel(err)) return;
        console.error('Error al cargar calendario de horarios:', err);
        const msg =
          err.response?.data?.mensaje ||
          err.response?.data?.message ||
          'No se pudieron cargar los turnos y horarios para el período seleccionado.';
        setCalendarError(msg);
      } finally {
        if (!controller.signal.aborted) {
          setLoadingCalendar(false);
        }
      }
    },
    [doctorId, enabled]
  );

  useEffect(() => {
    if (!enabled || !visibleRange) return;
    cargarCalendarioRango(visibleRange.desde, visibleRange.hasta);
  }, [enabled, visibleRange, cargarCalendarioRango]);

  useEffect(() => {
    return () => {
      if (rangeAbortRef.current) {
        rangeAbortRef.current.abort();
      }
    };
  }, []);

  const recargarCalendarioActual = useCallback(() => {
    if (visibleRange) {
      cargarCalendarioRango(visibleRange.desde, visibleRange.hasta);
    }
  }, [visibleRange, cargarCalendarioRango]);

  const handleVisibleRangeChange = useCallback((desde, hasta, referenceDate = null) => {
    setVisibleRange((prev) => {
      if (prev && prev.desde === desde && prev.hasta === hasta) {
        return prev;
      }
      return { desde, hasta };
    });

    const anchor = referenceDate ? dayjs(referenceDate) : dayjs(desde);
    if (anchor.isValid()) {
      setCurrentWeekStart(getMondayOf(anchor));
    }
  }, []);

  return {
    turnos,
    slots,
    loadingCalendar,
    calendarError,
    visibleRange,
    currentWeekStart,
    handleVisibleRangeChange,
    recargarCalendarioActual,
  };
};
