import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  IconButton,
  Paper,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Delete as DeleteIcon,
  DeleteSweep as DeleteSweepIcon,
  MedicalServices as MedicalIcon,
  Settings as SettingsIcon,
} from '@mui/icons-material';
import DoctorAgendaCalendar from '../../../../components/agenda/DoctorAgendaCalendar';
import {
  calcularFechaInicioVigencia,
  calcularFechaHastaVigencia,
} from '../utils/horariosFormatters';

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
  horariosVisiblesEnPeriodo,
  loadingHorarios,
  handleOpenEditModal,
  setSelectedHorarioDelete,
}) => {
  const [calendarTitle, setCalendarTitle] = useState('');

  const clearWeekAction = (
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
  );

  return (
    <>
      <DoctorAgendaCalendar
        turnos={turnos}
        slots={slots}
        loadingCalendar={loadingCalendar}
        calendarError={calendarError}
        onVisibleRangeChange={onVisibleRangeChange}
        onRefreshCalendar={onRefreshCalendar}
        onSelectTurno={onSelectTurno}
        onSelectSlotLibre={onSelectSlotLibre}
        onTitleChange={setCalendarTitle}
        toolbarActions={clearWeekAction}
      />

      {/* PARTE INFERIOR: FRANJAS VIGENTES */}
      <Paper elevation={0} sx={{ p: 3, borderRadius: 3 }}>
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
            No tenés franjas horarias configuradas para este período. Usá <strong>&quot;Agregar Franja&quot;</strong> o <strong>&quot;Aplicar Plantilla&quot;</strong> arriba para habilitar tus horarios.
          </Alert>
        ) : (
          <Grid container spacing={2}>
            {horariosVisiblesEnPeriodo.map((h) => (
              <Grid item xs={12} md={6} key={h.id}>
                <Card
                  variant="outlined"
                  sx={{
                    borderRadius: 2.5,
                    height: '100%',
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
    </>
  );
};

export default HorariosCalendarGrid;
