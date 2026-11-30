import React from 'react';
import { Alert, Box, Button, Tooltip, Typography } from '@mui/material';
import {
  Add as AddIcon,
  EventNote as TemplateIcon,
} from '@mui/icons-material';

const HorariosHeaderToolbar = ({
  success,
  onClearSuccess,
  onOpenManualWizard,
  onOpenTemplateWizard,
  hasPlantillas,
  disponibleParaTurnos = true,
}) => {
  return (
    <>
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="flex-start"
        flexWrap="wrap"
        gap={2}
        mb={2.5}
      >
        <Box>
          <Typography variant="h4" fontWeight={700} color="primary" mb={0.5}>
            Horarios y Calendario
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Configurá tus franjas de atención y visualizá tus turnos reservados junto a tus horarios libres.
          </Typography>
        </Box>

        <Box display="flex" gap={1.25} flexWrap="wrap">
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={onOpenManualWizard}
            sx={{ fontWeight: 700 }}
          >
            Agregar Franja
          </Button>

          <Tooltip
            title={
              hasPlantillas
                ? 'Aplicar una plantilla de horarios guardada'
                : 'Creá primero una plantilla en la sección Mis Plantillas'
            }
          >
            <span>
              <Button
                variant="outlined"
                color="secondary"
                startIcon={<TemplateIcon />}
                onClick={onOpenTemplateWizard}
                disabled={!hasPlantillas}
                sx={{ fontWeight: 700 }}
              >
                Aplicar Plantilla
              </Button>
            </span>
          </Tooltip>
        </Box>
      </Box>

      {disponibleParaTurnos === false && (
        <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }}>
          Tu agenda está pausada para nuevas reservas (<strong>No disponible para turnos</strong> desde el panel principal). Tus horarios siguen guardados acá, pero no se ofrecen a pacientes ni secretaría hasta que la reactives.
        </Alert>
      )}

      {success && (
        <Alert
          severity="success"
          onClose={onClearSuccess}
          sx={{ mb: 2, borderRadius: 2 }}
        >
          {success}
        </Alert>
      )}
    </>
  );
};

export default HorariosHeaderToolbar;
