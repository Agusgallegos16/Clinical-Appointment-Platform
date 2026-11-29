import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material';
import dayjs from 'dayjs';

const ModalCancelarTurnoSecretaria = ({
  open,
  turno,
  submitting,
  error,
  onClose,
  onConfirm,
}) => {
  const [motivo, setMotivo] = useState('');

  useEffect(() => {
    if (open) {
      setMotivo('');
    }
  }, [open, turno]);

  const handleSubmit = () => {
    const motivoLimpio = motivo.trim();
    if (!motivoLimpio || submitting) return;
    onConfirm(motivoLimpio);
  };

  const fechaTexto = turno?.fechaHora
    ? `${dayjs(turno.fechaHora).format('DD/MM/YYYY')} a las ${dayjs(turno.fechaHora).format('HH:mm')} hs`
    : '';

  return (
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="cancel-turno-secretaria-title"
    >
      <DialogTitle id="cancel-turno-secretaria-title" sx={{ fontWeight: 700 }}>
        Cancelar turno
      </DialogTitle>
      <DialogContent dividers>
        {turno && (
          <Box
            mb={2}
            p={1.5}
            borderRadius={2}
            bgcolor="action.hover"
            border="1px solid"
            borderColor="divider"
          >
            <Typography variant="subtitle2" fontWeight={700}>
              {turno.pacienteNombre}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {fechaTexto} — Dr./Dra. {turno.doctorNombre}
              {turno.especialidadNombre ? ` (${turno.especialidadNombre})` : ''}
            </Typography>
          </Box>
        )}

        <Typography variant="body2" color="text.secondary" mb={2}>
          Ingresá el motivo de la cancelación. Se notificará al paciente por correo electrónico si cuenta con uno registrado.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <TextField
          label="Motivo de cancelación"
          placeholder="Ej. Reprogramación solicitada por el paciente"
          fullWidth
          multiline
          minRows={3}
          required
          autoFocus
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          disabled={submitting}
          inputProps={{ maxLength: 500 }}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit" disabled={submitting}>
          Volver
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={handleSubmit}
          disabled={submitting || !motivo.trim()}
        >
          {submitting ? <CircularProgress size={20} color="inherit" /> : 'Confirmar cancelación'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ModalCancelarTurnoSecretaria;
