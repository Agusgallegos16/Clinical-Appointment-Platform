import React from 'react';
import {
  Avatar,
  Box,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Typography,
} from '@mui/material';
import { getThemeSurfaces } from '../../theme/paletteTokens';

const DoctorSelectionCard = ({ doctor, onSelect }) => {
  const fullName = `${doctor.nombre || ''} ${doctor.apellido || ''}`.trim();

  return (
    <Card
      sx={(theme) => {
        const { actionButton } = getThemeSurfaces(theme);

        return {
          height: '100%',
          borderRadius: 3,
          bgcolor: actionButton.bg,
          border: `1px solid ${actionButton.border}`,
          boxShadow: actionButton.shadow,
          transition:
            'border-color 0.18s ease, background-color 0.18s ease, transform 0.18s ease, box-shadow 0.18s ease',
          '&:hover': {
            bgcolor: actionButton.hoverBg,
            borderColor: actionButton.hoverBorder,
            transform: 'translateY(-2px)',
            boxShadow: actionButton.hoverShadow,
          },
          '&:active': {
            transform: 'translateY(0)',
          },
        };
      }}
    >
      <CardActionArea
        onClick={() => onSelect(doctor)}
        aria-label={`Seleccionar profesional Dr. ${fullName}`}
        sx={(theme) => ({
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
          justifyContent: 'flex-start',
          '&:focus-visible': {
            outline: `2px solid ${theme.palette.primary.main}`,
            outlineOffset: '-2px',
          },
        })}
      >
        <CardContent sx={{ width: '100%', flexGrow: 1 }}>
          <Box display="flex" alignItems="center" gap={2} mb={2} minWidth={0}>
            <Avatar
              src={doctor.fotoUrl}
              alt={fullName}
              sx={{
                width: 56,
                height: 56,
                flexShrink: 0,
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                fontWeight: 700,
                fontSize: '1.4rem',
              }}
            >
              {doctor.nombre?.charAt(0).toUpperCase()}
            </Avatar>
            <Box minWidth={0}>
              <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                <Typography variant="h6" fontWeight={700} sx={{ lineHeight: 1.25 }}>
                  Dr. {fullName}
                </Typography>
                {doctor.disponibleParaTurnos === false && (
                  <Chip label="Oculto" size="small" color="warning" />
                )}
              </Box>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: 'block', mt: 0.25, wordBreak: 'break-word' }}
              >
                📧 {doctor.usuario?.email || 'Medicina General'}
              </Typography>
            </Box>
          </Box>

          <Typography variant="caption" fontWeight={600} display="block" mb={0.5} color="text.secondary">
            Especialidades:
          </Typography>
          <Box display="flex" flexWrap="wrap" gap={0.5}>
            {doctor.especialidades?.map((esp) => (
              <Chip key={esp.id} label={esp.nombre} size="small" color="primary" variant="outlined" />
            ))}
          </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  );
};

export default DoctorSelectionCard;
