import { Box } from '@mui/material';
import { styled, alpha } from '@mui/material/styles';

const DoctorCalendarStyles = styled(Box)(({ theme }) => {
  const isDark = theme.palette.mode === 'dark';
  const borderColor = isDark ? '#334155' : '#e2e8f0';
  const subtleBorder = isDark ? 'rgba(51, 65, 85, 0.55)' : 'rgba(226, 232, 240, 0.7)';
  const surfaceBg = theme.palette.background.paper;
  const headerBg = isDark ? '#0f172a' : '#f8fafc';
  const todayBg = alpha(theme.palette.primary.main, isDark ? 0.14 : 0.06);
  const pastDayBg = isDark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(148, 163, 184, 0.14)';
  const pastHeaderBg = isDark ? 'rgba(15, 23, 42, 0.85)' : '#eef2f6';

  return {
    '--fc-border-color': borderColor,
    '--fc-page-bg-color': surfaceBg,
    '--fc-neutral-bg-color': headerBg,
    '--fc-neutral-text-color': theme.palette.text.secondary,
    '--fc-today-bg-color': todayBg,
    '--fc-now-indicator-color': theme.palette.error.main,
    '--fc-event-border-color': 'transparent',
    '--fc-more-link-bg-color': alpha(theme.palette.primary.main, isDark ? 0.25 : 0.12),
    '--fc-more-link-text-color': isDark ? '#e0f2fe' : theme.palette.primary.dark,

    '& .fc': {
      fontFamily: theme.typography.fontFamily,
      color: theme.palette.text.primary,
    },

    '& .fc-theme-standard td, & .fc-theme-standard th, & .fc-theme-standard .fc-scrollgrid': {
      borderColor,
    },

    '& .fc-scrollgrid': {
      borderRadius: 12,
      overflow: 'hidden',
    },

    '& .fc-col-header-cell': {
      backgroundColor: headerBg,
      padding: '10px 4px',
    },

    '& .fc-col-header-cell-cushion': {
      color: theme.palette.text.primary,
      fontWeight: 600,
      fontSize: '0.85rem',
      textTransform: 'capitalize',
      textDecoration: 'none',
    },

    '& .fc-day-today .fc-col-header-cell-cushion': {
      color: theme.palette.primary.main,
      fontWeight: 700,
    },

    '& .fc-timegrid-slot': {
      height: '2.6rem',
      borderColor: subtleBorder,
    },

    '& .fc-timegrid-slot-minor': {
      borderTopStyle: 'dotted',
      borderTopColor: subtleBorder,
    },

    '& .fc-timegrid-axis-cushion, & .fc-timegrid-slot-label-cushion': {
      color: theme.palette.text.secondary,
      fontSize: '0.75rem',
      fontWeight: 500,
    },

    '& .fc-daygrid-day-number': {
      color: theme.palette.text.primary,
      fontWeight: 600,
      fontSize: '0.82rem',
      padding: '6px 8px',
      textDecoration: 'none',
    },

    '& .fc-day-today .fc-daygrid-day-number': {
      backgroundColor: theme.palette.primary.main,
      color: theme.palette.primary.contrastText,
      borderRadius: '999px',
      minWidth: 26,
      height: 26,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      margin: '4px',
      padding: '0 6px',
    },

    '& .fc-event': {
      cursor: 'pointer',
      borderRadius: 8,
      borderWidth: 1,
      borderStyle: 'solid',
      borderLeftWidth: 4,
      padding: '2px 5px',
      boxShadow: isDark
        ? '0 1px 4px rgba(0, 0, 0, 0.35)'
        : '0 1px 3px rgba(15, 23, 42, 0.08)',
      transition: 'transform 0.12s ease, box-shadow 0.12s ease, filter 0.12s ease',
      overflow: 'hidden',
      '&:hover': {
        transform: 'translateY(-1px)',
        boxShadow: isDark
          ? '0 4px 10px rgba(0, 0, 0, 0.45)'
          : '0 4px 10px rgba(15, 23, 42, 0.14)',
        filter: isDark ? 'brightness(1.08)' : 'brightness(0.98)',
      },
    },

    '& .fc-event-slot-libre': {
      borderStyle: 'dashed',
      borderLeftStyle: 'dashed',
      borderLeftWidth: 3,
      opacity: 0.92,
      boxShadow: 'none',
      '&:hover': {
        opacity: 1,
      },
    },

    '& .fc-daygrid-event': {
      marginTop: 2,
      marginBottom: 2,
      padding: '2px 6px',
      whiteSpace: 'nowrap',
    },

    '& .fc-timegrid-event .fc-event-main': {
      padding: '1px 2px',
    },

    '& .fc-popover': {
      backgroundColor: surfaceBg,
      borderColor,
      borderRadius: 12,
      boxShadow: theme.shadows[8],
    },

    '& .fc-popover-header': {
      backgroundColor: headerBg,
      color: theme.palette.text.primary,
      fontWeight: 600,
    },

    '& .fc-timegrid-now-indicator-line': {
      borderWidth: '2px 0 0',
    },

    '& .fc-day-other .fc-daygrid-day-top': {
      opacity: 0.45,
    },

    '& .fc-timegrid-col.fc-day-past, & .fc-daygrid-day.fc-day-past': {
      backgroundColor: pastDayBg,
    },

    '& .fc-col-header-cell.fc-day-past': {
      backgroundColor: pastHeaderBg,
    },

    '& .fc-col-header-cell.fc-day-past .fc-col-header-cell-cushion, & .fc-daygrid-day.fc-day-past .fc-daygrid-day-number': {
      color: theme.palette.text.disabled,
    },

    '& .fc-day-past .fc-event': {
      opacity: 0.72,
      '&:hover': {
        opacity: 1,
      },
    },
  };
});

export default DoctorCalendarStyles;
