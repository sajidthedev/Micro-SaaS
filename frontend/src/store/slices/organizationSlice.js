import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

// Async thunks
export const fetchOrganizations = createAsyncThunk(
  'organization/fetchOrganizations',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/organizations');
      return response.data.organizations;
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to fetch organizations' });
    }
  }
);

export const fetchOrganizationDetails = createAsyncThunk(
  'organization/fetchOrganizationDetails',
  async (organizationId, { rejectWithValue }) => {
    try {
      const response = await api.get(`/organizations/${organizationId}`);
      return response.data.organization;
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to fetch organization details' });
    }
  }
);

export const createOrganization = createAsyncThunk(
  'organization/createOrganization',
  async (organizationData, { rejectWithValue }) => {
    try {
      const response = await api.post('/organizations', organizationData);
      return response.data.organization;
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to create organization' });
    }
  }
);

export const updateOrganization = createAsyncThunk(
  'organization/updateOrganization',
  async ({ organizationId, updateData }, { rejectWithValue }) => {
    try {
      const response = await api.put(`/organizations/${organizationId}`, updateData);
      return response.data.organization;
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to update organization' });
    }
  }
);

export const inviteUser = createAsyncThunk(
  'organization/inviteUser',
  async ({ organizationId, email, role }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/organizations/${organizationId}/invite`, { email, role });
      return response.data.member;
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to invite user' });
    }
  }
);

const initialState = {
  organizations: [],
  currentOrganization: null,
  loading: false,
  error: null,
  inviteLoading: false,
};

const organizationSlice = createSlice({
  name: 'organization',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCurrentOrganization: (state, action) => {
      state.currentOrganization = action.payload;
    },
    clearCurrentOrganization: (state) => {
      state.currentOrganization = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch organizations
      .addCase(fetchOrganizations.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOrganizations.fulfilled, (state, action) => {
        state.loading = false;
        state.organizations = action.payload;
        state.error = null;
      })
      .addCase(fetchOrganizations.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.error || 'Failed to fetch organizations';
      })
      
      // Fetch organization details
      .addCase(fetchOrganizationDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOrganizationDetails.fulfilled, (state, action) => {
        state.loading = false;
        state.currentOrganization = action.payload;
        state.error = null;
      })
      .addCase(fetchOrganizationDetails.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.error || 'Failed to fetch organization details';
      })
      
      // Create organization
      .addCase(createOrganization.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createOrganization.fulfilled, (state, action) => {
        state.loading = false;
        state.organizations.push(action.payload);
        state.error = null;
      })
      .addCase(createOrganization.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.error || 'Failed to create organization';
      })
      
      // Update organization
      .addCase(updateOrganization.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateOrganization.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.organizations.findIndex(org => org.id === action.payload.id);
        if (index !== -1) {
          state.organizations[index] = action.payload;
        }
        if (state.currentOrganization?.id === action.payload.id) {
          state.currentOrganization = action.payload;
        }
        state.error = null;
      })
      .addCase(updateOrganization.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.error || 'Failed to update organization';
      })
      
      // Invite user
      .addCase(inviteUser.pending, (state) => {
        state.inviteLoading = true;
        state.error = null;
      })
      .addCase(inviteUser.fulfilled, (state, action) => {
        state.inviteLoading = false;
        if (state.currentOrganization) {
          state.currentOrganization.members.push(action.payload);
        }
        state.error = null;
      })
      .addCase(inviteUser.rejected, (state, action) => {
        state.inviteLoading = false;
        state.error = action.payload?.error || 'Failed to invite user';
      });
  },
});

export const { clearError, setCurrentOrganization, clearCurrentOrganization } = organizationSlice.actions;
export default organizationSlice.reducer;