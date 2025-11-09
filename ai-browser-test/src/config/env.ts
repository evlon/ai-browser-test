import { Config, ConfigValidationError } from '@/types/common';

/**
 * 配置管理器 - 纯业务逻辑层，不处理持久化
 * 持久化由 Pinia Store 负责
 */
export class ConfigManager {
  private static instance: ConfigManager;
  private config: Config;

  private constructor() {
    this.config = this.getDefaultConfig();
  }

  public static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager();
    }
    return ConfigManager.instance;
  }

  validate(config: Config): void {
    // 验证AI提供商
    if (!config.ai.provider || !['deepseek', 'minimax'].includes(config.ai.provider)) {
      throw new ConfigValidationError('无效的AI提供商配置', 'ai.provider');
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

  getConfig(): Config {
    return this.config;
  }

  updateConfig(updates: Partial<Config>): void {
    // 合并更新
    this.config = { ...this.config, ...updates };
    
    // 验证配置
    this.validate(this.config);
    
    console.log('[config] 配置已更新');
  }

  updateAIConfig(aiConfig: Partial<Config['ai']>): void {
    this.updateConfig({
      ai: { ...this.getConfig().ai, ...aiConfig }
    });
  }

  updateMCPConfig(mcpConfig: Partial<Config['mcp']>): void {
    this.updateConfig({
      mcp: { ...this.getConfig().mcp, ...mcpConfig }
    });
  }

  updateBrowserConfig(browserConfig: Partial<Config['browser']>): void {
    this.updateConfig({
      browser: { ...this.getConfig().browser, ...browserConfig }
    });
  }

  getDefaultConfig(): Config {
    return {
      app: {
        name: 'AI驱动浏览器测试平台',
        version: '1.0.0',
        env: 'development',
      },
      ai: {
        provider: 'deepseek',
        apiKey: '',
        timeout: 10000,
        retryAttempts: 3,
      },
      mcp: {
        serverUrl: 'ws://localhost:8931',
        timeout: 30000,
        retryAttempts: 3,
        connectionType: 'ws',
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
    const providerMapping = {
      deepseek: {
        endpoint: 'https://api.deepseek.com',
        model: 'deepseek-chat',
      },
      minimax: {
        endpoint: 'https://api.minimax.chat',
        model: 'abab6.5s-chat',
      }
    };

    const mapping = providerMapping[provider];
    return {
      name: provider,
      endpoint: mapping.endpoint,
      apiKey: this.getConfig().ai.apiKey,
      model: mapping.model,
      timeout: this.getConfig().ai.timeout,
      retryAttempts: this.getConfig().ai.retryAttempts,
    };
  }

  getCurrentProviderConfig() {
    return this.getAIConfig();
  }

  getMCPConfig() {
    return this.getConfig().mcp;
  }

  getBrowserConfig() {
    return this.getConfig().browser;
  }

  reset(): void {
    this.config = this.getDefaultConfig();
    console.log('[config] 配置已重置为默认值');
  }
}

// 导出单例实例
export const configManager = ConfigManager.getInstance();
