/// <reference types="vite/client" />

// 环境变量类型定义
interface ImportMetaEnv {
  readonly VITE_APP_TITLE: string;
  readonly VITE_APP_VERSION: string;
  
  // AI模型配置
  readonly VITE_AI_PROVIDER: 'deepseek' | 'minimax';
  readonly VITE_DEEPSEEK_API_URL: string;
  readonly VITE_DEEPSEEK_API_KEY: string;
  readonly VITE_MINIMAX_API_URL: string;
  readonly VITE_MINIMAX_API_KEY: string;
  
  // Playwright MCP配置
  readonly VITE_MCP_SERVER_URL: string;
  readonly VITE_MCP_TIMEOUT: string;
  readonly VITE_MCP_RETRY_ATTEMPTS: string;
  
  // 浏览器配置
  readonly VITE_BROWSER_TYPE: string;
  readonly VITE_BROWSER_HEADLESS: string;
  readonly VITE_BROWSER_TIMEOUT: string;
  readonly VITE_BROWSER_VIEWPORT_WIDTH: string;
  readonly VITE_BROWSER_VIEWPORT_HEIGHT: string;
  
  // 存储配置
  readonly VITE_STORAGE_TYPE: 'localStorage' | 'sessionStorage';
  readonly VITE_MAX_STORAGE_SIZE: string;
  
  // 日志配置
  readonly VITE_LOG_LEVEL: 'error' | 'warn' | 'info' | 'debug';
  readonly VITE_ENABLE_DEVTOOLS: string;
  readonly VITE_LOG_TO_CONSOLE: string;
  readonly VITE_LOG_TO_FILE: string;
  
  // 安全配置
  readonly VITE_API_BASE_URL: string;
  readonly VITE_CORS_ORIGIN: string;
  readonly VITE_ENABLE_CSRF: string;
  
  // 性能配置
  readonly VITE_REQUEST_TIMEOUT: string;
  readonly VITE_CACHE_TTL: string;
  readonly VITE_MAX_CONCURRENT_REQUESTS: string;
  
  // 调试配置
  readonly VITE_DEBUG_MODE: string;
  readonly VITE_MOCK_API: string;
  readonly VITE_SHOW_PERFORMANCE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// 应用类型定义
declare const __APP_VERSION__: string;
declare const __BUILD_TIME__: string;

// Vue组件类型定义
declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}