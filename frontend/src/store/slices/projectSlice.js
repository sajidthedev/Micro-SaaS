import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

// Async thunks
export const fetchProjects = createAsyncThunk(
  'project/fetchProjects',
  async (organizationId, { rejectWithValue }) => {
    try {
      const response = await api.get('/projects', {
        params: { organizationId }
      });
      return response.data.projects;
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to fetch projects' });
    }
  }
);

export const fetchProjectDetails = createAsyncThunk(
  'project/fetchProjectDetails',
  async (projectId, { rejectWithValue }) => {
    try {
      const response = await api.get(`/projects/${projectId}`);
      return response.data.project;
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to fetch project details' });
    }
  }
);

export const createProject = createAsyncThunk(
  'project/createProject',
  async (projectData, { rejectWithValue }) => {
    try {
      const response = await api.post('/projects', projectData);
      return response.data.project;
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to create project' });
    }
  }
);

export const updateProject = createAsyncThunk(
  'project/updateProject',
  async ({ projectId, updateData }, { rejectWithValue }) => {
    try {
      const response = await api.put(`/projects/${projectId}`, updateData);
      return response.data.project;
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to update project' });
    }
  }
);

export const addEnvironment = createAsyncThunk(
  'project/addEnvironment',
  async ({ projectId, environmentData }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/projects/${projectId}/environments`, environmentData);
      return { projectId, environment: response.data.environment };
    } catch (error) {
      return rejectWithValue(error.response?.data || { error: 'Failed to add environment' });
    }
  }
);

const initialState = {
  projects: [],
  currentProject: null,
  loading: false,
  error: null,
  environmentLoading: false,
};

const projectSlice = createSlice({
  name: 'project',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCurrentProject: (state, action) => {
      state.currentProject = action.payload;
    },
    clearCurrentProject: (state) => {
      state.currentProject = null;
    },
    clearProjects: (state) => {
      state.projects = [];
      state.currentProject = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch projects
      .addCase(fetchProjects.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProjects.fulfilled, (state, action) => {
        state.loading = false;
        state.projects = action.payload;
        state.error = null;
      })
      .addCase(fetchProjects.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.error || 'Failed to fetch projects';
      })
      
      // Fetch project details
      .addCase(fetchProjectDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProjectDetails.fulfilled, (state, action) => {
        state.loading = false;
        state.currentProject = action.payload;
        state.error = null;
      })
      .addCase(fetchProjectDetails.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.error || 'Failed to fetch project details';
      })
      
      // Create project
      .addCase(createProject.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createProject.fulfilled, (state, action) => {
        state.loading = false;
        state.projects.push(action.payload);
        state.error = null;
      })
      .addCase(createProject.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.error || 'Failed to create project';
      })
      
      // Update project
      .addCase(updateProject.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateProject.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.projects.findIndex(project => project.id === action.payload.id);
        if (index !== -1) {
          state.projects[index] = action.payload;
        }
        if (state.currentProject?.id === action.payload.id) {
          state.currentProject = action.payload;
        }
        state.error = null;
      })
      .addCase(updateProject.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.error || 'Failed to update project';
      })
      
      // Add environment
      .addCase(addEnvironment.pending, (state) => {
        state.environmentLoading = true;
        state.error = null;
      })
      .addCase(addEnvironment.fulfilled, (state, action) => {
        state.environmentLoading = false;
        const { projectId, environment } = action.payload;
        
        // Update current project if it matches
        if (state.currentProject?.id === projectId) {
          state.currentProject.environments.push(environment);
        }
        
        // Update project in projects list
        const projectIndex = state.projects.findIndex(p => p.id === projectId);
        if (projectIndex !== -1) {
          state.projects[projectIndex].environments.push(environment);
        }
        
        state.error = null;
      })
      .addCase(addEnvironment.rejected, (state, action) => {
        state.environmentLoading = false;
        state.error = action.payload?.error || 'Failed to add environment';
      });
  },
});

export const { clearError, setCurrentProject, clearCurrentProject, clearProjects } = projectSlice.actions;
export default projectSlice.reducer;