import { Config, ConfigLoader, ConfigValidationError } from '@/types/common';

/**
 * 环境变量配置加载器
 */
export class EnvConfigLoader implements ConfigLoader {
  async load(): Promise<Config> {
    const config: Config = {
      app: {
        name: this.getEnvVar('APP_NAME', 'AI驱动浏览器测试平台'),
        version: this.getEnvVar('APP_VERSION', '1.0.0'),
        env: this.getEnvVar('NODE_ENV', 'development'),
      },
      ai: {
        provider: this.getEnvVar('VITE_AI_PROVIDER', 'deepseek') as 'deepseek' | 'minimax',
        endpoints: {
          deepseek: this.getEnvVar('VITE_DEEPSEEK_API_URL', 'https://api.deepseek.com'),
          minimax: this.getEnvVar('VITE_MINIMAX_API_URL', 'https://api.minimax.chat'),
        },
        keys: {
          deepseek: this.getEnvVar('VITE_DEEPSEEK_API_KEY', ''),
          minimax: this.getEnvVar('VITE_MINIMAX_API_KEY', ''),
        },
        timeout: this.getNumberEnvVar('VITE_REQUEST_TIMEOUT', 10000),
        retryAttempts: this.getNumberEnvVar('VITE_MAX_CONCURRENT_REQUESTS', 3),
      },
      mcp: {
        serverUrl: this.getEnvVar('VITE_MCP_SERVER_URL', 'ws://localhost:3000'),
        timeout: this.getNumberEnvVar('VITE_MCP_TIMEOUT', 30000),
        retryAttempts: this.getNumberEnvVar('VITE_MCP_RETRY_ATTEMPTS', 3),
        connectionType: this.getConnectionType(),
      },
      browser: {
        type: this.getEnvVar('VITE_BROWSER_TYPE', 'chromium') as 'chromium' | 'firefox' | 'webkit',
        headless: this.getBooleanEnvVar('VITE_BROWSER_HEADLESS', true),
        timeout: this.getNumberEnvVar('VITE_BROWSER_TIMEOUT', 30000),
        viewport: {
          width: this.getNumberEnvVar('VITE_BROWSER_VIEWPORT_WIDTH', 1920),
          height: this.getNumberEnvVar('VITE_BROWSER_VIEWPORT_HEIGHT', 1080),
        },
      },
      storage: {
        type: this.getEnvVar('VITE_STORAGE_TYPE', 'localStorage') as 'localStorage' | 'sessionStorage',
        maxSize: this.getNumberEnvVar('VITE_MAX_STORAGE_SIZE', 50),
        ttl: this.getNumberEnvVar('VITE_CACHE_TTL', 300000),
      },
      logging: {
        level: this.getEnvVar('VITE_LOG_LEVEL', 'info') as 'error' | 'warn' | 'info' | 'debug',
        enableDevTools: this.getBooleanEnvVar('VITE_ENABLE_DEVTOOLS', false),
        logToConsole: this.getBooleanEnvVar('VITE_LOG_TO_CONSOLE', true),
        logToFile: this.getBooleanEnvVar('VITE_LOG_TO_FILE', false),
      },
      security: {
        apiBaseUrl: this.getEnvVar('VITE_API_BASE_URL', ''),
        corsOrigin: this.getEnvVar('VITE_CORS_ORIGIN', '*'),
        enableCSRF: this.getBooleanEnvVar('VITE_ENABLE_CSRF', true),
      },
      performance: {
        requestTimeout: this.getNumberEnvVar('VITE_REQUEST_TIMEOUT', 10000),
        cacheTTL: this.getNumberEnvVar('VITE_CACHE_TTL', 300000),
        maxConcurrentRequests: this.getNumberEnvVar('VITE_MAX_CONCURRENT_REQUESTS', 5),
      },
      debug: {
        debugMode: this.getBooleanEnvVar('VITE_DEBUG_MODE', false),
        mockAPI: this.getBooleanEnvVar('VITE_MOCK_API', false),
        showPerformance: this.getBooleanEnvVar('VITE_SHOW_PERFORMANCE', false),
      },
    };

    this.validate(config);
    return config;
  }

  validate(config: Config): void {
    // 验证AI配置
    if (!config.ai.provider || !['deepseek', 'minimax'].includes(config.ai.provider)) {
      throw new ConfigValidationError('无效的AI提供商配置', 'ai.provider');
    }

    if (config.ai.provider === 'deepseek' && !config.ai.keys.deepseek) {
      throw new ConfigValidationError('缺少Deepseek API密钥', 'ai.keys.deepseek');
    }

    if (config.ai.provider === 'minimax' && !config.ai.keys.minimax) {
      throw new ConfigValidationError('缺少MiniMax API密钥', 'ai.keys.minimax');
    }

    // 验证MCP配置
    if (!config.mcp.serverUrl || !config.mcp.serverUrl.startsWith('ws://') && !config.mcp.serverUrl.startsWith('wss://')) {
      throw new ConfigValidationError('无效的MCP服务器URL', 'mcp.serverUrl');
    }

    // 验证浏览器配置
    if (!config.browser.type || !['chromium', 'firefox', 'webkit'].includes(config.browser.type)) {
      throw new ConfigValidationError('无效的浏览器类型配置', 'browser.type');
    }

    // 验证性能配置
    if (config.performance.requestTimeout <= 0) {
      throw new ConfigValidationError('请求超时时间必须大于0', 'performance.requestTimeout');
    }

    if (config.performance.maxConcurrentRequests <= 0) {
      throw new ConfigValidationError('最大并发请求数必须大于0', 'performance.maxConcurrentRequests');
    }
  }

  private getEnvVar(key: string, defaultValue: string = ''): string {
    return import.meta.env[key] || defaultValue;
  }

  private getNumberEnvVar(key: string, defaultValue: number): number {
    const value = import.meta.env[key];
    const numValue = parseInt(value, 10);
    return isNaN(numValue) ? defaultValue : numValue;
  }

  private getBooleanEnvVar(key: string, defaultValue: boolean): boolean {
    const value = import.meta.env[key];
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    if (typeof value === 'boolean') {
      return value;
    }
    return defaultValue;
  }

  private getConnectionType(): 'ws' | 'wss' {
    const serverUrl = this.getEnvVar('VITE_MCP_SERVER_URL', 'ws://localhost:3000');
    return serverUrl.startsWith('wss://') ? 'wss' : 'ws';
  }
}

/**
 * 配置管理器单例
 */
export class ConfigManager {
  private static instance: ConfigManager;
  private config: Config | null = null;
  private loader: ConfigLoader;
  private isInitialized = false;

  private constructor() {
    this.loader = new EnvConfigLoader();
  }

  public static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager();
    }
    return ConfigManager.instance;
  }

  async initialize(): Promise<Config> {
    if (this.isInitialized) {
      return this.config!;
    }

    try {
      this.config = await this.loader.load();
      this.isInitialized = true;
      return this.config;
    } catch (error) {
      throw new ConfigValidationError(`配置初始化失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }

  getConfig(): Config {
    if (!this.isInitialized || !this.config) {
      throw new Error('配置未初始化，请先调用initialize()方法');
    }
    return this.config;
  }

  get<K extends keyof Config>(key: K): Config[K] {
    return this.getConfig()[key];
  }

  isProduction(): boolean {
    return this.getConfig().app.env === 'production';
  }

  isDevelopment(): boolean {
    return this.getConfig().app.env === 'development';
  }

  isDebugMode(): boolean {
    return this.getConfig().debug.debugMode;
  }

  getAIProvider(): 'deepseek' | 'minimax' {
    return this.getConfig().ai.provider;
  }

  getAIConfig() {
    const provider = this.getAIProvider();
    return {
      endpoint: this.getConfig().ai.endpoints[provider],
      apiKey: this.getConfig().ai.keys[provider],
      timeout: this.getConfig().ai.timeout,
      retryAttempts: this.getConfig().ai.retryAttempts,
    };
  }

  getCurrentProviderConfig() {
    const provider = this.getAIProvider();
    return {
      name: provider,
      endpoint: this.getConfig().ai.endpoints[provider],
      apiKey: this.getConfig().ai.keys[provider],
      timeout: this.getConfig().ai.timeout,
      retryAttempts: this.getConfig().ai.retryAttempts,
    };
  }

  getMCPConfig() {
    return this.getConfig().mcp;
  }

  getBrowserConfig() {
    return this.getConfig().browser;
  }

  reset(): void {
    this.config = null;
    this.isInitialized = false;
  }
}

// 导出单例实例
export const configManager = ConfigManager.getInstance();
