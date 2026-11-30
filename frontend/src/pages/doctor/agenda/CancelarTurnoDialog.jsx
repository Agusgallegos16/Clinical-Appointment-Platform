import React from 'react';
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

const CancelarTurnoDialog = ({
  open,
  turno,
  motivo,
  error,
  submitting,
  onChangeMotivo,
  onClose,
  onConfirm,
}) => {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      aria-labelledby="cancelar-doctor-dialog-title"
    >
      <DialogTitle id="cancelar-doctor-dialog-title" sx={{ color: 'error.main', fontWeight: 700 }}>
        Cancelar Cita Médica
      </DialogTitle>
      <DialogContent>
        {turno?.pacienteNombre && (
          <Typography variant="subtitle2" fontWeight={600} mb={1}>
            Paciente: {turno.pacienteNombre}
          </Typography>
        )}
        <Typography variant="body2" color="text.secondary" mb={2}>
          Ingresá el motivo de la cancelación. Esta justificación será enviada por correo al paciente.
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
          label="Motivo de Cancelación"
          value={motivo}
          onChange={(e) => onChangeMotivo(e.target.value)}
          required
          autoFocus
          placeholder="Ej: Ausencia imprevista del profesional..."
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit" disabled={submitting}>
          Volver
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={onConfirm}
          disabled={submitting || !motivo.trim()}
        >
          {submitting ? <CircularProgress size={20} color="inherit" /> : 'Confirmar Cancelación'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CancelarTurnoDialog;
