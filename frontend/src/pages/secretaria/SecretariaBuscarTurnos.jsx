import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  TablePagination,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import {
  CalendarMonth as CalendarIcon,
  Clear as ClearIcon,
  FilterList as FilterListIcon,
  Person as PersonIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { isCancel } from '../../api/axiosClient';
import { turnoService } from '../../api/turnoService';
import { pacienteService } from '../../api/pacienteService';
import { useDebounce } from '../../hooks/useDebounce';
import TurnoBusquedaCard from '../../components/secretaria/TurnoBusquedaCard';
import ModalCancelarTurnoSecretaria from '../../components/secretaria/ModalCancelarTurnoSecretaria';

const MIN_QUERY_LENGTH = 2;

const ESTADOS_OPCIONES = [
  { value: '', label: 'Todos los estados' },
  { value: 'CONFIRMADO', label: 'Confirmado' },
  { value: 'PENDIENTE', label: 'Pendiente' },
  { value: 'CANCELADO', label: 'Cancelado' },
  { value: 'COMPLETADO', label: 'Completado' },
  { value: 'AUSENTE', label: 'Ausente' },
];

const SecretariaBuscarTurnos = () => {
  const navigate = useNavigate();

  const [queryInput, setQueryInput] = useState('');
  const [debouncedQuery, setDebouncedQueryImmediately] = useDebounce(queryInput, 350);
  const [alcance, setAlcance] = useState('PROXIMOS');
  const [estado, setEstado] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [mostrarFiltrosAvanzados, setMostrarFiltrosAvanzados] = useState(false);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [refreshTick, setRefreshTick] = useState(0);

  const [turnos, setTurnos] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [validationError, setValidationError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  // Cancel dialog state
  const [turnoACancelar, setTurnoACancelar] = useState(null);
  const [submittingCancel, setSubmittingCancel] = useState(false);
  const [cancelError, setCancelError] = useState('');

  // Patient stats modal state
  const [pacienteModalOpen, setPacienteModalOpen] = useState(false);
  const [pacienteStats, setPacienteStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState('');
  const pacienteStatsRequestIdRef = useRef(0);

  // Toast feedback
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });

  const queryNormalizada = debouncedQuery.trim();
  const rangoFechasInvalido = Boolean(fechaDesde && fechaHasta && fechaDesde > fechaHasta);

  const ejecutarBusqueda = useCallback(
    async (qActual, signal) => {
      if (qActual.length < MIN_QUERY_LENGTH) {
        setTurnos([]);
        setTotalElements(0);
        setError('');
        setHasSearched(false);
        setLoading(false);
        return;
      }

      if (rangoFechasInvalido) {
        setError('La fecha desde no puede ser posterior a la fecha hasta.');
        setTurnos([]);
        setTotalElements(0);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');
      try {
        const data = await turnoService.buscarSecretaria(
          {
            q: qActual,
            alcance,
            estado,
            fechaDesde,
            fechaHasta,
            page,
            size: rowsPerPage,
          },
          { signal }
        );
        const content = data?.content || [];
        const total = data?.totalElements || 0;
        if (content.length === 0 && total > 0 && page > 0) {
          setPage(Math.max(0, (data?.totalPages || 1) - 1));
          return;
        }
        setTurnos(content);
        setTotalElements(total);
        setHasSearched(true);
      } catch (err) {
        if (isCancel(err)) {
          return;
        }
        const mensaje =
          err.response?.data?.mensaje ||
          err.response?.data?.message ||
          'No se pudieron buscar los turnos. Intentá nuevamente.';
        setError(mensaje);
        setTurnos([]);
        setTotalElements(0);
        setHasSearched(true);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [alcance, estado, fechaDesde, fechaHasta, page, rangoFechasInvalido, rowsPerPage]
  );

  useEffect(() => {
    const controller = new AbortController();
    ejecutarBusqueda(queryNormalizada, controller.signal);
    return () => controller.abort();
  }, [ejecutarBusqueda, queryNormalizada, refreshTick]);

  const handleQueryChange = (e) => {
    setQueryInput(e.target.value);
    setValidationError('');
    setPage(0);
  };

  const handleClearQuery = () => {
    setQueryInput('');
    setDebouncedQueryImmediately('');
    setPage(0);
    setError('');
    setValidationError('');
    setHasSearched(false);
    setTurnos([]);
    setTotalElements(0);
  };

  const handleSubmitForm = (e) => {
    e.preventDefault();
    const qDirecta = queryInput.trim();
    if (qDirecta.length < MIN_QUERY_LENGTH) {
      setDebouncedQueryImmediately('');
      setValidationError('Ingresá al menos 2 caracteres del nombre, apellido o DNI del paciente.');
      return;
    }
    setValidationError('');
    setPage(0);
    setDebouncedQueryImmediately(queryInput);
    if (qDirecta === queryNormalizada) {
      setRefreshTick((prev) => prev + 1);
    }
  };

  const handleAlcanceChange = (_, nuevoAlcance) => {
    if (!nuevoAlcance) return;
    setAlcance(nuevoAlcance);
    setPage(0);
  };

  const handleLimpiarFiltros = () => {
    setAlcance('PROXIMOS');
    setEstado('');
    setFechaDesde('');
    setFechaHasta('');
    setPage(0);
  };

  const handleOpenCancelar = (turno) => {
    setTurnoACancelar(turno);
    setCancelError('');
  };

  const handleCloseCancelar = () => {
    if (submittingCancel) return;
    setTurnoACancelar(null);
    setCancelError('');
  };

  const handleConfirmarCancelacion = async (motivo) => {
    if (!turnoACancelar) return;
    setSubmittingCancel(true);
    setCancelError('');
    try {
      await turnoService.cancelarPorDoctor(turnoACancelar.id, motivo);
      setTurnoACancelar(null);
      setToast({
        open: true,
        message: 'Turno cancelado correctamente.',
        severity: 'success',
      });
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      const mensaje =
        err.response?.data?.mensaje ||
        err.response?.data?.message ||
        'No se pudo cancelar el turno.';
      setCancelError(mensaje);
    } finally {
      setSubmittingCancel(false);
    }
  };

  const handleVerPaciente = async (pacienteId) => {
    if (!pacienteId) return;
    const requestId = ++pacienteStatsRequestIdRef.current;
    setPacienteModalOpen(true);
    setPacienteStats(null);
    setStatsError('');
    setLoadingStats(true);
    try {
      const data = await pacienteService.obtenerEstadisticas(pacienteId);
      if (requestId !== pacienteStatsRequestIdRef.current) return;
      setPacienteStats(data);
    } catch (err) {
      if (requestId !== pacienteStatsRequestIdRef.current) return;
      const mensaje =
        err.response?.data?.mensaje ||
        err.response?.data?.message ||
        'No se pudo cargar la ficha del paciente.';
      setStatsError(mensaje);
    } finally {
      if (requestId === pacienteStatsRequestIdRef.current) {
        setLoadingStats(false);
      }
    }
  };

  const handleClosePacienteModal = () => {
    pacienteStatsRequestIdRef.current += 1;
    setPacienteModalOpen(false);
  };

  const handleVerEnAgenda = (turno) => {
    const fechaTurno = dayjs(turno.fechaHora).isValid()
      ? dayjs(turno.fechaHora).format('YYYY-MM-DD')
      : dayjs().format('YYYY-MM-DD');
    navigate('/secretaria/agenda', {
      state: {
        doctorId: turno.doctorId,
        fecha: fechaTurno,
      },
    });
  };

  const filtrosActivos = Boolean(estado || fechaDesde || fechaHasta);

  return (
    <Box maxWidth="1100px" mx="auto" py={2}>
      <Box mb={3}>
        <Typography variant="h4" fontWeight={700} color="primary" gutterBottom>
          Buscar Turnos por Paciente
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Consultá rápidamente turnos próximos o históricos buscando por nombre, apellido o DNI.
        </Typography>
      </Box>

      <Paper
        component="form"
        onSubmit={handleSubmitForm}
        elevation={2}
        sx={{ p: { xs: 2, sm: 3 }, mb: 3, borderRadius: 3 }}
      >
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <TextField
              fullWidth
              autoFocus
              value={queryInput}
              onChange={handleQueryChange}
              label="Nombre, apellido o DNI del paciente"
              placeholder="Ej. Pérez, María López o 35123456"
              inputProps={{ maxLength: 100 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="primary" />
                  </InputAdornment>
                ),
                endAdornment: queryInput ? (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="Limpiar búsqueda"
                      onClick={handleClearQuery}
                      edge="end"
                      size="small"
                    >
                      <ClearIcon />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              }}
            />
            <Button
              type="submit"
              variant="contained"
              size="large"
              startIcon={<SearchIcon />}
              sx={{ minWidth: { xs: '100%', sm: 140 }, fontWeight: 700 }}
            >
              Buscar
            </Button>
          </Stack>

          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2}
            alignItems={{ xs: 'stretch', md: 'center' }}
            justifyContent="space-between"
          >
            <ToggleButtonGroup
              value={alcance}
              exclusive
              onChange={handleAlcanceChange}
              size="small"
              color="primary"
              aria-label="Alcance temporal de turnos"
            >
              <ToggleButton value="PROXIMOS">Próximos</ToggleButton>
              <ToggleButton value="TODOS">Todos</ToggleButton>
              <ToggleButton value="PASADOS">Pasados</ToggleButton>
            </ToggleButtonGroup>

            <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
              <FormControl size="small" sx={{ minWidth: 190 }}>
                <InputLabel id="filtro-estado-label">Estado</InputLabel>
                <Select
                  labelId="filtro-estado-label"
                  value={estado}
                  label="Estado"
                  onChange={(e) => {
                    setEstado(e.target.value);
                    setPage(0);
                  }}
                >
                  {ESTADOS_OPCIONES.map((opt) => (
                    <MenuItem key={opt.value || 'ALL'} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Button
                variant={mostrarFiltrosAvanzados || fechaDesde || fechaHasta ? 'contained' : 'outlined'}
                size="small"
                color="inherit"
                startIcon={<FilterListIcon />}
                onClick={() => setMostrarFiltrosAvanzados((prev) => !prev)}
              >
                Fechas
              </Button>

              {filtrosActivos && (
                <Button size="small" color="secondary" onClick={handleLimpiarFiltros}>
                  Limpiar filtros
                </Button>
              )}
            </Stack>
          </Stack>

          <Collapse in={mostrarFiltrosAvanzados}>
            <Grid container spacing={2} pt={1}>
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="Fecha desde"
                  value={fechaDesde}
                  onChange={(e) => {
                    setFechaDesde(e.target.value);
                    setPage(0);
                  }}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="Fecha hasta"
                  value={fechaHasta}
                  onChange={(e) => {
                    setFechaHasta(e.target.value);
                    setPage(0);
                  }}
                  InputLabelProps={{ shrink: true }}
                  error={rangoFechasInvalido}
                  helperText={
                    rangoFechasInvalido
                      ? 'Debe ser igual o posterior a la fecha desde.'
                      : ''
                  }
                />
              </Grid>
            </Grid>
          </Collapse>
        </Stack>
      </Paper>

      {loading && <LinearProgress sx={{ mb: 2, borderRadius: 1 }} />}

      {(validationError || error) && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {validationError || error}
        </Alert>
      )}

      {!hasSearched && !loading && !error && !validationError && (
        <Paper
          variant="outlined"
          sx={{ p: 5, textAlign: 'center', borderRadius: 3, bgcolor: 'background.paper' }}
        >
          <SearchIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
          <Typography variant="h6" color="text.primary" gutterBottom>
            Ingresá al menos dos caracteres para buscar
          </Typography>
        </Paper>
      )}

      {hasSearched && !loading && !error && turnos.length === 0 && (
        <Paper
          variant="outlined"
          sx={{ p: 5, textAlign: 'center', borderRadius: 3, bgcolor: 'background.paper' }}
        >
          <Typography variant="h6" gutterBottom>
            No se encontraron turnos para &ldquo;{queryNormalizada}&rdquo;
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2.5}>
            {alcance === 'PROXIMOS'
              ? 'No hay turnos próximos con esos criterios. Podés revisar el historial completo o agendar uno nuevo.'
              : 'Verificá la ortografía o probá limpiar los filtros activos.'}
          </Typography>
          <Stack direction="row" spacing={1.5} justifyContent="center" flexWrap="wrap" useFlexGap>
            {alcance !== 'TODOS' && (
              <Button
                variant="outlined"
                onClick={() => {
                  setAlcance('TODOS');
                  setPage(0);
                }}
              >
                Buscar en todos los turnos
              </Button>
            )}
            <Button
              variant="contained"
              startIcon={<CalendarIcon />}
              onClick={() => navigate('/secretaria/agenda')}
            >
              Ir a Agenda Médica
            </Button>
          </Stack>
        </Paper>
      )}

      {turnos.length > 0 && (
        <Box>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            mb={1.5}
          >
            <Typography variant="subtitle1" fontWeight={700} color="text.secondary">
              {totalElements === 1
                ? '1 turno encontrado'
                : `${totalElements} turnos encontrados`}
            </Typography>
          </Stack>

          <Stack spacing={2}>
            {turnos.map((turno) => (
              <TurnoBusquedaCard
                key={turno.id}
                turno={turno}
                onCancelar={handleOpenCancelar}
                onVerPaciente={handleVerPaciente}
                onVerEnAgenda={handleVerEnAgenda}
              />
            ))}
          </Stack>

          <Paper variant="outlined" sx={{ mt: 2, borderRadius: 2 }}>
            <TablePagination
              component="div"
              count={totalElements}
              page={page}
              onPageChange={(_, newPage) => setPage(newPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[10, 20, 50]}
              labelRowsPerPage="Turnos por página:"
              labelDisplayedRows={({ from, to, count }) =>
                `${from}-${to} de ${count !== -1 ? count : `más de ${to}`}`
              }
            />
          </Paper>
        </Box>
      )}

      <ModalCancelarTurnoSecretaria
        open={Boolean(turnoACancelar)}
        turno={turnoACancelar}
        submitting={submittingCancel}
        error={cancelError}
        onClose={handleCloseCancelar}
        onConfirm={handleConfirmarCancelacion}
      />

      <Dialog
        open={pacienteModalOpen}
        onClose={handleClosePacienteModal}
        maxWidth="sm"
        fullWidth
        aria-labelledby="secretaria-paciente-stats-title"
      >
        <DialogTitle
          id="secretaria-paciente-stats-title"
          sx={{ fontWeight: 700, pb: 1, display: 'flex', alignItems: 'center', gap: 1 }}
        >
          <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
            <PersonIcon fontSize="small" />
          </Avatar>
          Ficha e Historial del Paciente
        </DialogTitle>
        <DialogContent dividers>
          {loadingStats ? (
            <Box display="flex" justifyContent="center" py={4}>
              <CircularProgress />
            </Box>
          ) : statsError ? (
            <Alert severity="error">{statsError}</Alert>
          ) : pacienteStats ? (
            <Box display="flex" flexDirection="column" gap={2}>
              <Box
                p={2}
                bgcolor="action.hover"
                borderRadius={2}
                border="1px solid"
                borderColor="divider"
              >
                <Typography variant="h6" fontWeight={700} color="primary">
                  {pacienteStats.nombre} {pacienteStats.apellido}
                </Typography>
                <Typography variant="body2" color="text.secondary" mt={0.5}>
                  <strong>DNI:</strong>{' '}
                  {pacienteStats.dni && pacienteStats.dni !== 'null'
                    ? pacienteStats.dni
                    : 'Sin especificar'}{' '}
                  | <strong>Teléfono:</strong> {pacienteStats.telefono || 'Sin registrar'}
                </Typography>
                <Typography variant="body2" color="text.secondary" mt={0.5}>
                  <strong>Email:</strong> {pacienteStats.email || 'Sin cuenta web'}
                </Typography>
                {pacienteStats.fechaNacimiento && (
                  <Typography variant="body2" color="text.secondary" mt={0.5}>
                    <strong>Nacimiento:</strong>{' '}
                    {dayjs(pacienteStats.fechaNacimiento).format('DD/MM/YYYY')}
                    {pacienteStats.edad ? ` (${pacienteStats.edad} años)` : ''}
                  </Typography>
                )}
              </Box>

              <Typography variant="subtitle2" fontWeight={700}>
                Distribución de asistencia ({pacienteStats.totalTurnos || 0} turnos totales):
              </Typography>

              <Grid container spacing={1.5}>
                <Grid item xs={6} sm={3}>
                  <Typography variant="body2" fontWeight={700} color="success.main">
                    {pacienteStats.porcentajeCompletados || 0}%
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Completados ({pacienteStats.totalCompletados || 0})
                  </Typography>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="body2" fontWeight={700} color="warning.main">
                    {pacienteStats.porcentajeAusentes || 0}%
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Ausentes ({pacienteStats.totalAusentes || 0})
                  </Typography>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="body2" fontWeight={700} color="error.main">
                    {pacienteStats.porcentajeCancelados || 0}%
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Cancelados ({pacienteStats.totalCancelados || 0})
                  </Typography>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="body2" fontWeight={700} color="primary.main">
                    {pacienteStats.porcentajePendientes || 0}%
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Pendientes ({pacienteStats.totalPendientes || 0})
                  </Typography>
                </Grid>
              </Grid>
            </Box>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClosePacienteModal} variant="contained">
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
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

export default SecretariaBuscarTurnos;
