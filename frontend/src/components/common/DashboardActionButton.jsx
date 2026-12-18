import React from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ArrowForward as ArrowForwardIcon } from '@mui/icons-material';

const DashboardActionButton = ({
  icon,
  title,
  subtitle,
  onClick,
}) => {
  return (
    <ButtonBase
      onClick={onClick}
      focusRipple
      sx={(theme) => {
        const isDark = theme.palette.mode === 'dark';
        const primaryMain = theme.palette.primary.main;
        const baseBorderColor = isDark ? '#334155' : '#dbe4ee';
        const hoverBg = isDark ? alpha(primaryMain, 0.08) : '#f8fbff';

        return {
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          px: 2.25,
          py: 1.9,
          textAlign: 'left',
          borderRadius: '12px',
          bgcolor: theme.palette.background.paper,
          border: `1px solid ${baseBorderColor}`,
          boxShadow: isDark
            ? '0 2px 8px rgba(0, 0, 0, 0.25)'
            : '0 1px 3px rgba(15, 23, 42, 0.05)',
          transition:
            'border-color 0.18s ease, background-color 0.18s ease, transform 0.18s ease, box-shadow 0.18s ease',
          '&:hover': {
            bgcolor: hoverBg,
            borderColor: primaryMain,
            transform: 'translateY(-1px)',
            boxShadow: isDark
              ? '0 8px 20px rgba(0, 0, 0, 0.38)'
              : '0 6px 16px rgba(2, 132, 199, 0.12)',
            '& .dashboard-action-icon': {
              bgcolor: primaryMain,
              color: theme.palette.primary.contrastText,
            },
            '& .dashboard-action-arrow': {
              color: primaryMain,
              transform: 'translateX(3px)',
            },
          },
          '&:active': {
            transform: 'translateY(0)',
          },
          '&:focus-visible': {
            outline: `2px solid ${primaryMain}`,
            outlineOffset: '2px',
          },
        };
      }}
    >
      <Box
        className="dashboard-action-icon"
        sx={(theme) => {
          const isDark = theme.palette.mode === 'dark';
          const primaryMain = theme.palette.primary.main;
          return {
            width: 46,
            height: 46,
            flexShrink: 0,
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: alpha(primaryMain, isDark ? 0.18 : 0.1),
            color: primaryMain,
            transition: 'background-color 0.18s ease, color 0.18s ease',
            '& svg': {
              fontSize: 24,
            },
          };
        }}
      >
        {icon}
      </Box>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          variant="subtitle1"
          sx={{
            fontWeight: 700,
            fontSize: '1.02rem',
            lineHeight: 1.25,
            color: 'text.primary',
          }}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography
            variant="body2"
            sx={{
              color: 'text.secondary',
              fontSize: '0.82rem',
              lineHeight: 1.35,
              mt: 0.35,
            }}
          >
            {subtitle}
          </Typography>
        )}
      </Box>

      <ArrowForwardIcon
        className="dashboard-action-arrow"
        sx={{
          fontSize: 20,
          flexShrink: 0,
          color: 'text.disabled',
          transition: 'transform 0.18s ease, color 0.18s ease',
        }}
      />
    </ButtonBase>
  );
};

export default DashboardActionButton;
