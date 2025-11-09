import { logger } from '@/utils/logger';
import { MCPError } from '@/utils/errorHandler';
import type { MCPRequest, MCPResponse, MCPConnection } from '@/types/api';

/**
 * MCP服务类 - 负责与MCP服务器通信
 */
export class MCPService {
  private connection: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 3;
  private reconnectDelay = 5000;
  private isConnecting = false;
  private pendingRequests = new Map<string, {
    resolve: (value: any) => void;
    reject: (reason: any) => void;
    timeout: NodeJS.Timeout;
  }>();

  private connectionStatus: MCPConnection = {
    connected: false,
    lastPing: new Date(),
  };

  constructor(private serverUrl: string) {
    // 延迟日志记录，避免在配置初始化前访问配置管理器
    setTimeout(() => {
      try {
        logger.info('初始化MCP服务', { url: this.serverUrl }, 'mcp');
      } catch (error) {
        // 如果配置未初始化，使用console.log作为备用
        console.log(`[MCP] 初始化MCP服务 - URL: ${this.serverUrl}`);
      }
    }, 0);
  }

  /**
   * 连接到MCP服务器
   */
  async connect(): Promise<void> {
    if (this.isConnecting || this.connection?.readyState === WebSocket.OPEN) {
      return;
    }

    this.isConnecting = true;

    return new Promise((resolve, reject) => {
      try {
        logger.info('正在连接MCP服务器', { url: this.serverUrl }, 'mcp');

        this.connection = new WebSocket(this.serverUrl);

        this.connection.onopen = () => {
          logger.info('MCP服务器连接成功', { url: this.serverUrl }, 'mcp');
          this.connectionStatus.connected = true;
          this.connectionStatus.lastPing = new Date();
          this.reconnectAttempts = 0;
          this.isConnecting = false;
          resolve();
        };

        this.connection.onmessage = (event) => {
          try {
            const response: MCPResponse = JSON.parse(event.data);
            this.handleResponse(response);
          } catch (error) {
            logger.error('解析MCP响应失败', { 
              error: (error as Error).message,
              data: event.data 
            }, 'mcp');
          }
        };

        this.connection.onclose = (event) => {
          logger.warn('MCP服务器连接关闭', { 
            code: event.code,
            reason: event.reason,
            wasClean: event.wasClean 
          }, 'mcp');
          
          this.connectionStatus.connected = false;
          this.isConnecting = false;
          
          // 清理待处理请求
          this.pendingRequests.forEach((request, id) => {
            request.reject(new MCPError('连接已关闭', 'connection_closed'));
            clearTimeout(request.timeout);
          });
          this.pendingRequests.clear();

          // 尝试重连
          if (this.reconnectAttempts < this.maxReconnectAttempts) {
            setTimeout(() => {
              this.reconnectAttempts++;
              this.connect().catch(() => {
                // 重连失败，继续重试或最终失败
              });
            }, this.reconnectDelay);
          }
        };

        this.connection.onerror = (error) => {
          logger.error('MCP服务器连接错误', { error }, 'mcp');
          this.isConnecting = false;
          reject(new MCPError('连接失败', 'connection_error'));
        };

        // 设置连接超时
        setTimeout(() => {
          if (this.connection?.readyState !== WebSocket.OPEN) {
            this.connection?.close();
            reject(new MCPError('连接超时', 'connection_timeout'));
          }
        }, 10000);

      } catch (error) {
        this.isConnecting = false;
        reject(new MCPError(`连接失败: ${(error as Error).message}`, 'connection_error'));
      }
    });
  }

  /**
   * 发送请求到MCP服务器
   */
  async request(method: string, params?: any): Promise<any> {
    if (!this.connection || this.connection.readyState !== WebSocket.OPEN) {
      throw new MCPError('MCP服务器未连接', 'not_connected');
    }

    const requestId = this.generateRequestId();
    const request: MCPRequest = {
      id: requestId,
      method,
      params: params || {},
    };

    return new Promise((resolve, reject) => {
      // 设置请求超时
      const timeout = setTimeout(() => {
        this.pendingRequests.delete(requestId);
        reject(new MCPError('请求超时', 'request_timeout'));
      }, 30000);

      this.pendingRequests.set(requestId, {
        resolve,
        reject,
        timeout,
      });

      try {
        this.connection!.send(JSON.stringify(request));
        logger.debug('发送MCP请求', { method, requestId }, 'mcp');
      } catch (error) {
        this.pendingRequests.delete(requestId);
        clearTimeout(timeout);
        reject(new MCPError(`发送请求失败: ${(error as Error).message}`, 'send_error'));
      }
    });
  }

  /**
   * 处理MCP响应
   */
  private handleResponse(response: MCPResponse): void {
    const pendingRequest = this.pendingRequests.get(response.id);
    
    if (!pendingRequest) {
      logger.warn('收到未知请求ID的响应', { id: response.id }, 'mcp');
      return;
    }

    clearTimeout(pendingRequest.timeout);
    this.pendingRequests.delete(response.id);

    if (response.error) {
      pendingRequest.reject(new MCPError(response.error.message || 'MCP服务器返回错误', 'server_error'));
    } else {
      pendingRequest.resolve(response.result);
    }

    logger.debug('收到MCP响应', { id: response.id, hasError: !!response.error }, 'mcp');
  }

  /**
   * 断开连接
   */
  disconnect(): void {
    if (this.connection) {
      this.connection.close();
      this.connection = null;
    }
    
    this.connectionStatus.connected = false;
    this.pendingRequests.clear();
    
    logger.info('MCP服务已断开连接', 'mcp');
  }

  /**
   * 获取连接状态
   */
  getConnectionStatus(): MCPConnection {
    return { ...this.connectionStatus };
  }

  /**
   * 检查是否已连接
   */
  isConnected(): boolean {
    return this.connectionStatus.connected;
  }

  /**
   * 生成唯一请求ID
   */
  private generateRequestId(): string {
    return `mcp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 测试MCP服务器连接
   */
  async testConnection(): Promise<boolean> {
    try {
      if (!this.isConnected()) {
        await this.connect();
      }

      // 发送ping请求测试连接
      const result = await this.request('ping');
      return result === 'pong' || result.success === true;
    } catch (error) {
      logger.error('MCP连接测试失败', { error: (error as Error).message }, 'mcp');
      return false;
    }
  }

  /**
   * 执行浏览器操作
   */
  async executeBrowserAction(action: string, params: any): Promise<any> {
    return this.request('browser_action', {
      action,
      ...params,
    });
  }

  /**
   * 获取浏览器信息
   */
  async getBrowserInfo(): Promise<any> {
    return this.request('get_browser_info');
  }

  /**
   * 导航到URL
   */
  async navigateTo(url: string): Promise<any> {
    return this.executeBrowserAction('navigate', { url });
  }

  /**
   * 执行脚本
   */
  async executeScript(script: string): Promise<any> {
    return this.executeBrowserAction('execute_script', { script });
  }

  /**
   * 截图
   */
  async takeScreenshot(): Promise<string> {
    return this.executeBrowserAction('screenshot', {});
  }
}

// MCP服务单例实例
let mcpServiceInstance: MCPService | null = null;

// MCP服务单例工厂函数
export const getMCPService = (serverUrl?: string): MCPService => {
  if (!mcpServiceInstance) {
    // 如果没有提供serverUrl，使用默认值
    const url = serverUrl || 'ws://localhost:8931';
    mcpServiceInstance = new MCPService(url);
  }
  return mcpServiceInstance;
};

// 兼容性导出（保持原有接口）
export const mcpService = getMCPService();