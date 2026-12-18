import { createTheme } from '@mui/material/styles';
import { getPaletteTokens } from './paletteTokens';

export const getCustomTheme = (mode) => {
  const { palette, surfaces } = getPaletteTokens(mode);
  const isDark = mode === 'dark';

  return createTheme({
    palette,
    customSurfaces: surfaces,
    typography: {
      fontFamily: '"Rubik", "Roboto", "Helvetica", "Arial", sans-serif',
      h4: {
        fontWeight: 700,
        letterSpacing: '-0.02em',
      },
      h5: {
        fontWeight: 600,
        letterSpacing: '-0.01em',
      },
      h6: {
        fontWeight: 600,
      },
      button: {
        textTransform: 'none',
        fontWeight: 600,
      },
    },
    shape: {
      borderRadius: 12,
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            boxShadow: 'none',
            paddingTop: 10,
            paddingBottom: 10,
            '&:hover': {
              boxShadow: surfaces.buttonHoverShadow,
            },
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundColor: palette.background.paper,
            backgroundImage: 'none',
            boxShadow: surfaces.cardShadow,
            border: surfaces.cardBorder,
            transition: 'all 0.2s ease-in-out',
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundColor: palette.background.paper,
            backgroundImage: isDark ? 'none' : undefined,
            border: `1px solid ${surfaces.paperBorder}`,
          },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            border: 'none',
            backgroundImage: 'none',
          },
        },
      },
    },
  });
};
