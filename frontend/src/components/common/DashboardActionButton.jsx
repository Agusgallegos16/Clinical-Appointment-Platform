import React from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { ArrowForward as ArrowForwardIcon } from '@mui/icons-material';
import { getThemeSurfaces } from '../../theme/paletteTokens';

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
        const { actionButton } = getThemeSurfaces(theme);
        const primaryMain = theme.palette.primary.main;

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
          bgcolor: actionButton.bg,
          border: `1px solid ${actionButton.border}`,
          boxShadow: actionButton.shadow,
          transition:
            'border-color 0.18s ease, background-color 0.18s ease, transform 0.18s ease, box-shadow 0.18s ease',
          '&:hover': {
            bgcolor: actionButton.hoverBg,
            borderColor: actionButton.hoverBorder,
            transform: 'translateY(-1px)',
            boxShadow: actionButton.hoverShadow,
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
          const { actionButton } = getThemeSurfaces(theme);
          return {
            width: 46,
            height: 46,
            flexShrink: 0,
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: actionButton.iconBg,
            color: theme.palette.primary.main,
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
        sx={(theme) => ({
          fontSize: 20,
          flexShrink: 0,
          color: getThemeSurfaces(theme).actionButton.arrowColor,
          transition: 'transform 0.18s ease, color 0.18s ease',
        })}
      />
    </ButtonBase>
  );
};

export default DashboardActionButton;
