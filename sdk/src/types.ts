export interface FeatureFlagConfig {
  apiUrl: string;
  apiKey: string;
  environment: string;
  socketUrl?: string;
  enableRealTime?: boolean;
  cacheTimeout?: number;
  fallbackValues?: Record<string, any>;
  onError?: (error: Error) => void;
  onFlagUpdate?: (flag: string, value: any) => void;
}

export interface FeatureFlagValue {
  enabled: boolean;
  value: any;
  reason: string;
  rule?: string;
}

export interface EvaluationContext {
  userId?: string;
  sessionId?: string;
  [key: string]: any;
}

export interface FlagCache {
  [key: string]: {
    value: FeatureFlagValue;
    timestamp: number;
    ttl: number;
  };
}

export interface EventHandlers {
  flagUpdate: (flag: string, value: FeatureFlagValue) => void;
  error: (error: Error) => void;
  connected: () => void;
  disconnected: () => void;
}