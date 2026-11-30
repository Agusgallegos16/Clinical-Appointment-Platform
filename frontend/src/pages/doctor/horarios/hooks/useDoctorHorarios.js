import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dayjs from 'dayjs';
import { useAuth } from '../../../../context/AuthContext';
import { doctorService } from '../../../../api/doctorService';
import { turnoService } from '../../../../api/turnoService';
import { isCancel } from '../../../../api/axiosClient';
import { normalizeFecha, normalizeHora } from '../utils/horariosFormatters';

const getMondayOf = (dateLike) => {
  const d = dayjs(dateLike).startOf('day');
  const day = d.day(); // 0 = Sunday, 1 = Monday ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  return d.add(diffToMonday, 'day');
};

export const useDoctorHorarios = () => {
  const { entidadId } = useAuth();
  const todayStr = dayjs().format('YYYY-MM-DD');

  const rangeAbortRef = useRef(null);

  const [doctorInfo, setDoctorInfo] = useState(null);
  const [horarios, setHorarios] = useState([]);
  const [plantillas, setPlantillas] = useState([]);
  const [slots, setSlots] = useState([]);
  const [turnos, setTurnos] = useState([]);
  const [loadingHorarios, setLoadingHorarios] = useState(true);
  const [loadingCalendar, setLoadingCalendar] = useState(true);
  const [calendarError, setCalendarError] = useState('');
  const [saving, setSaving] = useState(false);

  // Pop-up modal centrado de error o advertencia y alertas
  const [errorModal, setErrorModal] = useState('');
  const [errorModalTitle, setErrorModalTitle] = useState('Atención');
  const [success, setSuccess] = useState('');
  const [toast, setToast] = useState({ open: false, message: '', severity: 'warning', key: 0 });

  // Rango visible sincronizado con FullCalendar
  const [visibleRange, setVisibleRange] = useState(null);
  const [currentWeekStart, setCurrentWeekStart] = useState(() => getMondayOf(dayjs()));

  // Drawer lateral de turno + acciones de estado / cancelación
  const [selectedTurnoId, setSelectedTurnoId] = useState(null);
  const [selectedTurnoDuration, setSelectedTurnoDuration] = useState(30);
  const [updatingTurnoId, setUpdatingTurnoId] = useState(null);

  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [turnoACancelar, setTurnoACancelar] = useState(null);
  const [motivoCancelacion, setMotivoCancelacion] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [submittingCancel, setSubmittingCancel] = useState(false);

  // Confirmación de deshabilitar slot libre
  const [slotToDisable, setSlotToDisable] = useState(null);
  const [slotDisableError, setSlotDisableError] = useState('');
  const [submittingSlotDisable, setSubmittingSlotDisable] = useState(false);

  // WIZARD MODAL 1: AGREGAR FRANJA HORARIA MANUAL
  const [openManualWizard, setOpenManualWizard] = useState(false);
  const [activeStepManual, setActiveStepManual] = useState(0);
  const [selectedEspecialidadId, setSelectedEspecialidadId] = useState('');
  const [tipoHorario, setTipoHorario] = useState('RECURRENTE');
  const [diaSemana, setDiaSemana] = useState('LUNES');
  const [fechaPuntual, setFechaPuntual] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [horaInicio, setHoraInicio] = useState('09:00');
  const [horaFin, setHoraFin] = useState('13:00');
  const [duracionTurno, setDuracionTurno] = useState(30);

  // WIZARD MODAL 2: APLICAR PLANTILLA
  const [openTemplateWizard, setOpenTemplateWizard] = useState(false);
  const [activeStepTemplate, setActiveStepTemplate] = useState(0);
  const [selectedPlantillaId, setSelectedPlantillaId] = useState('');
  const [tipoAplicacion, setTipoAplicacion] = useState('RECURRENTE');
  const [diaAplicar, setDiaAplicar] = useState('LUNES');
  const [fechaAplicar, setFechaAplicar] = useState('');
  const [fechaDesdeAplicar, setFechaDesdeAplicar] = useState('');
  const [fechaHastaAplicar, setFechaHastaAplicar] = useState('');
  const [applying, setApplying] = useState(false);

  // Modales de edición / eliminación / limpiar semana
  const [editingHorario, setEditingHorario] = useState(null);
  const [editFormData, setEditFormData] = useState({
    especialidadId: '',
    diaSemana: 'LUNES',
    fecha: '',
    fechaDesde: '',
    fechaHasta: '',
    horaInicio: '09:00',
    horaFin: '13:00',
    duracionTurnoMinutos: 30,
  });
  const [showClearWeekModal, setShowClearWeekModal] = useState(false);
  const [clearingWeek, setClearingWeek] = useState(false);
  const [selectedHorarioDelete, setSelectedHorarioDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const triggerErrorModal = useCallback((msg, title = 'Conflicto de Horario') => {
    setErrorModalTitle(title);
    setErrorModal(msg);
  }, []);

  const mostrarToast = useCallback((message, severity = 'warning') => {
    setToast({ open: true, message, severity, key: Date.now() });
  }, []);

  const cargarPerfilDoctor = useCallback(async () => {
    if (!entidadId) return;
    try {
      const doc = await doctorService.obtenerPorId(entidadId);
      setDoctorInfo(doc);
      if (doc.especialidades && doc.especialidades.length > 0) {
        setSelectedEspecialidadId((prev) => prev || doc.especialidades[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  }, [entidadId]);

  const cargarHorarios = useCallback(async () => {
    if (!entidadId) return;
    try {
      const data = await doctorService.obtenerHorarios(entidadId);
      const normalized = (Array.isArray(data) ? data : []).map((h) => ({
        ...h,
        fecha: normalizeFecha(h.fecha),
        fechaDesde: normalizeFecha(h.fechaDesde),
        fechaHasta: normalizeFecha(h.fechaHasta),
        horaInicio: normalizeHora(h.horaInicio),
        horaFin: normalizeHora(h.horaFin),
      }));
      setHorarios(normalized);
    } catch (err) {
      triggerErrorModal('Error al obtener la lista de horarios.', 'Error de Carga');
    } finally {
      setLoadingHorarios(false);
    }
  }, [entidadId, triggerErrorModal]);

  const cargarPlantillas = useCallback(async () => {
    if (!entidadId) return;
    try {
      const data = await doctorService.listarPlantillas(entidadId);
      setPlantillas(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    }
  }, [entidadId]);

  const cargarCalendarioRango = useCallback(
    async (desde, hasta) => {
      if (!entidadId || !desde || !hasta) return;

      if (rangeAbortRef.current) {
        rangeAbortRef.current.abort();
      }
      const controller = new AbortController();
      rangeAbortRef.current = controller;

      setLoadingCalendar(true);
      setCalendarError('');
      try {
        const [dataTurnos, dataSlots] = await Promise.all([
          doctorService.obtenerAgendaRango(entidadId, desde, hasta, { signal: controller.signal }),
          doctorService.obtenerSlots(entidadId, desde, hasta, { signal: controller.signal }),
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
    [entidadId]
  );

  // Carga inicial de datos de configuración del doctor (solo cambia si cambia entidadId)
  useEffect(() => {
    if (!entidadId) return;
    cargarPerfilDoctor();
    cargarHorarios();
    cargarPlantillas();
  }, [entidadId, cargarPerfilDoctor, cargarHorarios, cargarPlantillas]);

  // Carga reactiva del rango visible del calendario
  useEffect(() => {
    if (!visibleRange) return;
    cargarCalendarioRango(visibleRange.desde, visibleRange.hasta);
  }, [visibleRange, cargarCalendarioRango]);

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

  const horariosVisiblesEnPeriodo = useMemo(() => {
    const periodStart = visibleRange
      ? dayjs(visibleRange.desde).startOf('day')
      : currentWeekStart.startOf('day');
    const periodEnd = visibleRange
      ? dayjs(visibleRange.hasta).endOf('day')
      : currentWeekStart.add(6, 'day').endOf('day');

    const diasOrden = {
      LUNES: 1,
      MARTES: 2,
      MIERCOLES: 3,
      JUEVES: 4,
      VIERNES: 5,
      SABADO: 6,
      DOMINGO: 7,
    };

    const filtrados = horarios.filter((h) => {
      if (h.fecha) {
        const f = dayjs(h.fecha);
        return (
          (f.isAfter(periodStart) || f.isSame(periodStart, 'day')) &&
          (f.isBefore(periodEnd) || f.isSame(periodEnd, 'day'))
        );
      }
      if (h.diaSemana) {
        if (h.fechaDesde && dayjs(h.fechaDesde).isAfter(periodEnd, 'day')) return false;
        if (h.fechaHasta && dayjs(h.fechaHasta).isBefore(periodStart, 'day')) return false;
        return true;
      }
      return true;
    });

    return filtrados.sort((a, b) => {
      const diaA = a.fecha ? (dayjs(a.fecha).day() === 0 ? 7 : dayjs(a.fecha).day()) : (diasOrden[a.diaSemana] ?? 0);
      const diaB = b.fecha ? (dayjs(b.fecha).day() === 0 ? 7 : dayjs(b.fecha).day()) : (diasOrden[b.diaSemana] ?? 0);

      if (diaA !== diaB) {
        return diaA - diaB;
      }
      return a.horaInicio.localeCompare(b.horaInicio);
    });
  }, [horarios, visibleRange, currentWeekStart]);

  const selectedTurno = useMemo(() => {
    if (!selectedTurnoId) return null;
    return turnos.find((t) => t.id === selectedTurnoId) || null;
  }, [turnos, selectedTurnoId]);

  // ACCIONES SOBRE TURNOS DESDE EL DRAWER
  const handleSelectTurno = useCallback((turno, duracionMinutos = 30) => {
    setSelectedTurnoId(turno?.id || null);
    setSelectedTurnoDuration(duracionMinutos || 30);
  }, []);

  const handleCloseTurnoDrawer = useCallback(() => {
    setSelectedTurnoId(null);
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

    setUpdatingTurnoId(turnoId);
    try {
      await turnoService.cambiarEstado(turnoId, nuevoEstado);
      mostrarToast(
        nuevoEstado === 'COMPLETADO'
          ? 'Turno marcado como completado.'
          : 'Turno marcado como ausente.',
        'success'
      );
      recargarCalendarioActual();
    } catch (err) {
      const mensajeBackend = err.response?.data?.mensaje || err.response?.data?.message;
      const esErrorRegla = err.response?.status >= 400 && err.response?.status < 500;
      mostrarToast(
        mensajeBackend || 'No se pudo actualizar el estado del turno.',
        esErrorRegla ? 'warning' : 'error'
      );
    } finally {
      setUpdatingTurnoId(null);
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
      recargarCalendarioActual();
    } catch (err) {
      setCancelError(err.response?.data?.mensaje || 'Error al procesar la cancelación.');
    } finally {
      setSubmittingCancel(false);
    }
  };

  // ACCIONES SOBRE SLOTS LIBRES
  const handleSelectSlotLibre = useCallback((slotInfo) => {
    setSlotDisableError('');
    setSlotToDisable(slotInfo);
  }, []);

  const handleConfirmarDeshabilitarSlot = async () => {
    if (!slotToDisable?.id) return;
    setSubmittingSlotDisable(true);
    setSlotDisableError('');
    try {
      await doctorService.eliminarSlot(slotToDisable.id);
      setSlotToDisable(null);
      mostrarToast('Horario libre deshabilitado.', 'success');
      recargarCalendarioActual();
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

  // MÉTODOS DEL WIZARD MANUAL
  const handleOpenManualWizard = () => {
    setActiveStepManual(0);
    setOpenManualWizard(true);
  };

  const handleNextManual = () => {
    if (activeStepManual === 1) {
      if (tipoHorario === 'PUNTUAL' && !fechaPuntual) {
        triggerErrorModal('Por favor selecciona una fecha puntual específica.', 'Campo Requerido');
        return;
      }
    } else if (activeStepManual === 2) {
      if (!horaInicio || !horaFin) {
        triggerErrorModal('Por favor indica la hora de inicio y fin de la franja.', 'Campos Requeridos');
        return;
      }
    }
    setActiveStepManual((prev) => prev + 1);
  };

  const handleBackManual = () => {
    setActiveStepManual((prev) => prev - 1);
  };

  const handleGuardarHorarioWizard = async () => {
    setSaving(true);
    setErrorModal('');
    setSuccess('');

    try {
      const payload = {
        especialidadId: selectedEspecialidadId ? Number(selectedEspecialidadId) : null,
        horaInicio,
        horaFin,
        duracionTurnoMinutos: Number(duracionTurno),
        fechaDesde: fechaDesde || null,
        fechaHasta: fechaHasta || null,
      };

      if (tipoHorario === 'RECURRENTE') {
        payload.diaSemana = diaSemana;
      } else {
        payload.fecha = fechaPuntual;
      }

      await doctorService.agregarHorario(entidadId, payload);
      setSuccess('¡Franja horaria agregada y turnos generados exitosamente!');
      setOpenManualWizard(false);
      setFechaDesde('');
      setFechaHasta('');
      setFechaPuntual('');
      cargarHorarios();
      recargarCalendarioActual();
    } catch (err) {
      const msg = err.response?.data?.mensaje || err.response?.data?.message || 'Error al guardar la franja horaria.';
      triggerErrorModal(msg, 'Conflicto de Horario');
    } finally {
      setSaving(false);
    }
  };

  // MÉTODOS DEL WIZARD PLANTILLA
  const handleOpenTemplateWizard = () => {
    if (plantillas.length > 0 && !selectedPlantillaId) {
      setSelectedPlantillaId(plantillas[0].id);
    }
    setActiveStepTemplate(0);
    setOpenTemplateWizard(true);
  };

  const handleNextTemplate = () => {
    if (activeStepTemplate === 0 && !selectedPlantillaId) {
      triggerErrorModal('Por favor selecciona una plantilla de la lista.', 'Campo Requerido');
      return;
    }
    if (activeStepTemplate === 1) {
      if (tipoAplicacion === 'PUNTUAL' && !fechaAplicar) {
        triggerErrorModal('Por favor indica la fecha específica de aplicación.', 'Campo Requerido');
        return;
      }
    }
    setActiveStepTemplate((prev) => prev + 1);
  };

  const handleBackTemplate = () => {
    setActiveStepTemplate((prev) => prev - 1);
  };

  const handleAplicarPlantillaWizard = async () => {
    if (!selectedPlantillaId) return;
    setApplying(true);
    setErrorModal('');
    setSuccess('');

    try {
      const payload = { plantillaId: Number(selectedPlantillaId) };
      if (tipoAplicacion === 'RECURRENTE') {
        payload.diaSemana = diaAplicar;
        payload.fechaDesde = fechaDesdeAplicar || null;
        payload.fechaHasta = fechaHastaAplicar || null;
      } else {
        payload.fecha = fechaAplicar;
      }

      await doctorService.aplicarPlantilla(entidadId, payload);
      setSuccess('¡Plantilla aplicada correctamente con su período de atención!');
      setOpenTemplateWizard(false);
      setFechaDesdeAplicar('');
      setFechaHastaAplicar('');
      setFechaAplicar('');
      cargarHorarios();
      recargarCalendarioActual();
    } catch (err) {
      const msg = err.response?.data?.mensaje || err.response?.data?.message || 'Error al aplicar la plantilla.';
      triggerErrorModal(msg, 'Aplicar Plantilla');
    } finally {
      setApplying(false);
    }
  };

  // EDICIÓN / ELIMINACIÓN DE FRANJAS
  const handleOpenEditModal = (h) => {
    setEditingHorario(h);
    setEditFormData({
      especialidadId: h.especialidad ? h.especialidad.id : '',
      diaSemana: h.diaSemana || 'LUNES',
      fecha: h.fecha || '',
      fechaDesde: h.fechaDesde || '',
      fechaHasta: h.fechaHasta || '',
      horaInicio: h.horaInicio || '09:00',
      horaFin: h.horaFin || '13:00',
      duracionTurnoMinutos: h.duracionTurnoMinutos || 30,
    });
  };

  const handleSaveEditHorario = async () => {
    if (!editingHorario) return;
    setSaving(true);
    setErrorModal('');
    setSuccess('');

    try {
      const payload = {
        especialidadId: editFormData.especialidadId ? Number(editFormData.especialidadId) : null,
        horaInicio: editFormData.horaInicio,
        horaFin: editFormData.horaFin,
        duracionTurnoMinutos: Number(editFormData.duracionTurnoMinutos),
        fechaDesde: editFormData.fechaDesde || null,
        fechaHasta: editFormData.fechaHasta || null,
      };

      if (editingHorario.fecha) {
        payload.fecha = editFormData.fecha;
      } else {
        payload.diaSemana = editFormData.diaSemana;
      }

      await doctorService.actualizarHorario(editingHorario.id, payload);
      setSuccess('¡Franja horaria actualizada correctamente!');
      setEditingHorario(null);
      cargarHorarios();
      recargarCalendarioActual();
    } catch (err) {
      const msg = err.response?.data?.mensaje || err.response?.data?.message || 'Error al actualizar la franja horaria.';
      triggerErrorModal(msg, 'Conflicto de Horario');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmEliminarHorario = async () => {
    if (!selectedHorarioDelete) return;
    setDeleting(true);
    try {
      await doctorService.eliminarHorario(selectedHorarioDelete.id);
      setSelectedHorarioDelete(null);
      setSuccess('Franja horaria eliminada con éxito y sus turnos asociados fueron removidos.');
      cargarHorarios();
      recargarCalendarioActual();
    } catch (err) {
      triggerErrorModal('No se pudo eliminar la franja horaria.', 'Eliminar Franja');
    } finally {
      setDeleting(false);
    }
  };

  const handleLimpiarSemanaActual = async () => {
    setClearingWeek(true);
    setErrorModal('');
    setSuccess('');
    try {
      const desdeStr = currentWeekStart.format('YYYY-MM-DD');
      const hastaStr = currentWeekStart.add(6, 'day').format('YYYY-MM-DD');

      await doctorService.limpiarHorariosSemana(entidadId, desdeStr, hastaStr);

      setSuccess(
        `¡Se limpiaron todos los turnos para la semana del ${currentWeekStart.format('DD/MM')} al ${currentWeekStart.add(6, 'day').format('DD/MM')}!`
      );
      setShowClearWeekModal(false);
      cargarHorarios();
      recargarCalendarioActual();
    } catch (err) {
      triggerErrorModal('Error al borrar los turnos de la semana visible.', 'Limpiar Semana');
    } finally {
      setClearingWeek(false);
    }
  };

  const especialidadSeleccionadaNombre = useMemo(() => {
    if (!doctorInfo?.especialidades) return 'General';
    const esp = doctorInfo.especialidades.find((e) => Number(e.id) === Number(selectedEspecialidadId));
    return esp ? esp.nombre : 'General';
  }, [doctorInfo, selectedEspecialidadId]);

  const plantillaSeleccionadaNombre = useMemo(() => {
    const p = plantillas.find((item) => Number(item.id) === Number(selectedPlantillaId));
    return p ? p.nombre : '';
  }, [plantillas, selectedPlantillaId]);

  return {
    todayStr,
    doctorInfo,
    horarios,
    plantillas,
    slots,
    turnos,
    loadingHorarios,
    loadingCalendar,
    calendarError,
    saving,
    errorModal,
    setErrorModal,
    errorModalTitle,
    success,
    setSuccess,
    toast,
    setToast,
    visibleRange,
    currentWeekStart,
    handleVisibleRangeChange,
    recargarCalendarioActual,
    horariosVisiblesEnPeriodo,

    // Drawer + Turno actions
    selectedTurno,
    selectedTurnoDuration,
    updatingTurnoId,
    handleSelectTurno,
    handleCloseTurnoDrawer,
    handleCambiarEstado,
    cancelDialogOpen,
    turnoACancelar,
    motivoCancelacion,
    setMotivoCancelacion,
    cancelError,
    submittingCancel,
    handleOpenCancelDialog,
    handleCloseCancelDialog,
    handleConfirmarCancelacionDoctor,

    // Slot disable
    slotToDisable,
    setSlotToDisable,
    slotDisableError,
    submittingSlotDisable,
    handleSelectSlotLibre,
    handleConfirmarDeshabilitarSlot,

    // Wizards & Franja management
    openManualWizard,
    setOpenManualWizard,
    activeStepManual,
    selectedEspecialidadId,
    setSelectedEspecialidadId,
    tipoHorario,
    setTipoHorario,
    diaSemana,
    setDiaSemana,
    fechaPuntual,
    setFechaPuntual,
    fechaDesde,
    setFechaDesde,
    fechaHasta,
    setFechaHasta,
    horaInicio,
    setHoraInicio,
    horaFin,
    setHoraFin,
    duracionTurno,
    setDuracionTurno,
    openTemplateWizard,
    setOpenTemplateWizard,
    activeStepTemplate,
    selectedPlantillaId,
    setSelectedPlantillaId,
    tipoAplicacion,
    setTipoAplicacion,
    diaAplicar,
    setDiaAplicar,
    fechaAplicar,
    setFechaAplicar,
    fechaDesdeAplicar,
    setFechaDesdeAplicar,
    fechaHastaAplicar,
    setFechaHastaAplicar,
    applying,
    editingHorario,
    setEditingHorario,
    editFormData,
    setEditFormData,
    showClearWeekModal,
    setShowClearWeekModal,
    clearingWeek,
    selectedHorarioDelete,
    setSelectedHorarioDelete,
    deleting,
    especialidadSeleccionadaNombre,
    plantillaSeleccionadaNombre,
    handleOpenManualWizard,
    handleNextManual,
    handleBackManual,
    handleGuardarHorarioWizard,
    handleOpenTemplateWizard,
    handleNextTemplate,
    handleBackTemplate,
    handleAplicarPlantillaWizard,
    handleOpenEditModal,
    handleSaveEditHorario,
    handleConfirmEliminarHorario,
    handleLimpiarSemanaActual,
  };
};
