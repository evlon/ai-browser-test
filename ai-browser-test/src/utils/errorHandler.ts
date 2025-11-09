import { logger } from './logger';

export interface ErrorInfo {
  message: string;
  code?: string;
  stack?: string;
  timestamp: Date;
  context?: string;
  userId?: string;
  url?: string;
  userAgent?: string;
}

export interface ErrorHandlerConfig {
  maxRetries: number;
  retryDelay: number;
  enableNotifications: boolean;
  enableReporting: boolean;
  reportEndpoint?: string;
}

export interface RetryOptions {
  maxAttempts?: number;
  delay?: number;
  shouldRetry?: (error: Error) => boolean;
}

export class AppError extends Error {
  constructor(
    message: string,
    public code?: string,
    public context?: string,
    public originalError?: Error
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class ConfigurationError extends AppError {
  constructor(message: string, field?: string) {
    super(message, 'CONFIG_ERROR', 'config', undefined);
    this.field = field;
  }
  field?: string;
}

export class NetworkError extends AppError {
  constructor(message: string, public statusCode?: number, url?: string) {
    super(message, 'NETWORK_ERROR', 'network', undefined);
    this.url = url;
  }
  url?: string;
}

export class ValidationError extends AppError {
  constructor(message: string, field?: string) {
    super(message, 'VALIDATION_ERROR', 'validation', undefined);
    this.field = field;
  }
  field?: string;
}

export class MCPError extends AppError {
  constructor(message: string, public operation?: string) {
    super(message, 'MCP_ERROR', 'mcp', undefined);
  }
}

export class AIError extends AppError {
  constructor(message: string, public provider?: string) {
    super(message, 'AI_ERROR', 'ai', undefined);
  }
}

export class ErrorHandler {
  private config: ErrorHandlerConfig;
  private retryCounts = new Map<string, number>();

  constructor(config: ErrorHandlerConfig) {
    this.config = config;
  }

  handle(error: Error, context?: string): void {
    const errorInfo = this.createErrorInfo(error, context);
    
    // 记录错误
    this.logError(errorInfo);
    
    // 处理不同类型的错误
    this.handleByType(error, context);
    
    // 发送错误报告（如果启用）
    if (this.config.enableReporting) {
      this.reportError(errorInfo);
    }
  }

  async retry<T>(
    operation: () => Promise<T>,
    options: RetryOptions = {},
    context?: string
  ): Promise<T> {
    const maxAttempts = options.maxAttempts || this.config.maxRetries;
    const delay = options.delay || this.config.retryDelay;
    const shouldRetry = options.shouldRetry || this.defaultShouldRetry;
    const operationId = this.generateOperationId(context);

    let lastError: Error;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const result = await operation();
        this.retryCounts.delete(operationId);
        return result;
      } catch (error) {
        lastError = error;
        
        if (!shouldRetry(error as Error) || attempt === maxAttempts) {
          break;
        }

        const currentCount = this.retryCounts.get(operationId) || 0;
        this.retryCounts.set(operationId, currentCount + 1);

        logger.warn(`重试操作失败，尝试 ${attempt}/${maxAttempts}`, {
          error: (error as Error).message,
          attempt,
          context
        });

        // 等待后重试
        await this.sleep(delay * attempt);
      }
    }

    // 所有重试都失败了
    this.retryCounts.delete(operationId);
    throw lastError;
  }

  private createErrorInfo(error: Error, context?: string): ErrorInfo {
    return {
      message: error.message,
      code: (error as any).code,
      stack: error.stack,
      timestamp: new Date(),
      context,
      url: window.location.href,
      userAgent: navigator.userAgent,
    };
  }

  private logError(errorInfo: ErrorInfo): void {
    switch (errorInfo.message.toLowerCase()) {
      case 'config_error':
        logger.error('配置错误', errorInfo, errorInfo.context);
        break;
      case 'network_error':
        logger.error('网络错误', errorInfo, errorInfo.context);
        break;
      case 'validation_error':
        logger.warn('验证错误', errorInfo, errorInfo.context);
        break;
      case 'mcp_error':
        logger.error('MCP错误', errorInfo, errorInfo.context);
        break;
      case 'ai_error':
        logger.error('AI服务错误', errorInfo, errorInfo.context);
        break;
      default:
        logger.error('应用错误', errorInfo, errorInfo.context);
    }
  }

  private handleByType(error: Error, context?: string): void {
    if (error instanceof ConfigurationError) {
      this.handleConfigurationError(error);
    } else if (error instanceof NetworkError) {
      this.handleNetworkError(error);
    } else if (error instanceof ValidationError) {
      this.handleValidationError(error);
    } else if (error instanceof MCPError) {
      this.handleMCPError(error);
    } else if (error instanceof AIError) {
      this.handleAIError(error);
    }
  }

  private handleConfigurationError(error: ConfigurationError): void {
    // 配置错误通常比较严重，可能需要用户干预
    if (this.config.enableNotifications) {
      this.showNotification('配置错误', error.message, 'error');
    }
  }

  private handleNetworkError(error: NetworkError): void {
    // 网络错误可以重试，通常是临时的
    if (this.config.enableNotifications) {
      this.showNotification('网络错误', `请求失败: ${error.message}`, 'warning');
    }
  }

  private handleValidationError(error: ValidationError): void {
    // 验证错误通常由用户输入引起，显示友好提示
    if (this.config.enableNotifications) {
      this.showNotification('输入错误', error.message, 'warning');
    }
  }

  private handleMCPError(error: MCPError): void {
    // MCP错误可能需要重新连接
    logger.error('MCP服务错误', { operation: error.operation }, 'mcp');
  }

  private handleAIError(error: AIError): void {
    // AI错误可能是API限制或服务问题
    logger.error('AI服务错误', { provider: error.provider }, 'ai');
  }

  private showNotification(title: string, message: string, type: 'info' | 'warning' | 'error'): void {
    // 这里可以集成通知系统
    console[type === 'error' ? 'error' : type === 'warning' ? 'warn' : 'info'](
      `[通知] ${title}: ${message}`
    );
  }

  private async reportError(errorInfo: ErrorInfo): Promise<void> {
    try {
      if (this.config.reportEndpoint) {
        await fetch(this.config.reportEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(errorInfo),
        });
      }
    } catch (reportingError) {
      logger.error('错误报告失败', { originalError: errorInfo.message }, 'error-reporting');
    }
  }

  private defaultShouldRetry(error: Error): boolean {
    // 不重试的类型：ValidationError, ConfigurationError
    if (error instanceof ValidationError || error instanceof ConfigurationError) {
      return false;
    }
    
    // 网络错误通常可以重试
    if (error instanceof NetworkError) {
      return true;
    }
    
    // 其他错误类型默认重试
    return true;
  }

  private generateOperationId(context?: string): string {
    return `${context || 'unknown'}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // 清理方法
  clearRetries(): void {
    this.retryCounts.clear();
  }

  getRetryCounts(): Map<string, number> {
    return new Map(this.retryCounts);
  }
}

// 导出默认错误处理器
export const errorHandler = new ErrorHandler({
  maxRetries: 3,
  retryDelay: 1000,
  enableNotifications: true,
  enableReporting: false,
});
