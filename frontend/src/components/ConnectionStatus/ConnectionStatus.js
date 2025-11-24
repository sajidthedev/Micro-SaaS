import React from 'react';
import { useSelector } from 'react-redux';
import { Box, Chip, Typography } from '@mui/material';
import {
  Circle as CircleIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';

const ConnectionStatus = () => {
  const { connectionStatus } = useSelector((state) => state.ui);

  const getStatusConfig = () => {
    switch (connectionStatus) {
      case 'connected':
        return {
          label: 'Real-time Connected',
          color: 'success',
          icon: <CheckCircleIcon />,
        };
      case 'connecting':
        return {
          label: 'Connecting...',
          color: 'warning',
          icon: <WarningIcon />,
        };
      case 'disconnected':
      default:
        return {
          label: 'Disconnected',
          color: 'error',
          icon: <CircleIcon />,
        };
    }
  };

  const config = getStatusConfig();

  return (
    <Box sx={{ textAlign: 'center' }}>
      <Chip
        icon={config.icon}
        label={config.label}
        color={config.color}
        size="small"
        variant="outlined"
        sx={{ fontSize: '0.75rem' }}
      />
      <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 0.5 }}>
        Real-time Updates
      </Typography>
    </Box>
  );
};

export default ConnectionStatus;