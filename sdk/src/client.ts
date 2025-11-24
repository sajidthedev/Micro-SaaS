import { io, Socket } from 'socket.io-client';
import {
  FeatureFlagConfig,
  FeatureFlagValue,
  EvaluationContext,
  FlagCache,
  EventHandlers,
} from './types';

export class FeatureFlagClient {
  private config: FeatureFlagConfig;
  private cache: FlagCache = {};
  private socket: Socket | null = null;
  private eventHandlers: Partial<EventHandlers> = {};
  private context: EvaluationContext = {};

  constructor(config: FeatureFlagConfig) {
    this.config = {
      enableRealTime: true,
      cacheTimeout: 5 * 60 * 1000, // 5 minutes
      ...config,
    };

    if (this.config.enableRealTime && this.config.socketUrl) {
      this.initializeSocket();
    }
  }

  /**
   * Initialize Socket.IO connection for real-time updates
   */
  private initializeSocket(): void {
    if (!this.config.socketUrl) return;

    this.socket = io(this.config.socketUrl, {
      transports: ['websocket', 'polling'],
      timeout: 20000,
    });

    this.socket.on('connect', () => {
      console.log('Feature Flag SDK: Connected to real-time updates');
      this.eventHandlers.connected?.();
      
      // Authenticate with API key
      this.socket?.emit('authenticate', { token: this.config.apiKey });
    });

    this.socket.on('disconnect', () => {
      console.log('Feature Flag SDK: Disconnected from real-time updates');
      this.eventHandlers.disconnected?.();
    });

    this.socket.on('featureFlag:updated', (data: any) => {
      const { flagId, environment, enabled, value } = data;
      
      if (environment === this.config.environment) {
        const flagValue: FeatureFlagValue = {
          enabled,
          value,
          reason: 'real-time-update',
        };

        // Update cache
        this.updateCache(flagId, flagValue);
        
        // Notify listeners
        this.eventHandlers.flagUpdate?.(flagId, flagValue);
        this.config.onFlagUpdate?.(flagId, value);
      }
    });

    this.socket.on('error', (error: any) => {
      console.error('Feature Flag SDK: Socket error:', error);
      this.eventHandlers.error?.(new Error(error.message || 'Socket error'));
      this.config.onError?.(new Error(error.message || 'Socket error'));
    });
  }

  /**
   * Set evaluation context for all flag evaluations
   */
  setContext(context: EvaluationContext): void {
    this.context = { ...this.context, ...context };
  }

  /**
   * Update evaluation context
   */
  updateContext(updates: Partial<EvaluationContext>): void {
    this.context = { ...this.context, ...updates };
  }

  /**
   * Get a feature flag value
   */
  async getFlag(key: string, defaultValue?: any): Promise<any> {
    try {
      const flagValue = await this.evaluateFlag(key);
      
      if (flagValue.enabled) {
        return flagValue.value !== undefined ? flagValue.value : defaultValue;
      }
      
      return defaultValue;
    } catch (error) {
      console.error(`Feature Flag SDK: Error getting flag "${key}":`, error);
      this.config.onError?.(error as Error);
      
      // Return fallback value
      if (this.config.fallbackValues?.[key] !== undefined) {
        return this.config.fallbackValues[key];
      }
      
      return defaultValue;
    }
  }

  /**
   * Check if a feature flag is enabled
   */
  async isEnabled(key: string): Promise<boolean> {
    try {
      const flagValue = await this.evaluateFlag(key);
      return flagValue.enabled;
    } catch (error) {
      console.error(`Feature Flag SDK: Error checking flag "${key}":`, error);
      this.config.onError?.(error as Error);
      return false;
    }
  }

  /**
   * Get multiple flags at once
   */
  async getFlags(keys: string[]): Promise<Record<string, any>> {
    const results: Record<string, any> = {};
    
    try {
      const flags = await this.evaluateFlags(keys);
      
      for (const [key, flagValue] of Object.entries(flags)) {
        if (flagValue.enabled) {
          results[key] = flagValue.value;
        } else if (this.config.fallbackValues?.[key] !== undefined) {
          results[key] = this.config.fallbackValues[key];
        }
      }
      
      return results;
    } catch (error) {
      console.error('Feature Flag SDK: Error getting multiple flags:', error);
      this.config.onError?.(error as Error);
      
      // Return fallback values
      for (const key of keys) {
        if (this.config.fallbackValues?.[key] !== undefined) {
          results[key] = this.config.fallbackValues[key];
        }
      }
      
      return results;
    }
  }

  /**
   * Evaluate a single flag
   */
  private async evaluateFlag(key: string): Promise<FeatureFlagValue> {
    // Check cache first
    const cached = this.getCachedFlag(key);
    if (cached) {
      return cached;
    }

    // Fetch from API
    const response = await this.fetchFromAPI(`/feature-flags/evaluate`, {
      environment: this.config.environment,
      key,
      ...this.context,
    });

    const flagValue = response.flags[key];
    if (!flagValue) {
      throw new Error(`Flag "${key}" not found`);
    }

    // Cache the result
    this.updateCache(key, flagValue);
    
    return flagValue;
  }

  /**
   * Evaluate multiple flags
   */
  private async evaluateFlags(keys?: string[]): Promise<Record<string, FeatureFlagValue>> {
    const params: any = {
      environment: this.config.environment,
      ...this.context,
    };

    if (keys && keys.length > 0) {
      // For specific keys, we'd need to make individual requests
      // or modify the API to accept multiple keys
      const results: Record<string, FeatureFlagValue> = {};
      
      for (const key of keys) {
        try {
          results[key] = await this.evaluateFlag(key);
        } catch (error) {
          console.error(`Error evaluating flag "${key}":`, error);
        }
      }
      
      return results;
    }

    // Fetch all flags
    const response = await this.fetchFromAPI('/feature-flags/evaluate', params);
    
    // Cache all results
    for (const [key, flagValue] of Object.entries(response.flags)) {
      this.updateCache(key, flagValue as FeatureFlagValue);
    }
    
    return response.flags;
  }

  /**
   * Get cached flag value if valid
   */
  private getCachedFlag(key: string): FeatureFlagValue | null {
    const cached = this.cache[key];
    if (!cached) return null;

    const now = Date.now();
    if (now - cached.timestamp > cached.ttl) {
      // Cache expired
      delete this.cache[key];
      return null;
    }

    return cached.value;
  }

  /**
   * Update cache with new flag value
   */
  private updateCache(key: string, value: FeatureFlagValue): void {
    this.cache[key] = {
      value,
      timestamp: Date.now(),
      ttl: this.config.cacheTimeout || 5 * 60 * 1000,
    };
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache = {};
  }

  /**
   * Clear cache for specific flag
   */
  clearCacheForFlag(key: string): void {
    delete this.cache[key];
  }

  /**
   * Fetch data from API
   */
  private async fetchFromAPI(endpoint: string, params: Record<string, any> = {}): Promise<any> {
    const url = new URL(endpoint, this.config.apiUrl);
    
    // Add query parameters
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, String(value));
      }
    });

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': this.config.apiKey,
        'User-Agent': 'FeatureFlagSDK/1.0.0',
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Add event listener
   */
  on(event: keyof EventHandlers, handler: EventHandlers[keyof EventHandlers]): void {
    this.eventHandlers[event] = handler as any;
  }

  /**
   * Remove event listener
   */
  off(event: keyof EventHandlers): void {
    delete this.eventHandlers[event];
  }

  /**
   * Disconnect from real-time updates
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  /**
   * Reconnect to real-time updates
   */
  reconnect(): void {
    this.disconnect();
    if (this.config.enableRealTime && this.config.socketUrl) {
      this.initializeSocket();
    }
  }
}

// Factory function for easier instantiation
export function createFeatureFlagClient(config: FeatureFlagConfig): FeatureFlagClient {
  return new FeatureFlagClient(config);
}

// Default export
export default FeatureFlagClient;