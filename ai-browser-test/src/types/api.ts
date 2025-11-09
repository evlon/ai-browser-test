// API相关类型定义

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: APIError;
  meta?: ResponseMeta;
}

export interface APIError {
  code: string;
  message: string;
  details?: any;
  timestamp: Date;
}

export interface ResponseMeta {
  timestamp: number;
  requestId: string;
  version: string;
  executionTime?: number;
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface FilterParams {
  [key: string]: string | number | boolean | undefined;
}

export interface RequestOptions {
  timeout?: number;
  retries?: number;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

// MCP服务相关API类型
export interface MCPRequest {
  id: string;
  method: string;
  params: any;
  timestamp: number;
}

export interface MCPResponse {
  id: string;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
  timestamp: number;
}

export interface MCPConnection {
  connected: boolean;
  lastPing: Date;
  reconnectAttempts: number;
  maxReconnectAttempts: number;
}

// 浏览器控制API类型
export interface BrowserNavigateRequest {
  url: string;
  waitUntil?: 'load' | 'domcontentloaded' | 'networkidle';
  timeout?: number;
}

export interface BrowserClickRequest {
  selector: string;
  timeout?: number;
  force?: boolean;
}

export interface BrowserTypeRequest {
  selector: string;
  text: string;
  delay?: number;
  clearFirst?: boolean;
}

export interface BrowserScreenshotRequest {
  fullPage?: boolean;
  quality?: number;
  type?: 'png' | 'jpeg' | 'webp';
  clip?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface BrowserEvaluateRequest {
  script: string;
  args?: any[];
  returnByValue?: boolean;
}

// AI服务API类型
export interface DeepseekRequest extends APIRequest {
  model: string;
  messages: {
    role: 'system' | 'user' | 'assistant';
    content: string;
  }[];
  max_tokens?: number;
  temperature?: number;
  top_p?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
  stop?: string[];
}

export interface DeepseekResponse extends APIResponse {
  choices: {
    index: number;
    message: {
      role: 'assistant';
      content: string;
    };
    finish_reason: string;
  }[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface MiniMaxRequest extends APIRequest {
  model: string;
  messages: {
    role: 'system' | 'user' | 'assistant';
    content: string;
  }[];
  max_tokens?: number;
  temperature?: number;
  top_p?: number;
  stop?: string[];
}

export interface MiniMaxResponse extends APIResponse {
  choices: {
    index: number;
    message: {
      role: 'assistant';
      content: string;
    };
    finish_reason: string;
  }[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

// 通用API请求类型
export interface APIRequest {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  url: string;
  headers?: Record<string, string>;
  body?: any;
  params?: Record<string, any>;
  timeout?: number;
  retries?: number;
}

// WebSocket相关类型
export interface WebSocketMessage {
  type: string;
  payload: any;
  timestamp: number;
  id?: string;
}

export interface WebSocketConfig {
  url: string;
  protocols?: string[];
  timeout?: number;
  reconnectAttempts?: number;
  reconnectInterval?: number;
}

// 事件系统类型
export interface EventEmitter {
  on(event: string, callback: Function): this;
  off(event: string, callback: Function): this;
  emit(event: string, ...args: any[]): this;
  once(event: string, callback: Function): this;
}

export interface EventData {
  type: string;
  timestamp: number;
  data: any;
  source: string;
}
