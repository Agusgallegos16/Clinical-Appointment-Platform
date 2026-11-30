import React from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';
import {
  AccessTime as AccessTimeIcon,
  Block as BlockIcon,
  CalendarToday as CalendarIcon,
} from '@mui/icons-material';
import dayjs from 'dayjs';
import 'dayjs/locale/es';

const SlotConfirmDialog = ({
  open,
  slotInfo,
  submitting,
  error,
  onClose,
  onConfirm,
}) => {
  const fechaFormateada = slotInfo?.fecha
    ? dayjs(slotInfo.fecha).locale('es').format('dddd D [de] MMMM [de] YYYY')
    : '';

  return (
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      aria-labelledby="deshabilitar-slot-dialog-title"
    >
      <DialogTitle
        id="deshabilitar-slot-dialog-title"
        sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, color: 'error.main' }}
      >
        <BlockIcon fontSize="small" />
        Deshabilitar Horario Libre
      </DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Este horario dejará de estar disponible para que los pacientes o secretaría puedan reservarlo.
        </Typography>

        {slotInfo && (
          <Box
            p={1.75}
            borderRadius={2}
            bgcolor="action.hover"
            border="1px solid"
            borderColor="divider"
            display="flex"
            flexDirection="column"
            gap={1}
          >
            <Box display="flex" alignItems="center" gap={1}>
              <CalendarIcon fontSize="small" color="primary" />
              <Typography variant="body2" fontWeight={600} sx={{ textTransform: 'capitalize' }}>
                {fechaFormateada}
              </Typography>
            </Box>
            <Box display="flex" alignItems="center" gap={1}>
              <AccessTimeIcon fontSize="small" color="primary" />
              <Typography variant="body2" fontWeight={600}>
                {slotInfo.horaInicio} – {slotInfo.horaFin} hs ({slotInfo.duracionMinutos} min)
              </Typography>
            </Box>
            {slotInfo.especialidadNombre && (
              <Box mt={0.5}>
                <Chip size="small" label={slotInfo.especialidadNombre} variant="outlined" color="secondary" />
              </Box>
            )}
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit" disabled={submitting}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          color="error"
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <BlockIcon />}
          onClick={onConfirm}
          disabled={submitting}
        >
          {submitting ? 'Deshabilitando...' : 'Deshabilitar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SlotConfirmDialog;
