const LIGHT_TOKENS = {
  palette: {
    mode: 'light',
    primary: {
      main: '#0284c7',
      light: '#e0f2fe',
      dark: '#0369a1',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#0d9488',
      light: '#ccfbf1',
      dark: '#0f766e',
      contrastText: '#ffffff',
    },
    background: {
      default: '#ffffff',
      paper: '#ffffff',
    },
    text: {
      primary: '#0f172a',
      secondary: '#475569',
    },
  },
  surfaces: {
    paperBorder: '#cbd5e1',
    cardBorder: '2px solid #0284c7',
    cardShadow: '0 4px 12px rgba(2, 132, 199, 0.08)',
    buttonHoverShadow: '0 4px 14px rgba(2, 132, 199, 0.3)',
    actionButton: {
      bg: '#ffffff',
      hoverBg: '#f8fbff',
      border: '#dbe4ee',
      hoverBorder: '#0284c7',
      shadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
      hoverShadow: '0 6px 16px rgba(2, 132, 199, 0.12)',
      iconBg: 'rgba(2, 132, 199, 0.1)',
      arrowColor: '#94a3b8',
    },
    accentCard: {
      bg: '#e0f2fe',
      border: '2px solid #0284c7',
      shadow: '0 4px 12px rgba(2, 132, 199, 0.12)',
      titleColor: '#0369a1',
      subtitleColor: '#0369a1',
      iconColor: '#0284c7',
      warningIconColor: '#d97706',
      activeChipBg: '#0284c7',
      activeChipColor: '#ffffff',
      warningChipBg: '#fef08a',
      warningChipColor: '#854d0e',
      neutralChipBg: 'rgba(2, 132, 199, 0.15)',
      neutralChipColor: '#0369a1',
      actionBg: '#ffffff',
      actionHoverBg: '#f0f9ff',
      actionBorder: '#0284c7',
      actionColor: '#0284c7',
    },
    footer: {
      bg: '#ffffff',
      border: '#e2e8f0',
      shadow: '0 -2px 12px rgba(0, 0, 0, 0.04)',
    },
    calendar: {
      border: '#e2e8f0',
      subtleBorder: 'rgba(226, 232, 240, 0.7)',
      headerBg: '#f8fafc',
      pastDayBg: 'rgba(148, 163, 184, 0.14)',
      pastHeaderBg: '#eef2f6',
      moreLinkText: '#0369a1',
    },
  },
};

const DARK_TOKENS = {
  palette: {
    mode: 'dark',
    primary: {
      main: '#38bdf8',
      light: '#7dd3fc',
      dark: '#0ea5e9',
      contrastText: '#0b1220',
    },
    secondary: {
      main: '#2dd4bf',
      light: '#5eead4',
      dark: '#14b8a6',
      contrastText: '#0b1220',
    },
    background: {
      default: '#12151a',
      paper: '#1a1f27',
    },
    text: {
      primary: '#e4e8ee',
      secondary: '#9da6b5',
    },
    divider: 'rgba(226, 232, 240, 0.12)',
  },
  surfaces: {
    paperBorder: '#2b3442',
    cardBorder: '1px solid #2d3746',
    cardShadow: '0 4px 14px rgba(0, 0, 0, 0.32)',
    buttonHoverShadow: '0 4px 14px rgba(56, 189, 248, 0.25)',
    actionButton: {
      bg: '#232b36',
      hoverBg: '#2b3544',
      border: '#384457',
      hoverBorder: '#38bdf8',
      shadow: '0 2px 10px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
      hoverShadow: '0 8px 22px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
      iconBg: 'rgba(56, 189, 248, 0.14)',
      arrowColor: '#8d99ab',
    },
    accentCard: {
      bg: '#172533',
      border: '1px solid #2b4c6b',
      shadow: '0 4px 14px rgba(0, 0, 0, 0.26)',
      titleColor: '#e0f2fe',
      subtitleColor: '#a8c7e0',
      iconColor: '#38bdf8',
      warningIconColor: '#fbbf24',
      activeChipBg: '#38bdf8',
      activeChipColor: '#0b1220',
      warningChipBg: 'rgba(251, 191, 36, 0.18)',
      warningChipColor: '#fde68a',
      neutralChipBg: 'rgba(148, 163, 184, 0.16)',
      neutralChipColor: '#cbd5e1',
      actionBg: '#1e3246',
      actionHoverBg: '#264059',
      actionBorder: '#38bdf8',
      actionColor: '#7dd3fc',
    },
    footer: {
      bg: '#161a21',
      border: '#27303d',
      shadow: '0 -4px 18px rgba(0, 0, 0, 0.24)',
    },
    calendar: {
      border: '#2d3746',
      subtleBorder: 'rgba(45, 55, 70, 0.65)',
      headerBg: '#161a21',
      pastDayBg: 'rgba(18, 21, 26, 0.55)',
      pastHeaderBg: 'rgba(18, 21, 26, 0.85)',
      moreLinkText: '#e0f2fe',
    },
  },
};

export const THEME_SHAPE = {
  borderRadius: 4,
};

export const COMPONENT_RADII = {
  chip: 6,
  button: 10,
  input: 10,
  alert: 10,
  menu: 10,
  card: 12,
  paper: 12,
  dialog: 12,
};

export function getPaletteTokens(mode) {
  return mode === 'dark' ? DARK_TOKENS : LIGHT_TOKENS;
}

export function getThemeSurfaces(theme) {
  return theme?.customSurfaces || getPaletteTokens(theme?.palette?.mode).surfaces;
}
