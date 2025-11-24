import { io } from 'socket.io-client';
import { store } from '../store/store';
import { setConnectionStatus, addNotification } from '../store/slices/uiSlice';
import { updateFlagFromSocket, addFlagFromSocket } from '../store/slices/featureFlagSlice';
import toast from 'react-hot-toast';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
  }

  connect() {
    if (this.socket?.connected) {
      return;
    }

    const socketUrl = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';
    
    this.socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      timeout: 20000,
      forceNew: true,
    });

    this.setupEventListeners();
    store.dispatch(setConnectionStatus('connecting'));
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      store.dispatch(setConnectionStatus('disconnected'));
    }
  }

  setupEventListeners() {
    if (!this.socket) return;

    // Connection events
    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket.id);
      this.isConnected = true;
      this.reconnectAttempts = 0;
      store.dispatch(setConnectionStatus('connected'));
      
      // Authenticate socket connection
      const token = localStorage.getItem('access_token');
      if (token) {
        this.socket.emit('authenticate', { token });
      }
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      this.isConnected = false;
      store.dispatch(setConnectionStatus('disconnected'));
      
      // Don't auto-reconnect if disconnected by server or client
      if (reason === 'io server disconnect' || reason === 'io client disconnect') {
        return;
      }
      
      this.handleReconnect();
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      store.dispatch(setConnectionStatus('disconnected'));
      this.handleReconnect();
    });

    // Authentication events
    this.socket.on('authenticated', (data) => {
      console.log('Socket authenticated:', data);
      toast.success('Connected to real-time updates');
    });

    this.socket.on('authentication_error', (data) => {
      console.error('Socket authentication error:', data);
      toast.error('Failed to authenticate real-time connection');
    });

    // Real-time feature flag events
    this.socket.on('featureFlag:updated', (data) => {
      console.log('Feature flag updated:', data);
      store.dispatch(updateFlagFromSocket(data));
      
      store.dispatch(addNotification({
        type: 'info',
        message: `Feature flag updated by ${data.user.name}`,
        title: 'Flag Updated',
        data: {
          flagId: data.flagId,
          environment: data.environment,
          enabled: data.enabled
        }
      }));
    });

    this.socket.on('featureFlag:created', (data) => {
      console.log('Feature flag created:', data);
      store.dispatch(addFlagFromSocket(data));
      
      store.dispatch(addNotification({
        type: 'success',
        message: `New feature flag "${data.featureFlag.name}" created by ${data.user.name}`,
        title: 'Flag Created',
        data: {
          flagId: data.featureFlag.id,
          flagName: data.featureFlag.name
        }
      }));
    });

    this.socket.on('featureFlag:ruleAdded', (data) => {
      console.log('Feature flag rule added:', data);
      
      store.dispatch(addNotification({
        type: 'info',
        message: `Rule "${data.rule.name}" added by ${data.user.name}`,
        title: 'Rule Added',
        data: {
          flagId: data.flagId,
          environment: data.environment,
          ruleName: data.rule.name
        }
      }));
    });

    // Project room events
    this.socket.on('joined_project', (data) => {
      console.log('Joined project room:', data);
    });

    this.socket.on('left_project', (data) => {
      console.log('Left project room:', data);
    });

    this.socket.on('joined_organization', (data) => {
      console.log('Joined organization room:', data);
    });

    // Error handling
    this.socket.on('error', (data) => {
      console.error('Socket error:', data);
      toast.error(data.error || 'Socket error occurred');
    });

    // Ping/pong for connection health
    this.socket.on('pong', (data) => {
      console.log('Pong received:', data);
    });
  }

  handleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('Max reconnection attempts reached');
      store.dispatch(setConnectionStatus('disconnected'));
      toast.error('Lost connection to real-time updates');
      return;
    }

    this.reconnectAttempts++;
    store.dispatch(setConnectionStatus('connecting'));
    
    setTimeout(() => {
      console.log(`Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      this.connect();
    }, this.reconnectDelay * this.reconnectAttempts);
  }

  // Join project room for real-time updates
  joinProject(projectId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('join_project', { projectId });
    }
  }

  // Leave project room
  leaveProject(projectId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('leave_project', { projectId });
    }
  }

  // Join organization room
  joinOrganization(organizationId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('join_organization', { organizationId });
    }
  }

  // Evaluate flags in real-time
  evaluateFlags(projectId, environment, context = {}) {
    if (this.socket && this.isConnected) {
      this.socket.emit('evaluate_flags', { projectId, environment, context });
    }
  }

  // Send ping to check connection health
  ping() {
    if (this.socket && this.isConnected) {
      this.socket.emit('ping');
    }
  }

  // Get connection status
  isSocketConnected() {
    return this.socket?.connected || false;
  }
}

// Create singleton instance
const socketService = new SocketService();

export default socketService;