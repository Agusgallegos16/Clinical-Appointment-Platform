import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Container, Link, useTheme } from '@mui/material';
import { getThemeSurfaces } from '../theme/paletteTokens';

const Footer = () => {
  const theme = useTheme();
  const { footer } = getThemeSurfaces(theme);

  const linkStyle = {
    color: theme.palette.text.secondary,
    fontWeight: 600,
    fontSize: '0.92rem',
    textDecoration: 'none',
    transition: 'all 0.2s ease-in-out',
    '&:hover': {
      color: theme.palette.primary.main,
      textDecoration: 'underline',
      transform: 'translateY(-1px)',
    },
  };

  return (
    <Box
      component="footer"
      sx={{
        width: '100%',
        flexShrink: 0,
        py: 2.5,
        px: 2,
        mt: 'auto',
        backgroundColor: footer.bg,
        borderTop: '1px solid',
        borderColor: footer.border,
        boxShadow: footer.shadow,
      }}
    >
      <Container maxWidth="lg">
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          flexWrap="wrap"
          gap={{ xs: 2.5, sm: 5 }}
        >
          <Link component={RouterLink} to="/terminos-y-condiciones" sx={linkStyle}>
            Términos y condiciones
          </Link>

          <Link
            href="https://forms.gle/BbLdctpipW2wPxvX7"
            target="_blank"
            rel="noopener noreferrer"
            sx={linkStyle}
          >
            Déjanos tu comentario
          </Link>

          <Link component={RouterLink} to="/contacto" sx={linkStyle}>
            Contacto
          </Link>
        </Box>
      </Container>
    </Box>
  );
};

export default Footer;
