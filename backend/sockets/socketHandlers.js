const jwt = require('jsonwebtoken');
const User = require('../models/User');

const socketHandlers = (socket, io) => {
  console.log(`Client connected: ${socket.id}`);

  // Authentication middleware for socket
  socket.on('authenticate', async (data) => {
    try {
      const { token } = data;
      
      if (!token) {
        socket.emit('authentication_error', { error: 'Token required' });
        return;
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).populate('organizations.organizationId');

      if (!user || !user.isActive) {
        socket.emit('authentication_error', { error: 'Invalid token' });
        return;
      }

      socket.userId = user._id.toString();
      socket.user = user;
      socket.emit('authenticated', { 
        userId: user._id,
        message: 'Authentication successful' 
      });

    } catch (error) {
      console.error('Socket authentication error:', error);
      socket.emit('authentication_error', { error: 'Authentication failed' });
    }
  });

  // Join project room for real-time updates
  socket.on('join_project', async (data) => {
    try {
      if (!socket.userId) {
        socket.emit('error', { error: 'Not authenticated' });
        return;
      }

      const { projectId } = data;
      
      if (!projectId) {
        socket.emit('error', { error: 'Project ID required' });
        return;
      }

      // Verify user has access to project
      const Project = require('../models/Project');
      const project = await Project.findById(projectId);

      if (!project) {
        socket.emit('error', { error: 'Project not found' });
        return;
      }

      // Check if user has organization access
      const hasAccess = socket.user.hasOrganizationPermission(project.organization, 'member');
      if (!hasAccess) {
        socket.emit('error', { error: 'No access to this project' });
        return;
      }

      const roomName = `project:${projectId}`;
      socket.join(roomName);
      
      socket.emit('joined_project', { 
        projectId,
        message: `Joined project ${project.name}` 
      });

      console.log(`User ${socket.userId} joined project room: ${roomName}`);

    } catch (error) {
      console.error('Error joining project room:', error);
      socket.emit('error', { error: 'Failed to join project' });
    }
  });

  // Leave project room
  socket.on('leave_project', (data) => {
    const { projectId } = data;
    if (projectId) {
      const roomName = `project:${projectId}`;
      socket.leave(roomName);
      socket.emit('left_project', { projectId });
      console.log(`User ${socket.userId} left project room: ${roomName}`);
    }
  });

  // Join organization room
  socket.on('join_organization', async (data) => {
    try {
      if (!socket.userId) {
        socket.emit('error', { error: 'Not authenticated' });
        return;
      }

      const { organizationId } = data;
      
      if (!organizationId) {
        socket.emit('error', { error: 'Organization ID required' });
        return;
      }

      // Check if user has access to organization
      const hasAccess = socket.user.hasOrganizationPermission(organizationId, 'member');
      if (!hasAccess) {
        socket.emit('error', { error: 'No access to this organization' });
        return;
      }

      const roomName = `organization:${organizationId}`;
      socket.join(roomName);
      
      socket.emit('joined_organization', { 
        organizationId,
        message: 'Joined organization room' 
      });

      console.log(`User ${socket.userId} joined organization room: ${roomName}`);

    } catch (error) {
      console.error('Error joining organization room:', error);
      socket.emit('error', { error: 'Failed to join organization' });
    }
  });

  // Handle real-time feature flag evaluation
  socket.on('evaluate_flags', async (data) => {
    try {
      if (!socket.userId) {
        socket.emit('error', { error: 'Not authenticated' });
        return;
      }

      const { projectId, environment, context = {} } = data;
      
      const FeatureFlag = require('../models/FeatureFlag');
      const Project = require('../models/Project');

      const project = await Project.findById(projectId);
      if (!project) {
        socket.emit('error', { error: 'Project not found' });
        return;
      }

      // Check access
      const hasAccess = socket.user.hasOrganizationPermission(project.organization, 'member');
      if (!hasAccess) {
        socket.emit('error', { error: 'No access to this project' });
        return;
      }

      const flags = await FeatureFlag.find({
        project: projectId,
        status: 'active'
      });

      const evaluatedFlags = {};
      for (const flag of flags) {
        evaluatedFlags[flag.key] = flag.evaluate(environment, context);
      }

      socket.emit('flags_evaluated', {
        projectId,
        environment,
        flags: evaluatedFlags,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error evaluating flags:', error);
      socket.emit('error', { error: 'Failed to evaluate flags' });
    }
  });

  // Handle client ping for connection health
  socket.on('ping', () => {
    socket.emit('pong', { timestamp: Date.now() });
  });

  // Handle disconnect
  socket.on('disconnect', (reason) => {
    console.log(`Client disconnected: ${socket.id}, reason: ${reason}`);
  });

  // Handle connection errors
  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error);
  });
};

module.exports = socketHandlers;