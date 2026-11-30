import React from 'react';
import { Alert, Box, Snackbar } from '@mui/material';
import { useDoctorHorarios } from './horarios/hooks/useDoctorHorarios';
import HorariosHeaderToolbar from './horarios/components/HorariosHeaderToolbar';
import HorariosCalendarGrid from './horarios/components/HorariosCalendarGrid';
import ModalFranjaManual from './horarios/components/ModalFranjaManual';
import ModalAplicarPlantilla from './horarios/components/ModalAplicarPlantilla';
import ModalEditarHorario from './horarios/components/ModalEditarHorario';
import {
  ModalError,
  ModalLimpiarSemana,
  ModalEliminarFranja,
} from './horarios/components/ModalConfirmacionAccion';
import TurnoDetailDrawer from './agenda/TurnoDetailDrawer';
import CancelarTurnoDialog from './agenda/CancelarTurnoDialog';
import SlotConfirmDialog from './agenda/SlotConfirmDialog';

const DoctorHorarios = () => {
  const h = useDoctorHorarios();

  return (
    <Box>
      {/* CABECERA PRINCIPAL Y ACCIONES RÁPIDAS */}
      <HorariosHeaderToolbar
        success={h.success}
        onClearSuccess={() => h.setSuccess('')}
        onOpenManualWizard={h.handleOpenManualWizard}
        onOpenTemplateWizard={h.handleOpenTemplateWizard}
        hasPlantillas={h.plantillas.length > 0}
      />

      {/* CALENDARIO UNIFICADO FULLCALENDAR V6 Y LISTADO DE FRANJAS */}
      <HorariosCalendarGrid
        turnos={h.turnos}
        slots={h.slots}
        loadingCalendar={h.loadingCalendar}
        calendarError={h.calendarError}
        onVisibleRangeChange={h.handleVisibleRangeChange}
        onRefreshCalendar={h.recargarCalendarioActual}
        onSelectTurno={h.handleSelectTurno}
        onSelectSlotLibre={h.handleSelectSlotLibre}
        currentWeekStart={h.currentWeekStart}
        setShowClearWeekModal={h.setShowClearWeekModal}
        handleOpenManualWizard={h.handleOpenManualWizard}
        plantillas={h.plantillas}
        handleOpenTemplateWizard={h.handleOpenTemplateWizard}
        horariosVisiblesEnPeriodo={h.horariosVisiblesEnPeriodo}
        loadingHorarios={h.loadingHorarios}
        handleOpenEditModal={h.handleOpenEditModal}
        setSelectedHorarioDelete={h.setSelectedHorarioDelete}
      />

      {/* DRAWER LATERAL CONTEXTUAL PARA TURNOS RESERVADOS */}
      <TurnoDetailDrawer
        open={Boolean(h.selectedTurno)}
        turno={h.selectedTurno}
        duracionMinutos={h.selectedTurnoDuration}
        updatingId={h.updatingTurnoId}
        onClose={h.handleCloseTurnoDrawer}
        onCambiarEstado={h.handleCambiarEstado}
        onSolicitarCancelacion={h.handleOpenCancelDialog}
      />

      {/* MODAL CANCELACIÓN DE TURNO CON JUSTIFICACIÓN OBLIGATORIA */}
      <CancelarTurnoDialog
        open={h.cancelDialogOpen}
        turno={h.turnoACancelar}
        motivo={h.motivoCancelacion}
        error={h.cancelError}
        submitting={h.submittingCancel}
        onChangeMotivo={h.setMotivoCancelacion}
        onClose={h.handleCloseCancelDialog}
        onConfirm={h.handleConfirmarCancelacionDoctor}
      />

      {/* MODAL CONFIRMACIÓN PARA DESHABILITAR HORARIO LIBRE */}
      <SlotConfirmDialog
        open={Boolean(h.slotToDisable)}
        slotInfo={h.slotToDisable}
        submitting={h.submittingSlotDisable}
        error={h.slotDisableError}
        onClose={() => h.setSlotToDisable(null)}
        onConfirm={h.handleConfirmarDeshabilitarSlot}
      />

      {/* WIZARD MODAL: AGREGAR FRANJA HORARIA MANUAL */}
      <ModalFranjaManual
        open={h.openManualWizard}
        onClose={() => h.setOpenManualWizard(false)}
        activeStep={h.activeStepManual}
        doctorInfo={h.doctorInfo}
        selectedEspecialidadId={h.selectedEspecialidadId}
        setSelectedEspecialidadId={h.setSelectedEspecialidadId}
        tipoHorario={h.tipoHorario}
        setTipoHorario={h.setTipoHorario}
        diaSemana={h.diaSemana}
        setDiaSemana={h.setDiaSemana}
        todayStr={h.todayStr}
        fechaDesde={h.fechaDesde}
        setFechaDesde={h.setFechaDesde}
        fechaHasta={h.fechaHasta}
        setFechaHasta={h.setFechaHasta}
        fechaPuntual={h.fechaPuntual}
        setFechaPuntual={h.setFechaPuntual}
        horaInicio={h.horaInicio}
        setHoraInicio={h.setHoraInicio}
        horaFin={h.horaFin}
        setHoraFin={h.setHoraFin}
        duracionTurno={h.duracionTurno}
        setDuracionTurno={h.setDuracionTurno}
        especialidadSeleccionadaNombre={h.especialidadSeleccionadaNombre}
        saving={h.saving}
        handleBack={h.handleBackManual}
        handleNext={h.handleNextManual}
        handleGuardar={h.handleGuardarHorarioWizard}
      />

      {/* WIZARD MODAL: APLICAR PLANTILLA */}
      <ModalAplicarPlantilla
        open={h.openTemplateWizard}
        onClose={() => h.setOpenTemplateWizard(false)}
        activeStep={h.activeStepTemplate}
        plantillas={h.plantillas}
        selectedPlantillaId={h.selectedPlantillaId}
        setSelectedPlantillaId={h.setSelectedPlantillaId}
        tipoAplicacion={h.tipoAplicacion}
        setTipoAplicacion={h.setTipoAplicacion}
        diaAplicar={h.diaAplicar}
        setDiaAplicar={h.setDiaAplicar}
        todayStr={h.todayStr}
        fechaDesdeAplicar={h.fechaDesdeAplicar}
        setFechaDesdeAplicar={h.setFechaDesdeAplicar}
        fechaHastaAplicar={h.fechaHastaAplicar}
        setFechaHastaAplicar={h.setFechaHastaAplicar}
        fechaAplicar={h.fechaAplicar}
        setFechaAplicar={h.setFechaAplicar}
        plantillaSeleccionadaNombre={h.plantillaSeleccionadaNombre}
        applying={h.applying}
        handleBack={h.handleBackTemplate}
        handleNext={h.handleNextTemplate}
        handleAplicar={h.handleAplicarPlantillaWizard}
      />

      {/* MODAL CONFIGURAR / EDITAR FRANJA HORARIA */}
      <ModalEditarHorario
        editingHorario={h.editingHorario}
        onClose={() => h.setEditingHorario(null)}
        doctorInfo={h.doctorInfo}
        editFormData={h.editFormData}
        setEditFormData={h.setEditFormData}
        todayStr={h.todayStr}
        saving={h.saving}
        handleSaveEditHorario={h.handleSaveEditHorario}
      />

      {/* MODALES DE CONFIRMACIÓN Y ALERTA */}
      <ModalError
        errorModal={h.errorModal}
        errorModalTitle={h.errorModalTitle}
        onClose={() => h.setErrorModal('')}
      />

      <ModalLimpiarSemana
        open={h.showClearWeekModal}
        onClose={() => h.setShowClearWeekModal(false)}
        currentWeekStart={h.currentWeekStart}
        clearingWeek={h.clearingWeek}
        handleLimpiarSemanaActual={h.handleLimpiarSemanaActual}
      />

      <ModalEliminarFranja
        selectedHorarioDelete={h.selectedHorarioDelete}
        onClose={() => h.setSelectedHorarioDelete(null)}
        deleting={h.deleting}
        handleConfirmEliminarHorario={h.handleConfirmEliminarHorario}
      />

      {/* TOAST DE FEEDBACK */}
      <Snackbar
        key={h.toast.key}
        open={h.toast.open}
        autoHideDuration={2500}
        onClose={(_, reason) => {
          if (reason === 'clickaway') return;
          h.setToast((prev) => ({ ...prev, open: false }));
        }}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          onClose={() => h.setToast((prev) => ({ ...prev, open: false }))}
          severity={h.toast.severity}
          variant="filled"
          elevation={6}
          sx={{ width: '100%' }}
        >
          {h.toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default DoctorHorarios;
