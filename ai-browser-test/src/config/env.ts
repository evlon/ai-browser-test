import { Config, ConfigLoader, ConfigValidationError } from '@/types/common';

/**
 * 环境变量配置加载器
 */
export class EnvConfigLoader implements ConfigLoader {
  async load(): Promise<Config> {
    return this.loadSync();
  }

  loadSync() : Config {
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
        serverUrl: this.getEnvVar('VITE_MCP_SERVER_URL', 'http://localhost:8931/mcp'),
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
    // 开发环境下放宽验证，允许应用在没有完整配置的情况下启动
    const isDevelopment = config.app.env === 'development';
    
    // 验证AI提供商
    if (!config.ai.provider || !['deepseek', 'minimax'].includes(config.ai.provider)) {
      throw new ConfigValidationError('无效的AI提供商配置', 'ai.provider');
    }

    // 开发环境下不强制验证API密钥，允许用户后续在界面中配置
    if (!isDevelopment) {
      if (config.ai.provider === 'deepseek' && !config.ai.keys.deepseek) {
        throw new ConfigValidationError('缺少Deepseek API密钥', 'ai.keys.deepseek');
      }

      if (config.ai.provider === 'minimax' && !config.ai.keys.minimax) {
        throw new ConfigValidationError('缺少MiniMax API密钥', 'ai.keys.minimax');
      }
    }

    // 验证MCP配置
    if (!config.mcp.serverUrl) {
      throw new ConfigValidationError('MCP服务器URL不能为空', 'mcp.serverUrl');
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
    // 安全地获取环境变量，避免在非模块环境中使用 import.meta
    try {
      // 在 Vite 环境中使用 import.meta.env
      // 使用不同的变量名避免语法冲突
      const metaImport = (globalThis as any).import;
      if (typeof metaImport !== 'undefined' && metaImport.meta && metaImport.meta.env) {
        return metaImport.meta.env[key] || defaultValue;
      }
    } catch (error) {
      // 如果 import.meta 不可用，使用默认值
      console.warn(`无法访问 import.meta.env，使用默认值: ${key}`);
    }
    
    // 尝试从 window 对象获取环境变量（适用于开发环境）
    if (typeof window !== 'undefined' && (window as any).__ENV__) {
      return (window as any).__ENV__[key] || defaultValue;
    }
    
    return defaultValue;
  }

  private getNumberEnvVar(key: string, defaultValue: number): number {
    const value = this.getEnvVar(key, '');
    const numValue = parseInt(value, 10);
    return isNaN(numValue) ? defaultValue : numValue;
  }

  private getBooleanEnvVar(key: string, defaultValue: boolean): boolean {
    const value = this.getEnvVar(key, '');
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true';
    }
    if (typeof value === 'boolean') {
      return value;
    }
    return defaultValue;
  }

  private getConnectionType(): 'http' | 'https' | 'ws' | 'wss' {
    const serverUrl = this.getEnvVar('VITE_MCP_SERVER_URL', 'http://localhost:8931/mcp');
    if (serverUrl.startsWith('https://')) return 'https';
    if (serverUrl.startsWith('wss://')) return 'wss';
    if (serverUrl.startsWith('ws://')) return 'ws';
    return 'http';
  }
}

/**
 * 配置管理器单例
 */
export class ConfigManager {
  private static instance: ConfigManager;
  private config: Config | null = null;
  private loader: EnvConfigLoader;
  private isInitialized = false;

  private constructor() {
    this.loader = new EnvConfigLoader();
    this.initialize();
  }

  public static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager();
    }
    return ConfigManager.instance;
  }

  private initialize(): Config {
    if (this.isInitialized) {
      return this.config!;
    }

    try {
      this.config = this.loader.loadSync();
      this.isInitialized = true;
      console.log('[config] 配置管理器初始化成功');
      return this.config;
    } catch (error) {
      // 开发环境下允许配置初始化失败，使用硬编码的默认配置继续运行
      if (this.loader instanceof EnvConfigLoader) {
        console.warn('[config] 配置初始化失败，使用默认配置继续运行:', error instanceof Error ? error.message : '未知错误');
        
        // 使用硬编码的默认配置，避免再次调用可能失败的 loader.load()      
        
        this.config = this.getDefaultConfig();
        this.isInitialized = true;
        return this.config;
      }
      throw new ConfigValidationError(`配置初始化失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }

  getConfig(): Config {
    if (!this.isInitialized || !this.config) {
      // 如果配置未初始化，返回一个安全的默认配置
      return this.initialize();
    }
    return this.config;
  }

  getDefaultConfig(): Config {
      const defaultConfig: Config = {
        app: {
          name: 'AI驱动浏览器测试平台',
          version: '1.0.0',
          env: 'development',
        },
        ai: {
          provider: 'deepseek',
          endpoints: {
            deepseek: 'https://api.deepseek.com',
            minimax: 'https://api.minimax.chat',
          },
          keys: {
            deepseek: '',
            minimax: '',
          },
          timeout: 10000,
          retryAttempts: 3,
        },
        mcp: {
          serverUrl: 'http://localhost:8931/mcp',
          timeout: 30000,
          retryAttempts: 3,
          connectionType: 'http',
        },
        browser: {
          type: 'chromium',
          headless: true,
          timeout: 30000,
          viewport: {
            width: 1920,
            height: 1080,
          },
        },
        storage: {
          type: 'localStorage',
          maxSize: 50,
          ttl: 300000,
        },
        logging: {
          level: 'info',
          enableDevTools: false,
          logToConsole: true,
          logToFile: false,
        },
        security: {
          apiBaseUrl: '',
          corsOrigin: '*',
          enableCSRF: true,
        },
        performance: {
          requestTimeout: 10000,
          cacheTTL: 300000,
          maxConcurrentRequests: 5,
        },
        debug: {
          debugMode: false,
          mockAPI: false,
          showPerformance: false,
        },
      };
      console.warn('配置未初始化，返回默认配置');
      return defaultConfig;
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
