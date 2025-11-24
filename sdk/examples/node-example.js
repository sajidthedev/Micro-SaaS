#!/usr/bin/env node

const { createFeatureFlagClient } = require('../dist/index.js');

async function main() {
  console.log('🚀 Feature Flag Manager SDK - Node.js Example\n');

  // Initialize the client
  const client = createFeatureFlagClient({
    apiUrl: 'http://localhost:5000/api',
    apiKey: 'demo-api-key',
    environment: 'development',
    socketUrl: 'http://localhost:5000',
    enableRealTime: true,
    cacheTimeout: 60000, // 1 minute
    fallbackValues: {
      'new-checkout-flow': false,
      'dark-theme': false,
      'premium-features': false,
      'beta-testing': false,
      'maintenance-mode': false,
      'social-login': true,
    },
    onError: (error) => {
      console.error('🔥 SDK Error:', error.message);
    },
  });

  // Set up event listeners
  client.on('connected', () => {
    console.log('🔗 Connected to real-time updates');
  });

  client.on('disconnected', () => {
    console.log('📡 Disconnected from real-time updates');
  });

  client.on('flagUpdate', (flagKey, newValue) => {
    console.log(`🔄 Flag updated: ${flagKey} =`, newValue);
  });

  // Set user context
  console.log('👤 Setting user context...');
  client.setContext({
    userId: 'node-user-123',
    email: 'node@example.com',
    plan: 'premium',
    environment: 'server',
    version: process.version,
  });

  try {
    // Example 1: Check if a feature is enabled
    console.log('\n📊 Checking individual flags...');
    const isNewCheckoutEnabled = await client.isEnabled('new-checkout-flow');
    console.log(`New checkout flow: ${isNewCheckoutEnabled ? '✅ ENABLED' : '❌ DISABLED'}`);

    const isDarkThemeEnabled = await client.isEnabled('dark-theme');
    console.log(`Dark theme: ${isDarkThemeEnabled ? '✅ ENABLED' : '❌ DISABLED'}`);

    // Example 2: Get a flag value with default
    console.log('\n🎯 Getting flag values...');
    const themeColor = await client.getFlag('theme-color', 'blue');
    console.log(`Theme color: ${themeColor}`);

    const maxConnections = await client.getFlag('max-connections', 100);
    console.log(`Max connections: ${maxConnections}`);

    // Example 3: Get multiple flags at once
    console.log('\n📦 Getting multiple flags...');
    const flags = await client.getFlags([
      'new-checkout-flow',
      'dark-theme',
      'premium-features',
      'beta-testing',
      'maintenance-mode',
      'social-login',
    ]);

    console.log('All flags:');
    Object.entries(flags).forEach(([key, value]) => {
      const status = typeof value === 'boolean' ? (value ? '✅' : '❌') : '🔧';
      console.log(`  ${status} ${key}: ${JSON.stringify(value)}`);
    });

    // Example 4: Context-based evaluation
    console.log('\n🔄 Testing context-based evaluation...');
    
    // Free user
    client.updateContext({ plan: 'free' });
    const premiumForFree = await client.isEnabled('premium-features');
    console.log(`Premium features for free user: ${premiumForFree ? '✅' : '❌'}`);

    // Premium user
    client.updateContext({ plan: 'premium' });
    const premiumForPremium = await client.isEnabled('premium-features');
    console.log(`Premium features for premium user: ${premiumForPremium ? '✅' : '❌'}`);

    // Example 5: Simulate feature-based logic
    console.log('\n🎬 Simulating application logic...');
    
    const maintenanceMode = await client.isEnabled('maintenance-mode');
    if (maintenanceMode) {
      console.log('🚧 Application is in maintenance mode');
      return;
    }

    const betaTesting = await client.isEnabled('beta-testing');
    if (betaTesting) {
      console.log('🧪 Beta features are enabled for this user');
      // Enable beta features
    }

    const socialLogin = await client.isEnabled('social-login');
    if (socialLogin) {
      console.log('🔐 Social login is available');
      // Show social login options
    }

    // Example 6: Cache demonstration
    console.log('\n⚡ Cache demonstration...');
    console.time('First call (network)');
    await client.isEnabled('new-checkout-flow');
    console.timeEnd('First call (network)');

    console.time('Second call (cached)');
    await client.isEnabled('new-checkout-flow');
    console.timeEnd('Second call (cached)');

    // Clear cache and test again
    client.clearCache();
    console.time('After cache clear (network)');
    await client.isEnabled('new-checkout-flow');
    console.timeEnd('After cache clear (network)');

    // Keep the process alive to demonstrate real-time updates
    console.log('\n🔄 Listening for real-time updates (press Ctrl+C to exit)...');
    console.log('💡 Tip: Change flags in the web interface to see real-time updates');

    // Graceful shutdown
    process.on('SIGINT', () => {
      console.log('\n👋 Shutting down gracefully...');
      client.disconnect();
      process.exit(0);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
    
    // Demonstrate fallback behavior
    console.log('\n🛡️  Using fallback values...');
    const fallbackValue = client.config.fallbackValues['new-checkout-flow'];
    console.log(`Fallback for new-checkout-flow: ${fallbackValue}`);
  }
}

// Run the example
main().catch(console.error);