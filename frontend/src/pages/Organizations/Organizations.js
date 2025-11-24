import React from 'react';
import { Box, Typography, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';

const Organizations = () => {
  const navigate = useNavigate();

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1">
          Organizations
        </Typography>
        <Button variant="contained" onClick={() => navigate('/organizations/new')}>
          Create Organization
        </Button>
      </Box>
      <Typography>Organizations page - coming soon!</Typography>
    </Box>
  );
};

export default Organizations;