// @ts-nocheck
import { FeatureFlagClient } from '../src/client';

describe('FeatureFlagClient', () => {
  let client: FeatureFlagClient;

  beforeEach(() => {
    client = new FeatureFlagClient({
      apiUrl: 'http://localhost:3000/api',
      apiKey: 'test-key',
      environment: 'test',
      fallbackValues: {
        'test-flag': false,
      },
    });
  });

  afterEach(() => {
    if (client) {
      client.disconnect();
    }
  });

  test('should initialize with correct config', () => {
    expect(client.config.apiUrl).toBe('http://localhost:3000/api');
    expect(client.config.apiKey).toBe('test-key');
    expect(client.config.environment).toBe('test');
  });

  test('should set and get context', () => {
    const context = { userId: 'test-user', plan: 'premium' };
    client.setContext(context);
    expect(client.getContext()).toEqual(context);
  });

  test('should update context', () => {
    client.setContext({ userId: 'test-user', plan: 'free' });
    client.updateContext({ plan: 'premium' });
    
    const context = client.getContext();
    expect(context.userId).toBe('test-user');
    expect(context.plan).toBe('premium');
  });

  test('should return fallback value for unknown flag', async () => {
    // Mock fetch to return empty response
    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: false,
        status: 404,
        json: () => Promise.resolve({ error: 'Flag not found' }),
      })
    ) as jest.Mock;

    const value = await client.getFlag('test-flag', true);
    expect(value).toBe(false); // Should use fallback from config
  });

  test('should handle cache operations', () => {
    // Set a cached value
    client.cache.set('test-flag', { value: true, timestamp: Date.now() });
    
    // Check if it exists
    expect(client.cache.has('test-flag')).toBe(true);
    
    // Clear specific flag
    client.clearCacheForFlag('test-flag');
    expect(client.cache.has('test-flag')).toBe(false);
  });

  test('should clear all cache', () => {
    client.cache.set('flag1', { value: true, timestamp: Date.now() });
    client.cache.set('flag2', { value: false, timestamp: Date.now() });
    
    expect(client.cache.size).toBe(2);
    
    client.clearCache();
    expect(client.cache.size).toBe(0);
  });
});