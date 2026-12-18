import React from 'react';
import { Card, CardContent, Typography } from '@mui/material';
import { getThemeSurfaces } from '../../theme/paletteTokens';

const DashboardHighlightCard = ({
  eyebrow,
  title,
  subtitle,
  contentSx,
  sx,
}) => {
  return (
    <Card
      sx={(theme) => {
        const { accentCard } = getThemeSurfaces(theme);
        return {
          mb: 3,
          bgcolor: accentCard.bg,
          border: accentCard.border,
          boxShadow: accentCard.shadow,
          borderRadius: '12px',
          ...sx,
        };
      }}
    >
      <CardContent sx={contentSx}>
        {eyebrow && (
          <Typography
            variant="subtitle2"
            fontWeight={700}
            sx={(theme) => ({ color: getThemeSurfaces(theme).accentCard.subtitleColor })}
          >
            {eyebrow}
          </Typography>
        )}
        {title && (
          <Typography
            variant="h6"
            fontWeight={700}
            mt={eyebrow ? 0.75 : 0}
            sx={(theme) => ({ color: getThemeSurfaces(theme).accentCard.titleColor })}
          >
            {title}
          </Typography>
        )}
        {subtitle && (
          <Typography
            variant="body1"
            fontWeight={600}
            mt={0.5}
            sx={(theme) => ({ color: getThemeSurfaces(theme).accentCard.subtitleColor })}
          >
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
};

export default DashboardHighlightCard;
