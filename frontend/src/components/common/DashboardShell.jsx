import React from 'react';
import { Box, Typography } from '@mui/material';

const DashboardShell = ({
  title,
  subtitle = '¿Qué te gustaría hacer hoy?',
  maxWidth = '520px',
  children,
}) => {
  return (
    <Box
      sx={{
        minHeight: '75vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
        py: 3,
      }}
    >
      <Box maxWidth={maxWidth} width="100%" textAlign="center">
        <Box mb={4}>
          <Typography variant="h4" fontWeight={700} color="primary" gutterBottom>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body1" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>

        {children}
      </Box>
    </Box>
  );
};

export default DashboardShell;
