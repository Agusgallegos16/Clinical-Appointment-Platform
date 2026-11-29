import React from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import {
  Badge as BadgeIcon,
  CalendarMonth as CalendarIcon,
  Cancel as CancelIcon,
  Email as EmailIcon,
  MedicalServices as MedicalIcon,
  OpenInNew as OpenInNewIcon,
  Person as PersonIcon,
  Phone as PhoneIcon,
} from '@mui/icons-material';
import dayjs from 'dayjs';

const getChipColor = (estado) => {
  switch (estado) {
    case 'COMPLETADO':
      return 'success';
    case 'AUSENTE':
      return 'warning';
    case 'CANCELADO':
      return 'error';
    default:
      return 'primary';
  }
};

const getBorderColor = (estado) => {
  switch (estado) {
    case 'COMPLETADO':
      return '#22c55e';
    case 'AUSENTE':
      return '#f59e0b';
    case 'CANCELADO':
      return '#ef4444';
    default:
      return '#0284c7';
  }
};

const formatDni = (dni) => {
  if (dni == null || dni === '') return 'Sin DNI';
  return String(dni).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

const TurnoBusquedaCard = ({
  turno,
  onCancelar,
  onVerPaciente,
  onVerEnAgenda,
}) => {
  const fechaMoment = dayjs(turno.fechaHora);
  const esPasado = fechaMoment.isValid() && fechaMoment.isBefore(dayjs());
  const puedeCancelar =
    !esPasado && (turno.estado === 'CONFIRMADO' || turno.estado === 'PENDIENTE');

  const fechaTexto = fechaMoment.isValid()
    ? fechaMoment.format('DD/MM/YYYY')
    : '';
  const horaTexto = fechaMoment.isValid()
    ? `${fechaMoment.format('HH:mm')} hs`
    : '';

  return (
    <Card
      variant="outlined"
      sx={{
        borderLeft: `5px solid ${getBorderColor(turno.estado)}`,
        borderRadius: 2,
        transition: 'box-shadow 0.2s',
        '&:hover': {
          boxShadow: 3,
        },
      }}
    >
      <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={1}
          mb={1.5}
        >
          <Stack direction="row" alignItems="center" spacing={1.2} flexWrap="wrap" useFlexGap>
            <CalendarIcon color="primary" fontSize="small" />
            <Typography variant="h6" fontWeight={700} component="span">
              {fechaTexto} — {horaTexto}
            </Typography>
            <Chip
              label={turno.estado}
              color={getChipColor(turno.estado)}
              size="small"
              sx={{ fontWeight: 700 }}
            />
            {esPasado && (
              <Chip label="Pasado" size="small" variant="outlined" color="default" />
            )}
          </Stack>

          <Typography variant="body2" color="text.secondary" fontWeight={600}>
            {turno.obraSocial || 'Particular / Sin Obra Social'}
          </Typography>
        </Stack>

        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          justifyContent="space-between"
          mb={1.5}
        >
          <Box flex={1}>
            <Typography variant="subtitle1" fontWeight={700} color="text.primary">
              {turno.pacienteNombre}
            </Typography>
            <Stack
              direction="row"
              spacing={2}
              flexWrap="wrap"
              useFlexGap
              mt={0.5}
              color="text.secondary"
            >
              <Stack direction="row" alignItems="center" spacing={0.5}>
                <BadgeIcon fontSize="small" />
                <Typography variant="body2">DNI: {formatDni(turno.pacienteDni)}</Typography>
              </Stack>
              <Stack direction="row" alignItems="center" spacing={0.5}>
                <PhoneIcon fontSize="small" />
                <Typography variant="body2">
                  {turno.pacienteTelefono || 'Sin teléfono'}
                </Typography>
              </Stack>
              {turno.pacienteEmail && (
                <Stack direction="row" alignItems="center" spacing={0.5}>
                  <EmailIcon fontSize="small" />
                  <Typography variant="body2">{turno.pacienteEmail}</Typography>
                </Stack>
              )}
            </Stack>
          </Box>

          <Box flex={1}>
            <Stack direction="row" alignItems="center" spacing={0.8}>
              <MedicalIcon fontSize="small" color="action" />
              <Typography variant="subtitle2" fontWeight={700}>
                Dr./Dra. {turno.doctorNombre}
              </Typography>
            </Stack>
            {turno.especialidadNombre && (
              <Typography variant="body2" color="text.secondary" ml={3.3}>
                {turno.especialidadNombre}
              </Typography>
            )}
            {turno.motivoConsulta && (
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                <strong>Motivo:</strong> {turno.motivoConsulta}
              </Typography>
            )}
            {turno.estado === 'CANCELADO' && turno.motivoCancelacion && (
              <Typography variant="body2" color="error.main" mt={0.5}>
                <strong>Motivo de cancelación:</strong> {turno.motivoCancelacion}
              </Typography>
            )}
          </Box>
        </Stack>

        <Divider sx={{ my: 1.5 }} />

        <Stack
          direction="row"
          spacing={1}
          justifyContent="flex-end"
          flexWrap="wrap"
          useFlexGap
        >
          <Button
            size="small"
            variant="outlined"
            startIcon={<PersonIcon />}
            onClick={() => onVerPaciente(turno.pacienteId)}
          >
            Ver paciente
          </Button>
          <Button
            size="small"
            variant="outlined"
            color="primary"
            startIcon={<OpenInNewIcon />}
            onClick={() => onVerEnAgenda(turno)}
          >
            Ver en agenda
          </Button>
          {puedeCancelar && (
            <Button
              size="small"
              variant="outlined"
              color="error"
              startIcon={<CancelIcon />}
              onClick={() => onCancelar(turno)}
            >
              Cancelar turno
            </Button>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
};

export default TurnoBusquedaCard;
