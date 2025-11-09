import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { WebSocketClientTransport } from "@modelcontextprotocol/sdk/client/websocket.js";
import { logger } from '@/utils/logger';
import { MCPError } from '@/utils/errorHandler';
import type { MCPConnection } from '@/types/api';

/**
 * MCP服务类 - 使用@modelcontextprotocol/sdk SDK
 */
export class MCPService {
  private client: Client | null = null;
  private transport: WebSocketClientTransport | StdioClientTransport | null = null;
  private connectionStatus: MCPConnection = {
    connected: false,
    lastPing: new Date(),
    reconnectAttempts: 0,
    maxReconnectAttempts: 3,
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
    if (this.client) {
      return;
    }

    try {
      logger.info('正在连接MCP服务器', { url: this.serverUrl }, 'mcp');

      // 创建WebSocket传输层
      this.transport = new WebSocketClientTransport(this.serverUrl);
      
      // 创建MCP客户端
      this.client = new Client(
        {
          name: "ai-browser-test",
          version: "1.0.0",
        },
        {
          capabilities: {
            tools: {},
            resources: {},
            prompts: {},
          }
        }
      );

      // 连接到服务器
      await this.client.connect(this.transport);

      logger.info('MCP服务器连接成功', { url: this.serverUrl }, 'mcp');
      this.connectionStatus.connected = true;
      this.connectionStatus.lastPing = new Date();

    } catch (error) {
      logger.error('MCP服务器连接失败', { 
        error: (error as Error).message,
        url: this.serverUrl 
      }, 'mcp');
      throw new MCPError(`连接失败: ${(error as Error).message}`, 'connection_error');
    }
  }

  /**
   * 获取可用工具列表
   */
  async listTools(): Promise<any[]> {
    if (!this.client) {
      throw new MCPError('MCP服务器未连接', 'not_connected');
    }

    try {
      const tools = await this.client.listTools();
      logger.debug('获取可用工具列表', { count: tools.tools?.length || 0 }, 'mcp');
      return tools.tools || [];
    } catch (error) {
      logger.error('获取工具列表失败', { error: (error as Error).message }, 'mcp');
      throw new MCPError(`获取工具列表失败: ${(error as Error).message}`, 'list_tools_error');
    }
  }

  /**
   * 调用工具执行任务
   */
  async callTool(toolName: string, arguments_: Record<string, any>): Promise<any> {
    if (!this.client) {
      throw new MCPError('MCP服务器未连接', 'not_connected');
    }

    try {
      logger.debug('调用MCP工具', { toolName, arguments: arguments_ }, 'mcp');
      
      const result = await this.client.callTool({
        name: toolName,
        arguments: arguments_
      });

      logger.debug('MCP工具调用成功', { toolName }, 'mcp');
      return result;
    } catch (error) {
      logger.error('MCP工具调用失败', { 
        toolName,
        error: (error as Error).message 
      }, 'mcp');
      throw new MCPError(`工具调用失败: ${(error as Error).message}`, 'tool_call_error');
    }
  }

  /**
   * 断开连接
   */
  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
    }
    
    if (this.transport) {
      this.transport = null;
    }
    
    this.connectionStatus.connected = false;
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
   * 测试MCP服务器连接
   */
  async testConnection(): Promise<boolean> {
    try {
      if (!this.isConnected()) {
        await this.connect();
      }

      // 通过获取工具列表来测试连接
      await this.listTools();
      return true;
    } catch (error) {
      logger.error('MCP连接测试失败', { error: (error as Error).message }, 'mcp');
      return false;
    }
  }

  /**
   * 执行浏览器操作 - 使用MCP工具
   */
  async executeBrowserAction(action: string, params: any): Promise<any> {
    return this.callTool('browser_action', {
      action,
      ...params,
    });
  }

  /**
   * 获取浏览器信息
   */
  async getBrowserInfo(): Promise<any> {
    return this.callTool('get_browser_info', {});
  }

  /**
   * 导航到URL
   */
  async navigateTo(url: string): Promise<any> {
    return this.callTool('navigate', { url });
  }

  /**
   * 执行脚本
   */
  async executeScript(script: string): Promise<any> {
    return this.callTool('execute_script', { script });
  }

  /**
   * 截图
   */
  async takeScreenshot(): Promise<string> {
    const result = await this.callTool('screenshot', {});
    return result.content?.[0]?.text || result.image || result.data || '';
  }

  /**
   * 获取页面内容
   */
  async getPageContent(): Promise<any> {
    return this.callTool('get_page_content', {});
  }

  /**
   * 点击元素
   */
  async clickElement(selector: string): Promise<any> {
    return this.callTool('click', { selector });
  }

  /**
   * 输入文本
   */
  async typeText(selector: string, text: string): Promise<any> {
    return this.callTool('type', { selector, text });
  }

  /**
   * 等待元素出现
   */
  async waitForElement(selector: string, timeout?: number): Promise<any> {
    return this.callTool('wait_for_element', { selector, timeout });
  }
}

// MCP服务单例实例
let mcpServiceInstance: MCPService | null = null;
let currentServerUrl: string = 'ws://localhost:8931';

// MCP服务单例工厂函数
export const getMCPService = (serverUrl?: string): MCPService => {
  const url = serverUrl || 'ws://localhost:8931';
  
  // 如果实例不存在，或者serverUrl发生变化，重新创建实例
  if (!mcpServiceInstance || currentServerUrl !== url) {
    if (mcpServiceInstance) {
      // 如果已有实例且serverUrl变化，先断开连接
      mcpServiceInstance.disconnect().catch(error => {
        logger.error('断开旧连接失败', { error: (error as Error).message }, 'mcp');
      });
    }
    
    mcpServiceInstance = new MCPService(url);
    currentServerUrl = url;
  }
  
  return mcpServiceInstance;
};

// 兼容性导出（保持原有接口）
export const mcpService = getMCPService();