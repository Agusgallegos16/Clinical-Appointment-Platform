import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  Stack,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  TextField,
} from '@mui/material';
import {
  CalendarMonth as CalendarIcon,
  Search as SearchIcon,
  Schedule as ScheduleIcon,
  FolderCopy as TemplateIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
  Edit as EditIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { doctorService } from '../../api/doctorService';
import { isCancel } from '../../api/axiosClient';
import DashboardShell from '../../components/common/DashboardShell';
import DashboardHighlightCard from '../../components/common/DashboardHighlightCard';
import DashboardActionButton from '../../components/common/DashboardActionButton';
import DashboardToggleCard from '../../components/common/DashboardToggleCard';
import dayjs from 'dayjs';

const DoctorDashboard = () => {
  const { user, entidadId } = useAuth();
  const [doctorInfo, setDoctorInfo] = useState(null);
  const [turnosHoy, setTurnosHoy] = useState([]);

  // Visibilidad General
  const [disponibleParaTurnos, setDisponibleParaTurnos] = useState(true);

  // Advertencia 1: Bloqueante (Impide Reserva Web)
  const [tieneBloqueante, setTieneBloqueante] = useState(false);
  const [mensajeBloqueante, setMensajeBloqueante] = useState('');

  // Advertencia 2: Informativa (Permite Continuar Reserva Web)
  const [tieneInformativa, setTieneInformativa] = useState(false);
  const [mensajeInformativo, setMensajeInformativo] = useState('');

  // Estados de Carga
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [savingBloqueante, setSavingBloqueante] = useState(false);
  const [savingInformativa, setSavingInformativa] = useState(false);

  // Estados de Modal de Edición de Mensajes
  const [openModalType, setOpenModalType] = useState(null); // 'BLOQUEANTE' | 'INFORMATIVA' | null
  const [tempMensaje, setTempMensaje] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!entidadId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    cargarDatos(controller.signal);
    return () => controller.abort();
  }, [entidadId]);

  const cargarDatos = async (signal) => {
    setLoading(true);
    try {
      const hoyStr = dayjs().format('YYYY-MM-DD');
      const [docData, turnosData] = await Promise.all([
        doctorService.obtenerPorId(entidadId, { signal }),
        doctorService.obtenerAgenda(entidadId, hoyStr, { signal }),
      ]);
      if (docData) {
        setDoctorInfo(docData);
        setDisponibleParaTurnos(docData.disponibleParaTurnos !== false);
        setTieneBloqueante(docData.tieneAdvertenciaBloqueante === true);
        setMensajeBloqueante(docData.mensajeAdvertenciaBloqueante || '');
        setTieneInformativa(docData.tieneAdvertenciaInformativa === true);
        setMensajeInformativo(docData.mensajeAdvertenciaInformativa || '');
      }
      if (turnosData) setTurnosHoy(turnosData);
    } catch (err) {
      if (isCancel(err)) return;
      console.error('Error al cargar datos del dashboard de doctor:', err);
      setError('No se pudo cargar la información y agenda del día.');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  };

  const handleToggleDisponibilidad = async (e) => {
    const nuevoEstado = e.target.checked;
    setToggling(true);
    setError('');
    setSuccess('');
    try {
      const docActualizado = await doctorService.cambiarDisponibilidadTurnos(entidadId, nuevoEstado);
      setDisponibleParaTurnos(docActualizado.disponibleParaTurnos !== false);
      setSuccess(
        nuevoEstado
          ? '¡Tu perfil ahora está VISIBLE públicamente para la reserva de pacientes!'
          : '¡Perfil OCULTO! Ningún paciente podrá ver tu perfil ni reservar turnos.'
      );
    } catch (err) {
      setError('No se pudo cambiar la visibilidad de turnos.');
    } finally {
      setToggling(false);
    }
  };

  // HANDLERS ADVERTENCIA 1: BLOQUEANTE
  const handleToggleBloqueante = async (e) => {
    const nuevoEstado = e.target.checked;
    if (nuevoEstado && !mensajeBloqueante.trim()) {
      setTempMensaje(mensajeBloqueante || '');
      setOpenModalType('BLOQUEANTE');
      return;
    }

    setSavingBloqueante(true);
    setError('');
    setSuccess('');
    try {
      const doc = await doctorService.configurarAdvertenciaBloqueante(entidadId, nuevoEstado, mensajeBloqueante);
      setTieneBloqueante(doc.tieneAdvertenciaBloqueante === true);
      setSuccess(
        nuevoEstado
          ? '¡Advertencia Bloqueante ACTIVADA! Se impedirá la reserva web desplegando tu mensaje.'
          : '¡Advertencia Bloqueante DESACTIVADA!'
      );
    } catch (err) {
      setError('Error al cambiar advertencia bloqueante.');
    } finally {
      setSavingBloqueante(false);
    }
  };

  // HANDLERS ADVERTENCIA 2: INFORMATIVA
  const handleToggleInformativa = async (e) => {
    const nuevoEstado = e.target.checked;
    if (nuevoEstado && !mensajeInformativo.trim()) {
      setTempMensaje(mensajeInformativo || '');
      setOpenModalType('INFORMATIVA');
      return;
    }

    setSavingInformativa(true);
    setError('');
    setSuccess('');
    try {
      const doc = await doctorService.configurarAdvertenciaInformativa(entidadId, nuevoEstado, mensajeInformativo);
      setTieneInformativa(doc.tieneAdvertenciaInformativa === true);
      setSuccess(
        nuevoEstado
          ? '¡Advertencia Informativa ACTIVADA! Se desplegará el mensaje informativo antes de avanzar.'
          : '¡Advertencia Informativa DESACTIVADA!'
      );
    } catch (err) {
      setError('Error al cambiar advertencia informativa.');
    } finally {
      setSavingInformativa(false);
    }
  };

  const handleOpenEditModal = (type) => {
    setOpenModalType(type);
    setTempMensaje(type === 'BLOQUEANTE' ? mensajeBloqueante : mensajeInformativo);
  };

  const handleGuardarMensajeModal = async () => {
    if (!tempMensaje.trim()) {
      setError('Por favor redactá el mensaje antes de guardar.');
      return;
    }

    setError('');
    setSuccess('');

    if (openModalType === 'BLOQUEANTE') {
      setSavingBloqueante(true);
      try {
        const doc = await doctorService.configurarAdvertenciaBloqueante(entidadId, true, tempMensaje.trim());
        setTieneBloqueante(true);
        setMensajeBloqueante(doc.mensajeAdvertenciaBloqueante || tempMensaje.trim());
        setOpenModalType(null);
        setSuccess('¡Advertencia Bloqueante guardada y ACTIVADA exitosamente!');
      } catch (err) {
        setError('Error al guardar mensaje bloqueante.');
      } finally {
        setSavingBloqueante(false);
      }
    } else if (openModalType === 'INFORMATIVA') {
      setSavingInformativa(true);
      try {
        const doc = await doctorService.configurarAdvertenciaInformativa(entidadId, true, tempMensaje.trim());
        setTieneInformativa(true);
        setMensajeInformativo(doc.mensajeAdvertenciaInformativa || tempMensaje.trim());
        setOpenModalType(null);
        setSuccess('¡Advertencia Informativa guardada y ACTIVADA exitosamente!');
      } catch (err) {
        setError('Error al guardar mensaje informativo.');
      } finally {
        setSavingInformativa(false);
      }
    }
  };

  const nombreDoctor = doctorInfo
    ? `${doctorInfo.nombre} ${doctorInfo.apellido}`
    : user?.email?.split('@')[0] || '';

  return (
    <>
      <DashboardShell title={`¡Hola, Dr/a. ${nombreDoctor}!`}>
        {error && (
          <Alert
            severity="error"
            sx={{ mb: 3 }}
            action={
              <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={() => cargarDatos()}>
                Reintentar
              </Button>
            }
          >
            {error}
          </Alert>
        )}
        {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}

        {/* Resumen Diario */}
        <DashboardHighlightCard
          eyebrow={`📊 FECHA: ${dayjs().format('DD/MM/YYYY')}`}
          title={loading ? <CircularProgress size={20} /> : `${turnosHoy.length} Pacientes Agendados para Hoy`}
          contentSx={{ py: 2 }}
        />

        {/* 1. Botones Principales de Navegación */}
        <Stack spacing={1.5}>
          <DashboardActionButton
            icon={<CalendarIcon />}
            title="Ver y Gestionar Mi Agenda del Día"
            subtitle="Revisá los pacientes agendados y asistencias de la jornada"
            onClick={() => navigate('/doctor/agenda')}
          />

          <DashboardActionButton
            icon={<SearchIcon />}
            title="Buscar Turnos por Paciente"
            subtitle="Consultá tus turnos próximos o históricos por nombre, apellido o DNI"
            onClick={() => navigate('/doctor/buscar-turnos')}
          />

          <DashboardActionButton
            icon={<ScheduleIcon />}
            title="Configurar Mis Horarios de Atención"
            subtitle="Definí los días y bloques horarios para la reserva web"
            onClick={() => navigate('/doctor/horarios')}
          />

          <DashboardActionButton
            icon={<TemplateIcon />}
            title="Ver Mis Plantillas de Agenda"
            subtitle="Aplicá estructuras de horarios frecuentes en fechas puntuales"
            onClick={() => navigate('/doctor/plantillas')}
          />
        </Stack>

        {/* 2. Lista de Controles de Visibilidad y Advertencias */}
        <Stack spacing={2} sx={{ mt: 3.5 }}>
          <DashboardToggleCard
            icon={disponibleParaTurnos ? <VisibilityIcon /> : <VisibilityOffIcon />}
            iconTone={disponibleParaTurnos ? 'primary' : 'warning'}
            title="Visibilidad para Pacientes"
            chipLabel={disponibleParaTurnos ? '🟢 PERFIL VISIBLE' : '🟡 PERFIL OCULTO'}
            chipTone={disponibleParaTurnos ? 'active' : 'warning'}
            description={
              disponibleParaTurnos
                ? 'Tus turnos se muestran a los pacientes para reserva.'
                : 'Ningún paciente podrá verte ni agendar.'
            }
            checked={disponibleParaTurnos}
            loading={toggling}
            onToggle={handleToggleDisponibilidad}
          />

          <DashboardToggleCard
            icon={<WarningIcon />}
            iconTone={tieneBloqueante ? 'warning' : 'primary'}
            title="Advertencia Bloqueante"
            chipLabel={tieneBloqueante ? '⚠️ BLOQUEO ACTIVO' : '⚪ DESACTIVADA'}
            chipTone={tieneBloqueante ? 'warning' : 'neutral'}
            description="Muestra la advertencia y no permite avanzar al paciente con la reserva."
            checked={tieneBloqueante}
            loading={savingBloqueante}
            onToggle={handleToggleBloqueante}
            actionLabel={mensajeBloqueante ? 'Editar Mensaje Bloqueante' : 'Redactar Mensaje Bloqueante'}
            actionIcon={<EditIcon />}
            onActionClick={() => handleOpenEditModal('BLOQUEANTE')}
          />

          <DashboardToggleCard
            icon={<InfoIcon />}
            iconTone="primary"
            title="Advertencia Informativa"
            chipLabel={tieneInformativa ? 'ℹ️ AVISO INFORMATIVO ACTIVO' : '⚪ SIN AVISO'}
            chipTone={tieneInformativa ? 'active' : 'neutral'}
            description="Muestra el cartel informativo y permite continuar con la reserva."
            checked={tieneInformativa}
            loading={savingInformativa}
            onToggle={handleToggleInformativa}
            actionLabel={mensajeInformativo ? 'Editar Mensaje Informativo' : 'Redactar Mensaje Informativo'}
            actionIcon={<EditIcon />}
            onActionClick={() => handleOpenEditModal('INFORMATIVA')}
          />
        </Stack>
      </DashboardShell>

      {/* Modal Redactar / Editar Mensaje (Bloqueante o Informativo) */}
      <Dialog open={!!openModalType} onClose={() => setOpenModalType(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
          {openModalType === 'BLOQUEANTE' ? <WarningIcon color="warning" /> : <InfoIcon color="info" />}
          {openModalType === 'BLOQUEANTE'
            ? 'Configurar Advertencia Bloqueante'
            : 'Configurar Advertencia Informativa'}
        </DialogTitle>
        <DialogContent dividers>
          <DialogContentText sx={{ mb: 2 }}>
            {openModalType === 'BLOQUEANTE' ? (
              <>
                Redactá las instrucciones para los pacientes. Al seleccionarte en la web, <strong>se desplegará este cartel y se les impedirá avanzar</strong> a la selección de fechas/horarios.
              </>
            ) : (
              <>
                Redactá las indicaciones para los pacientes. Al seleccionarte, <strong>se desplegará este aviso</strong>.
              </>
            )}
          </DialogContentText>

          <TextField
            fullWidth
            multiline
            rows={4}
            label={openModalType === 'BLOQUEANTE' ? 'Mensaje Bloqueante' : 'Mensaje Informativo'}
            value={tempMensaje}
            onChange={(e) => setTempMensaje(e.target.value)}
            placeholder={
              openModalType === 'BLOQUEANTE'
                ? 'Ej: Estimado paciente, los turnos con el Dr. Pérez se solicitan únicamente por WhatsApp al 11-XXXX-XXXX. No se reservan por este sitio.'
                : 'Ej: Estimado paciente, los turnos relacionados a prácticas solo se reservarán presencial.'
            }
            required
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenModalType(null)}>Cancelar</Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleGuardarMensajeModal}
            disabled={savingBloqueante || savingInformativa || !tempMensaje.trim()}
          >
            {(savingBloqueante || savingInformativa) ? <CircularProgress size={20} color="inherit" /> : 'Guardar y Activar'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default DoctorDashboard;
