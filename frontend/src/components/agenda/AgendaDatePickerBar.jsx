import React from 'react';
import { Grid, Paper, TextField, Typography } from '@mui/material';
import dayjs from 'dayjs';

const AgendaDatePickerBar = ({
  fecha,
  onChangeFecha,
  reservadosCount = 0,
  libresCount = 0,
  label = 'Fecha',
  sx,
}) => {
  const fechaFormateada = dayjs(fecha).isValid() ? dayjs(fecha).format('DD/MM/YYYY') : fecha || '—';

  return (
    <Paper sx={{ p: 2.5, mb: 3, borderRadius: 3, ...sx }}>
      <Grid container spacing={2} alignItems="center">
        <Grid item xs={12} sm={6} md={4}>
          <TextField
            fullWidth
            label={label}
            type="date"
            value={fecha}
            onChange={(e) => onChangeFecha(e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={8}>
          <Typography variant="body2" color="text.secondary">
            Mostrando agenda para el <strong>{fechaFormateada}</strong>: {reservadosCount} reservados, {libresCount} libres.
          </Typography>
        </Grid>
      </Grid>
    </Paper>
  );
};

export default AgendaDatePickerBar;
