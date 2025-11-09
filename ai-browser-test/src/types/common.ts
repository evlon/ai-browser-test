// 基础类型定义
export interface AppConfig {
  name: string;
  version: string;
  env: string;
}

export interface AIConfig {
  provider: 'deepseek' | 'minimax';
  endpoints: {
    deepseek: string;
    minimax: string;
  };
  keys: {
    deepseek: string;
    minimax: string;
  };
  timeout: number;
  retryAttempts: number;
}

export interface MCPConfig {
  serverUrl: string;
  timeout: number;
  retryAttempts: number;
  connectionType: 'ws' | 'wss';
}

export interface BrowserConfig {
  type: 'chromium' | 'firefox' | 'webkit';
  headless: boolean;
  timeout: number;
  viewport: {
    width: number;
    height: number;
  };
}

export interface StorageConfig {
  type: 'localStorage' | 'sessionStorage';
  maxSize: number;
  ttl: number;
}

export interface LoggingConfig {
  level: 'error' | 'warn' | 'info' | 'debug';
  enableDevTools: boolean;
  logToConsole: boolean;
  logToFile: boolean;
}

export interface SecurityConfig {
  apiBaseUrl: string;
  corsOrigin: string;
  enableCSRF: boolean;
}

export interface PerformanceConfig {
  requestTimeout: number;
  cacheTTL: number;
  maxConcurrentRequests: number;
}

export interface DebugConfig {
  debugMode: boolean;
  mockAPI: boolean;
  showPerformance: boolean;
}

// 完整配置接口
export interface Config {
  app: AppConfig;
  ai: AIConfig;
  mcp: MCPConfig;
  browser: BrowserConfig;
  storage: StorageConfig;
  logging: LoggingConfig;
  security: SecurityConfig;
  performance: PerformanceConfig;
  debug: DebugConfig;
}

// 配置验证错误
export class ConfigValidationError extends Error {
  constructor(message: string, public field?: string) {
    super(message);
    this.name = 'ConfigValidationError';
  }
}

// 配置加载器接口
export interface ConfigLoader {
  load(): Promise<Config>;
  validate(config: Config): void;
}
