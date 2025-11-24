# Feature Flag Manager SDK

A JavaScript/TypeScript SDK for integrating with the Feature Flag Manager service.

## Installation

```bash
npm install @feature-flag-manager/sdk
```

## Quick Start

```javascript
import { createFeatureFlagClient } from '@feature-flag-manager/sdk';

// Initialize the client
const client = createFeatureFlagClient({
  apiUrl: 'https://api.your-feature-flag-service.com/api',
  apiKey: 'your-api-key',
  environment: 'production',
  socketUrl: 'https://api.your-feature-flag-service.com', // Optional for real-time updates
  enableRealTime: true, // Optional, defaults to true
  cacheTimeout: 300000, // Optional, defaults to 5 minutes
  fallbackValues: { // Optional fallback values
    'new-checkout-flow': false,
    'premium-features': false,
  },
});

// Set user context
client.setContext({
  userId: 'user-123',
  email: 'user@example.com',
  plan: 'premium',
});

// Check if a feature is enabled
const isNewCheckoutEnabled = await client.isEnabled('new-checkout-flow');

if (isNewCheckoutEnabled) {
  // Show new checkout flow
}

// Get a feature flag value
const themeColor = await client.getFlag('theme-color', 'blue');

// Get multiple flags at once
const flags = await client.getFlags(['feature-a', 'feature-b', 'feature-c']);
```

## Configuration Options

| Option | Type | Required | Default | Description |
|--------|------|----------|---------|-------------|
| `apiUrl` | string | Yes | - | Base URL of your Feature Flag Manager API |
| `apiKey` | string | Yes | - | API key for authentication |
| `environment` | string | Yes | - | Environment name (e.g., 'development', 'production') |
| `socketUrl` | string | No | - | Socket.IO URL for real-time updates |
| `enableRealTime` | boolean | No | true | Enable real-time flag updates via WebSocket |
| `cacheTimeout` | number | No | 300000 | Cache timeout in milliseconds |
| `fallbackValues` | object | No | {} | Fallback values when flags can't be fetched |
| `onError` | function | No | - | Error callback function |
| `onFlagUpdate` | function | No | - | Flag update callback function |

## Methods

### `setContext(context)`

Set the evaluation context for all flag evaluations.

```javascript
client.setContext({
  userId: 'user-123',
  email: 'user@example.com',
  country: 'US',
  plan: 'premium',
});
```

### `updateContext(updates)`

Update the evaluation context with partial updates.

```javascript
client.updateContext({
  plan: 'enterprise',
});
```

### `isEnabled(flagKey)`

Check if a feature flag is enabled.

```javascript
const isEnabled = await client.isEnabled('new-feature');
```

### `getFlag(flagKey, defaultValue)`

Get a feature flag value with an optional default.

```javascript
const value = await client.getFlag('theme-color', 'blue');
```

### `getFlags(flagKeys)`

Get multiple feature flags at once.

```javascript
const flags = await client.getFlags(['feature-a', 'feature-b']);
// Returns: { 'feature-a': true, 'feature-b': 'variant-1' }
```

## Real-time Updates

The SDK supports real-time updates via WebSocket connections. When enabled, flag changes will be automatically synchronized across all connected clients.

```javascript
// Listen for flag updates
client.on('flagUpdate', (flagKey, newValue) => {
  console.log(`Flag ${flagKey} updated to:`, newValue);
});

// Listen for connection events
client.on('connected', () => {
  console.log('Connected to real-time updates');
});

client.on('disconnected', () => {
  console.log('Disconnected from real-time updates');
});

client.on('error', (error) => {
  console.error('SDK error:', error);
});
```

## Caching

The SDK automatically caches flag values to improve performance and reduce API calls. You can control the cache behavior:

```javascript
// Clear all cached flags
client.clearCache();

// Clear cache for a specific flag
client.clearCacheForFlag('feature-name');
```

## Error Handling

The SDK provides multiple ways to handle errors:

```javascript
// Global error handler
const client = createFeatureFlagClient({
  // ... other config
  onError: (error) => {
    console.error('Feature flag error:', error);
    // Send to error tracking service
  },
  fallbackValues: {
    'critical-feature': false, // Safe default
  },
});

// Per-call error handling
try {
  const value = await client.getFlag('feature-name');
} catch (error) {
  console.error('Failed to get flag:', error);
  // Handle error appropriately
}
```

## React Integration

```jsx
import React, { useState, useEffect } from 'react';
import { createFeatureFlagClient } from '@feature-flag-manager/sdk';

const client = createFeatureFlagClient({
  // ... configuration
});

function MyComponent() {
  const [showNewFeature, setShowNewFeature] = useState(false);

  useEffect(() => {
    // Set user context
    client.setContext({
      userId: 'current-user-id',
    });

    // Get initial flag value
    client.isEnabled('new-feature').then(setShowNewFeature);

    // Listen for real-time updates
    client.on('flagUpdate', (flagKey, value) => {
      if (flagKey === 'new-feature') {
        setShowNewFeature(value.enabled);
      }
    });

    return () => {
      client.off('flagUpdate');
    };
  }, []);

  return (
    <div>
      {showNewFeature ? (
        <NewFeature />
      ) : (
        <OldFeature />
      )}
    </div>
  );
}
```

## Browser Usage

The SDK can be used directly in browsers via CDN:

```html
<script src="https://unpkg.com/@feature-flag-manager/sdk/dist/index.umd.js"></script>
<script>
  const client = FeatureFlagSDK.createFeatureFlagClient({
    apiUrl: 'https://api.your-service.com/api',
    apiKey: 'your-api-key',
    environment: 'production',
  });

  client.isEnabled('new-feature').then(enabled => {
    if (enabled) {
      // Show new feature
    }
  });
</script>
```

## TypeScript Support

The SDK is written in TypeScript and includes full type definitions:

```typescript
import { FeatureFlagClient, FeatureFlagConfig, EvaluationContext } from '@feature-flag-manager/sdk';

const config: FeatureFlagConfig = {
  apiUrl: 'https://api.your-service.com/api',
  apiKey: 'your-api-key',
  environment: 'production',
};

const client = new FeatureFlagClient(config);

const context: EvaluationContext = {
  userId: 'user-123',
  plan: 'premium',
};

client.setContext(context);
```

## Best Practices

1. **Set Context Early**: Set user context as soon as possible after initialization.

2. **Use Fallback Values**: Always provide sensible fallback values for critical features.

3. **Handle Errors Gracefully**: Implement proper error handling to ensure your application continues to work even if the feature flag service is unavailable.

4. **Cache Appropriately**: Use appropriate cache timeouts based on how frequently your flags change.

5. **Monitor Performance**: Monitor the SDK's performance impact and adjust cache settings if needed.

6. **Test Flag Variations**: Test your application with different flag values to ensure all code paths work correctly.

## License

MIT