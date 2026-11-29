import React, { useEffect, useState } from 'react';
import {
  Alert,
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
  const [motivoCancelacion, setMotivoCancelacion] = useState('');

  useEffect(() => {
    if (open) {
      setMotivoCancelacion('');
    }
  }, [open, turno]);

  const handleConfirm = () => {
    const motivoLimpio = motivoCancelacion.trim();
    if (!motivoLimpio || submitting) return;
    onConfirm(motivoLimpio);
  };

  return (
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="cancelar-secretaria-dialog-title"
    >
      <DialogTitle id="cancelar-secretaria-dialog-title" fontWeight={700} color="error.main">
        Confirmar Cancelación de Turno
      </DialogTitle>
      <DialogContent dividers>
        <Typography variant="body1" mb={2}>
          ¿Estás segura/o de cancelar el turno de <strong>{turno?.pacienteNombre}</strong> agendado para las{' '}
          <strong>{dayjs(turno?.fechaHora).format('HH:mm')} hs</strong>?
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={2}>
          📧 Se le enviará un correo electrónico automático de notificación al paciente indicando la cancelación y la justificación.
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <TextField
          fullWidth
          multiline
          rows={3}
          label="Motivo de la Cancelación (Obligatorio)"
          value={motivoCancelacion}
          onChange={(e) => setMotivoCancelacion(e.target.value)}
          placeholder="Ej: Reprogramación por razones operativas, ausencia imprevista del médico, etc."
          disabled={submitting}
          required
        />
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} color="inherit" disabled={submitting}>
          Volver
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={handleConfirm}
          disabled={submitting || !motivoCancelacion.trim()}
        >
          {submitting ? <CircularProgress size={20} color="inherit" /> : 'Confirmar y Enviar Email'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ModalCancelarTurnoSecretaria;
