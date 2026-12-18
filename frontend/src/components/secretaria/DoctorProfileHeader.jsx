import React from 'react';
import { Avatar, Box, Typography } from '@mui/material';

const DoctorProfileHeader = ({
  doctor,
  layout = 'horizontal',
  avatarSize,
  titlePrefix = 'Dr.',
  titleVariant,
  subtitle,
  sx,
}) => {
  if (!doctor) return null;

  const isCentered = layout === 'centered';
  const resolvedAvatarSize = avatarSize ?? (isCentered ? 80 : 56);
  const resolvedTitleVariant = titleVariant ?? (isCentered ? 'h5' : 'h6');
  const fullName = `${doctor.nombre || ''} ${doctor.apellido || ''}`.trim();
  const defaultSubtitle =
    doctor.especialidades?.map((e) => e.nombre).join(', ') || 'Medicina General';

  return (
    <Box
      display="flex"
      flexDirection={isCentered ? 'column' : 'row'}
      alignItems="center"
      gap={isCentered ? 1.5 : 2}
      minWidth={0}
      sx={sx}
    >
      <Avatar
        src={doctor.fotoUrl}
        alt={fullName}
        sx={{
          width: resolvedAvatarSize,
          height: resolvedAvatarSize,
          flexShrink: 0,
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          fontWeight: 700,
          fontSize: isCentered ? '1.8rem' : resolvedAvatarSize >= 56 ? '1.3rem' : '1.2rem',
        }}
      >
        {doctor.nombre?.charAt(0).toUpperCase()}
      </Avatar>

      <Box minWidth={0} textAlign={isCentered ? 'center' : 'left'}>
        <Typography
          variant={resolvedTitleVariant}
          fontWeight={700}
          color="primary"
          noWrap={!isCentered}
        >
          {titlePrefix} {fullName}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {subtitle ?? defaultSubtitle}
        </Typography>
      </Box>
    </Box>
  );
};

export default DoctorProfileHeader;
