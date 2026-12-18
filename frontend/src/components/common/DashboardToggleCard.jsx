import React from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Switch,
  Typography,
} from '@mui/material';
import { getThemeSurfaces } from '../../theme/paletteTokens';

const resolveChipColors = (accentCard, chipTone) => {
  if (chipTone === 'active') {
    return { bgcolor: accentCard.activeChipBg, color: accentCard.activeChipColor };
  }
  if (chipTone === 'warning') {
    return { bgcolor: accentCard.warningChipBg, color: accentCard.warningChipColor };
  }
  return { bgcolor: accentCard.neutralChipBg, color: accentCard.neutralChipColor };
};

const DashboardToggleCard = ({
  icon,
  iconTone = 'primary',
  title,
  chipLabel,
  chipTone = 'neutral',
  description,
  checked,
  loading = false,
  onToggle,
  actionLabel,
  actionIcon,
  onActionClick,
}) => {
  return (
    <Paper
      elevation={0}
      sx={(theme) => {
        const { accentCard } = getThemeSurfaces(theme);
        return {
          p: 2.5,
          px: 3,
          borderRadius: '12px',
          border: accentCard.border,
          bgcolor: accentCard.bg,
          boxShadow: accentCard.shadow,
          transition: 'background-color 0.2s ease, border-color 0.2s ease',
        };
      }}
    >
      <Box display="flex" justifyContent="space-between" alignItems="center" gap={2}>
        <Box textAlign="left">
          <Box display="flex" alignItems="center" gap={1} mb={0.5}>
            <Box
              component="span"
              sx={(theme) => {
                const { accentCard } = getThemeSurfaces(theme);
                return {
                  display: 'inline-flex',
                  color:
                    iconTone === 'warning'
                      ? accentCard.warningIconColor
                      : accentCard.iconColor,
                  '& svg': { fontSize: 24 },
                };
              }}
            >
              {icon}
            </Box>
            <Typography
              variant="subtitle1"
              fontWeight={700}
              sx={(theme) => ({ color: getThemeSurfaces(theme).accentCard.titleColor })}
            >
              {title}
            </Typography>
          </Box>

          {chipLabel && (
            <Chip
              label={chipLabel}
              size="small"
              sx={(theme) => {
                const { accentCard } = getThemeSurfaces(theme);
                return {
                  fontWeight: 700,
                  mb: 0.5,
                  fontSize: '0.72rem',
                  ...resolveChipColors(accentCard, chipTone),
                };
              }}
            />
          )}

          {description && (
            <Typography
              variant="caption"
              sx={(theme) => ({
                color: getThemeSurfaces(theme).accentCard.subtitleColor,
                opacity: 0.92,
                display: 'block',
              })}
            >
              {description}
            </Typography>
          )}

          {actionLabel && onActionClick && (
            <Button
              size="small"
              variant="outlined"
              startIcon={actionIcon}
              onClick={onActionClick}
              sx={(theme) => {
                const { accentCard } = getThemeSurfaces(theme);
                return {
                  mt: 1,
                  fontWeight: 700,
                  textTransform: 'none',
                  borderColor: accentCard.actionBorder,
                  color: accentCard.actionColor,
                  bgcolor: accentCard.actionBg,
                  '&:hover': {
                    bgcolor: accentCard.actionHoverBg,
                    borderColor: accentCard.actionBorder,
                  },
                };
              }}
            >
              {actionLabel}
            </Button>
          )}
        </Box>

        <Box display="flex" alignItems="center">
          {loading ? (
            <CircularProgress size={24} color="primary" />
          ) : (
            <Switch checked={checked} onChange={onToggle} color="primary" />
          )}
        </Box>
      </Box>
    </Paper>
  );
};

export default DashboardToggleCard;
