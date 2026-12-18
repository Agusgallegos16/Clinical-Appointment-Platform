import { createTheme } from '@mui/material/styles';
import { COMPONENT_RADII, THEME_SHAPE, getPaletteTokens } from './paletteTokens';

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
    shape: THEME_SHAPE,
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: COMPONENT_RADII.button,
            boxShadow: 'none',
            paddingTop: 10,
            paddingBottom: 10,
            '&:hover': {
              boxShadow: surfaces.buttonHoverShadow,
            },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: COMPONENT_RADII.input,
          },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: {
            borderRadius: COMPONENT_RADII.alert,
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: COMPONENT_RADII.chip,
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: COMPONENT_RADII.card,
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
          rounded: {
            borderRadius: COMPONENT_RADII.paper,
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: COMPONENT_RADII.dialog,
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            borderRadius: COMPONENT_RADII.menu,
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
