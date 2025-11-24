import React, { useState, useEffect, useCallback } from 'react';
import { createFeatureFlagClient } from '@feature-flag-manager/sdk';

const DEMO_FLAGS = [
  'new-checkout-flow',
  'dark-theme',
  'premium-features',
  'beta-testing',
  'maintenance-mode',
  'social-login',
  'advanced-analytics',
  'mobile-app-promo'
];

function App() {
  const [client, setClient] = useState(null);
  const [connected, setConnected] = useState(false);
  const [flags, setFlags] = useState({});
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  const [userContext, setUserContext] = useState({
    userId: 'react-user-123',
    email: 'react@example.com',
    plan: 'premium',
    country: 'US'
  });

  // Add log entry
  const addLog = useCallback((message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    const newLog = {
      id: Date.now(),
      timestamp,
      message,
      type
    };
    setLogs(prev => [...prev.slice(-49), newLog]); // Keep last 50 logs
  }, []);

  // Initialize SDK
  useEffect(() => {
    const initializeSDK = () => {
      addLog('Initializing Feature Flag SDK...', 'info');

      const sdkClient = createFeatureFlagClient({
        apiUrl: 'http://localhost:5000/api',
        apiKey: 'demo-api-key',
        environment: 'development',
        socketUrl: 'http://localhost:5000',
        enableRealTime: true,
        cacheTimeout: 60000,
        fallbackValues: {
          'new-checkout-flow': false,
          'dark-theme': false,
          'premium-features': false,
          'beta-testing': false,
          'maintenance-mode': false,
          'social-login': true,
          'advanced-analytics': false,
          'mobile-app-promo': true
        },
        onError: (error) => {
          addLog(`SDK Error: ${error.message}`, 'error');
        }
      });

      // Set up event listeners
      sdkClient.on('connected', () => {
        setConnected(true);
        addLog('Connected to real-time updates', 'success');
      });

      sdkClient.on('disconnected', () => {
        setConnected(false);
        addLog('Disconnected from real-time updates', 'info');
      });

      sdkClient.on('flagUpdate', (flagKey, newValue) => {
        addLog(`Real-time update: ${flagKey} = ${JSON.stringify(newValue)}`, 'update');
        refreshFlags(sdkClient);
      });

      sdkClient.on('error', (error) => {
        addLog(`Connection error: ${error.message}`, 'error');
      });

      setClient(sdkClient);
      
      // Set initial context and load flags
      sdkClient.setContext(userContext);
      refreshFlags(sdkClient);
    };

    initializeSDK();

    // Cleanup on unmount
    return () => {
      if (client) {
        client.disconnect();
      }
    };
  }, []); // Empty dependency array for one-time initialization

  // Refresh flags
  const refreshFlags = useCallback(async (sdkClient = client) => {
    if (!sdkClient) return;

    setLoading(true);
    try {
      const flagValues = await sdkClient.getFlags(DEMO_FLAGS);
      setFlags(flagValues);
      addLog('Flags refreshed successfully', 'success');
    } catch (error) {
      addLog(`Failed to refresh flags: ${error.message}`, 'error');
      // Use fallback values
      setFlags(sdkClient.config.fallbackValues || {});
    } finally {
      setLoading(false);
    }
  }, [client, addLog]);

  // Update context
  const updateContext = useCallback(async () => {
    if (!client) return;

    client.setContext(userContext);
    addLog(`Context updated: ${JSON.stringify(userContext)}`, 'info');
    
    // Refresh flags after context change
    setTimeout(() => refreshFlags(), 500);
  }, [client, userContext, refreshFlags, addLog]);

  // Handle context field changes
  const handleContextChange = (field, value) => {
    setUserContext(prev => ({ ...prev, [field]: value }));
  };

  // Clear cache
  const clearCache = () => {
    if (client) {
      client.clearCache();
      addLog('Cache cleared', 'info');
    }
  };

  // Clear logs
  const clearLogs = () => {
    setLogs([]);
  };

  // Connect/Disconnect
  const toggleConnection = () => {
    if (!client) return;
    
    if (connected) {
      client.disconnect();
    } else {
      client.connect();
    }
  };

  return (
    <div className="container">
      <div className="header">
        <h1>🚩 Feature Flag Manager SDK</h1>
        <p>React.js Integration Example</p>
        <div className={`status ${connected ? 'connected' : 'disconnected'}`}>
          {connected ? '🟢 Connected' : '🔴 Disconnected'}
        </div>
      </div>

      <div className="section">
        <h2>👤 User Context</h2>
        <div className="controls">
          <input
            type="text"
            placeholder="User ID"
            value={userContext.userId}
            onChange={(e) => handleContextChange('userId', e.target.value)}
          />
          <input
            type="email"
            placeholder="Email"
            value={userContext.email}
            onChange={(e) => handleContextChange('email', e.target.value)}
          />
          <select
            value={userContext.plan}
            onChange={(e) => handleContextChange('plan', e.target.value)}
          >
            <option value="free">Free Plan</option>
            <option value="premium">Premium Plan</option>
            <option value="enterprise">Enterprise Plan</option>
          </select>
          <input
            type="text"
            placeholder="Country"
            value={userContext.country}
            onChange={(e) => handleContextChange('country', e.target.value)}
          />
          <button onClick={updateContext} disabled={!client}>
            Update Context
          </button>
        </div>
      </div>

      <div className="section">
        <h2>🎛️ Controls</h2>
        <div className="controls">
          <button onClick={toggleConnection} disabled={!client}>
            {connected ? 'Disconnect' : 'Connect'}
          </button>
          <button onClick={() => refreshFlags()} disabled={!client || loading}>
            {loading ? 'Loading...' : 'Refresh Flags'}
          </button>
          <button onClick={clearCache} disabled={!client}>
            Clear Cache
          </button>
        </div>
      </div>

      <div className="section">
        <h2>🚩 Feature Flags</h2>
        <div className="feature-grid">
          {DEMO_FLAGS.map(flagKey => {
            const value = flags[flagKey];
            const isEnabled = typeof value === 'boolean' ? value : !!value;
            
            return (
              <div key={flagKey} className={`feature-card ${isEnabled ? 'enabled' : 'disabled'}`}>
                <h3>{flagKey.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</h3>
                <p><strong>Status:</strong> {isEnabled ? '✅ Enabled' : '❌ Disabled'}</p>
                <p><strong>Value:</strong> {JSON.stringify(value)}</p>
                <p><strong>Type:</strong> {typeof value}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="section">
        <h2>📊 Feature Demonstrations</h2>
        {flags['maintenance-mode'] && (
          <div className="feature-card enabled">
            <h3>🚧 Maintenance Mode</h3>
            <p>The application is currently in maintenance mode. Some features may be unavailable.</p>
          </div>
        )}
        
        {flags['dark-theme'] && (
          <div className="feature-card enabled">
            <h3>🌙 Dark Theme</h3>
            <p>Dark theme is enabled for this user. The UI would switch to dark mode.</p>
          </div>
        )}
        
        {flags['premium-features'] && userContext.plan !== 'free' && (
          <div className="feature-card enabled">
            <h3>⭐ Premium Features</h3>
            <p>Premium features are available for {userContext.plan} users.</p>
          </div>
        )}
        
        {flags['beta-testing'] && (
          <div className="feature-card enabled">
            <h3>🧪 Beta Testing</h3>
            <p>This user has access to beta features and experimental functionality.</p>
          </div>
        )}
        
        {flags['social-login'] && (
          <div className="feature-card enabled">
            <h3>🔐 Social Login</h3>
            <p>Social login options (Google, Facebook, GitHub) are available.</p>
          </div>
        )}
      </div>

      <div className="section">
        <h2>📝 Activity Log</h2>
        <div className="controls">
          <button onClick={clearLogs}>Clear Log</button>
        </div>
        <div className="log">
          {logs.map(log => (
            <div key={log.id} className={`log-entry ${log.type}`}>
              [{log.timestamp}] {log.message}
            </div>
          ))}
          {logs.length === 0 && (
            <div className="log-entry">No logs yet...</div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;