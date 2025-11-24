import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

// Async thunks
export const fetchFeatureFlags = createAsyncThunk(
  'featureFlag/fetchFeatureFlags',
  async ({ projectId, environment, status }, { rejectWithValue }) => {
    try {
      const params = { projectId };
      if (environment) params.environment = environment;
      if (status) params.status = status;
      
      const response = await api.get('/feature-flags', { params });
      return response.data.featureFlags;
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to fetch feature flags' });
    }
  }
);

export const fetchFeatureFlagDetails = createAsyncThunk(
  'featureFlag/fetchFeatureFlagDetails',
  async (flagId, { rejectWithValue }) => {
    try {
      const response = await api.get(`/feature-flags/${flagId}`);
      return response.data.featureFlag;
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to fetch feature flag details' });
    }
  }
);

export const createFeatureFlag = createAsyncThunk(
  'featureFlag/createFeatureFlag',
  async (flagData, { rejectWithValue }) => {
    try {
      const response = await api.post('/feature-flags', flagData);
      return response.data.featureFlag;
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to create feature flag' });
    }
  }
);

export const toggleFeatureFlag = createAsyncThunk(
  'featureFlag/toggleFeatureFlag',
  async ({ flagId, environment, enabled, value, rolloutPercentage }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/feature-flags/${flagId}/toggle`, {
        environment,
        enabled,
        value,
        rolloutPercentage
      });
      return { flagId, environment, ...response.data.environment };
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to toggle feature flag' });
    }
  }
);

export const updateFeatureFlag = createAsyncThunk(
  'featureFlag/updateFeatureFlag',
  async ({ flagId, updateData }, { rejectWithValue }) => {
    try {
      const response = await api.put(`/feature-flags/${flagId}`, updateData);
      return response.data.featureFlag;
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to update feature flag' });
    }
  }
);

export const addRule = createAsyncThunk(
  'featureFlag/addRule',
  async ({ flagId, environment, rule }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/feature-flags/${flagId}/rules`, {
        environment,
        rule
      });
      return { flagId, environment, rule: response.data.rule };
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to add rule' });
    }
  }
);

export const deleteFeatureFlag = createAsyncThunk(
  'featureFlag/deleteFeatureFlag',
  async (flagId, { rejectWithValue }) => {
    try {
      await api.delete(`/feature-flags/${flagId}`);
      return flagId;
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to delete feature flag' });
    }
  }
);

const initialState = {
  flags: [],
  currentFlag: null,
  loading: false,
  error: null,
  toggleLoading: {},
  ruleLoading: false,
  selectedEnvironment: 'development',
  filters: {
    status: 'active',
    category: '',
    tags: []
  }
};

const featureFlagSlice = createSlice({
  name: 'featureFlag',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCurrentFlag: (state, action) => {
      state.currentFlag = action.payload;
    },
    clearCurrentFlag: (state) => {
      state.currentFlag = null;
    },
    setSelectedEnvironment: (state, action) => {
      state.selectedEnvironment = action.payload;
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFlags: (state) => {
      state.flags = [];
      state.currentFlag = null;
    },
    // Real-time update handlers
    updateFlagFromSocket: (state, action) => {
      const { flagId, environment, enabled, value, rolloutPercentage } = action.payload;
      
      // Update flag in flags array
      const flagIndex = state.flags.findIndex(flag => flag.id === flagId);
      if (flagIndex !== -1) {
        const envIndex = state.flags[flagIndex].environments.findIndex(env => env.name === environment);
        if (envIndex !== -1) {
          state.flags[flagIndex].environments[envIndex].enabled = enabled;
          state.flags[flagIndex].environments[envIndex].value = value;
          state.flags[flagIndex].environments[envIndex].rolloutPercentage = rolloutPercentage;
          state.flags[flagIndex].environments[envIndex].lastModified = new Date().toISOString();
        }
      }
      
      // Update current flag if it matches
      if (state.currentFlag?.id === flagId) {
        const envIndex = state.currentFlag.environments.findIndex(env => env.name === environment);
        if (envIndex !== -1) {
          state.currentFlag.environments[envIndex].enabled = enabled;
          state.currentFlag.environments[envIndex].value = value;
          state.currentFlag.environments[envIndex].rolloutPercentage = rolloutPercentage;
          state.currentFlag.environments[envIndex].lastModified = new Date().toISOString();
        }
      }
    },
    addFlagFromSocket: (state, action) => {
      const newFlag = action.payload.featureFlag;
      const existingIndex = state.flags.findIndex(flag => flag.id === newFlag.id);
      if (existingIndex === -1) {
        state.flags.unshift(newFlag);
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch feature flags
      .addCase(fetchFeatureFlags.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFeatureFlags.fulfilled, (state, action) => {
        state.loading = false;
        state.flags = action.payload;
        state.error = null;
      })
      .addCase(fetchFeatureFlags.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.error || 'Failed to fetch feature flags';
      })
      
      // Fetch feature flag details
      .addCase(fetchFeatureFlagDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFeatureFlagDetails.fulfilled, (state, action) => {
        state.loading = false;
        state.currentFlag = action.payload;
        state.error = null;
      })
      .addCase(fetchFeatureFlagDetails.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.error || 'Failed to fetch feature flag details';
      })
      
      // Create feature flag
      .addCase(createFeatureFlag.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createFeatureFlag.fulfilled, (state, action) => {
        state.loading = false;
        state.flags.unshift(action.payload);
        state.error = null;
      })
      .addCase(createFeatureFlag.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.error || 'Failed to create feature flag';
      })
      
      // Toggle feature flag
      .addCase(toggleFeatureFlag.pending, (state, action) => {
        const { flagId, environment } = action.meta.arg;
        state.toggleLoading[`${flagId}-${environment}`] = true;
        state.error = null;
      })
      .addCase(toggleFeatureFlag.fulfilled, (state, action) => {
        const { flagId, environment, enabled, value, rolloutPercentage } = action.payload;
        state.toggleLoading[`${flagId}-${environment}`] = false;
        
        // Update flag in flags array
        const flagIndex = state.flags.findIndex(flag => flag.id === flagId);
        if (flagIndex !== -1) {
          const envIndex = state.flags[flagIndex].environments.findIndex(env => env.name === environment);
          if (envIndex !== -1) {
            state.flags[flagIndex].environments[envIndex].enabled = enabled;
            state.flags[flagIndex].environments[envIndex].value = value;
            state.flags[flagIndex].environments[envIndex].rolloutPercentage = rolloutPercentage;
          }
        }
        
        // Update current flag if it matches
        if (state.currentFlag?.id === flagId) {
          const envIndex = state.currentFlag.environments.findIndex(env => env.name === environment);
          if (envIndex !== -1) {
            state.currentFlag.environments[envIndex].enabled = enabled;
            state.currentFlag.environments[envIndex].value = value;
            state.currentFlag.environments[envIndex].rolloutPercentage = rolloutPercentage;
          }
        }
        
        state.error = null;
      })
      .addCase(toggleFeatureFlag.rejected, (state, action) => {
        const { flagId, environment } = action.meta.arg;
        state.toggleLoading[`${flagId}-${environment}`] = false;
        state.error = action.payload?.error || 'Failed to toggle feature flag';
      })
      
      // Add rule
      .addCase(addRule.pending, (state) => {
        state.ruleLoading = true;
        state.error = null;
      })
      .addCase(addRule.fulfilled, (state, action) => {
        state.ruleLoading = false;
        const { flagId, environment, rule } = action.payload;
        
        // Update current flag
        if (state.currentFlag?.id === flagId) {
          const envIndex = state.currentFlag.environments.findIndex(env => env.name === environment);
          if (envIndex !== -1) {
            state.currentFlag.environments[envIndex].rules.push(rule);
          }
        }
        
        state.error = null;
      })
      .addCase(addRule.rejected, (state, action) => {
        state.ruleLoading = false;
        state.error = action.payload?.error || 'Failed to add rule';
      })
      
      // Delete feature flag
      .addCase(deleteFeatureFlag.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteFeatureFlag.fulfilled, (state, action) => {
        state.loading = false;
        const flagId = action.payload;
        state.flags = state.flags.filter(flag => flag.id !== flagId);
        if (state.currentFlag?.id === flagId) {
          state.currentFlag = null;
        }
        state.error = null;
      })
      .addCase(deleteFeatureFlag.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.error || 'Failed to delete feature flag';
      });
  },
});

export const {
  clearError,
  setCurrentFlag,
  clearCurrentFlag,
  setSelectedEnvironment,
  setFilters,
  clearFlags,
  updateFlagFromSocket,
  addFlagFromSocket
} = featureFlagSlice.actions;

export default featureFlagSlice.reducer;