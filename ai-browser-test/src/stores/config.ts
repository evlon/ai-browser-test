import { ref, computed, readonly } from "vue";
import { defineStore } from "pinia";
import { configManager } from "@/config/env";
import { logger } from "@/utils/logger";
import { AppError } from "@/utils/errorHandler";
import type {
  AppConfig,
  AIConfig,
  MCPConfig,
  BrowserConfig,
} from "@/types/common";

export interface ConfigState {
  isInitialized: boolean;
  isLoading: boolean;
  app: AppConfig;
  ai: AIConfig;
  mcp: MCPConfig;
  browser: BrowserConfig;
  currentProvider: "deepseek" | "minimax";
  error: string | null;
  lastError: AppError | null;
}

export const useConfigStore = defineStore(
  "config",
  () => {
    // 状态
    const isInitialized = ref(false);
    const isLoading = ref(false);
    const error = ref<string | null>(null);
    const lastError = ref<AppError | null>(null);

    // 配置数据 - 使用默认值，允许应用立即显示
    const app = ref<AppConfig>({
      name: "AI驱动浏览器测试平台",
      version: "1.0.0",
      env: "development",
    });

    const ai = ref<AIConfig>({
      provider: "deepseek",
      apiKey: "",
      timeout: 10000,
      retryAttempts: 3,
    });

    const mcp = ref<MCPConfig>({
      serverUrl: "ws://localhost:8931",
      timeout: 30000,
      retryAttempts: 3,
      connectionType: "ws",
    });

    const browser = ref<BrowserConfig>({
      type: "chromium",
      headless: true,
      timeout: 30000,
      viewport: {
        width: 1920,
        height: 1080,
      },
    });

    const currentProvider = ref<"deepseek" | "minimax">("deepseek");

    // 计算属性
    const isProduction = computed(() => app.value.env === "production");
    const isDevelopment = computed(() => app.value.env === "development");
    const isDebugMode = computed(() => ai.value.timeout > 20000);
    const hasValidAPIKey = computed(() => {
      return ai.value.apiKey && ai.value.apiKey.trim() !== "";
    });
    const isConfigured = computed(() => {
      return (
        isInitialized.value &&
        hasValidAPIKey.value &&
        mcp.value.serverUrl &&
        mcp.value.serverUrl.startsWith("ws")
      );
    });

    // 动作
    const initialize = async () => {
      if (isLoading.value || isInitialized.value) {
        return;
      }

      isLoading.value = true;
      error.value = null;
      lastError.value = null;

      try {
        // 使用安全日志记录，避免配置未初始化时的错误
        console.log("[config] 初始化配置系统");

        // 直接从configManager获取配置（现在configManager基于localStorage）
        const config = configManager.getConfig();
        
        // 更新状态
        app.value = config.app;
        ai.value = config.ai;
        mcp.value = config.mcp;
        browser.value = config.browser;
        currentProvider.value = config.ai.provider;

        console.log("[config] 配置系统初始化完成", {
          provider: currentProvider.value,
          apiKey: ai.value.apiKey ? "已设置" : "未设置"
        });
        isInitialized.value = true;
      } catch (err) {
        const appError = new AppError(
          `配置初始化失败: ${(err as Error).message}`,
          "INIT_ERROR",
          "config",
          err as Error
        );

        error.value = appError.message;
        lastError.value = appError;
        console.error("[config] 配置初始化失败:", appError.message);
      } finally {
        isLoading.value = false;
      }
    };

    const switchProvider = async (provider: "deepseek" | "minimax") => {
      if (!isInitialized.value) {
        throw new AppError("配置未初始化", "CONFIG_NOT_INITIALIZED", "config");
      }

      if (!ai.value.apiKey) {
        throw new AppError(
          `缺少API密钥`,
          "MISSING_API_KEY",
          "config"
        );
      }

      currentProvider.value = provider;
      logger.info(
        "切换AI提供商",
        { from: ai.value.provider, to: provider },
        "config"
      );
    };

    const setAPIKey = (key: string) => {
      if (!isInitialized.value) {
        throw new AppError("配置未初始化", "CONFIG_NOT_INITIALIZED", "config");
      }

      ai.value.apiKey = key;
      logger.info("更新API密钥", { hasKey: !!key }, "config");
    };

    const updateMCPConfig = (config: Partial<MCPConfig>) => {
      if (!isInitialized.value) {
        throw new AppError("配置未初始化", "CONFIG_NOT_INITIALIZED", "config");
      }

      // 更新本地状态
      mcp.value = { ...mcp.value, ...config };
      
      // 更新配置管理器（保存到localStorage）
      configManager.updateMCPConfig(config);
      
      logger.info("更新MCP配置", config, "config");
    };

    const updateBrowserConfig = (config: Partial<BrowserConfig>) => {
      if (!isInitialized.value) {
        throw new AppError("配置未初始化", "CONFIG_NOT_INITIALIZED", "config");
      }

      // 更新本地状态
      browser.value = { ...browser.value, ...config };
      
      // 更新配置管理器（保存到localStorage）
      configManager.updateBrowserConfig(config);
      
      logger.info("更新浏览器配置", config, "config");
    };

    const updateAIConfig = (config: Partial<AIConfig>) => {
      if (!isInitialized.value) {
        throw new AppError("配置未初始化", "CONFIG_NOT_INITIALIZED", "config");
      }

      // 更新本地状态
      ai.value = { ...ai.value, ...config };
      
      // 更新配置管理器（保存到localStorage）
      configManager.updateAIConfig(config);
      
      logger.info("更新AI配置", config, "config");
    };

    const reset = () => {
      isInitialized.value = false;
      isLoading.value = false;
      error.value = null;
      lastError.value = null;
      
      // 重置配置管理器（清除localStorage）
      configManager.reset();
      
      // 重新初始化配置
      initialize();
      
      logger.info("重置配置", "config");
    };

    const validate = () => {
      const errors: string[] = [];

      // 验证API密钥
      if (!hasValidAPIKey.value) {
        errors.push(`缺少${currentProvider.value}的API密钥`);
      }

      // 验证MCP配置
      if (!mcp.value.serverUrl) {
        errors.push("MCP服务器URL未配置");
      } else if (!mcp.value.serverUrl.startsWith("ws")) {
        errors.push("MCP服务器URL格式无效");
      }

      // 验证浏览器配置
      if (browser.value.timeout <= 0) {
        errors.push("浏览器超时时间必须大于0");
      }

      if (
        browser.value.viewport.width <= 0 ||
        browser.value.viewport.height <= 0
      ) {
        errors.push("浏览器视口尺寸无效");
      }

      return {
        isValid: errors.length === 0,
        errors,
      };
    };

    const getCurrentProviderConfig = () => {
      if (!isInitialized.value) {
        throw new AppError("配置未初始化", "CONFIG_NOT_INITIALIZED", "config");
      }

      const provider = currentProvider.value;
      const providerMapping = {
        deepseek: {
          endpoint: "https://api.deepseek.com",
          model: "deepseek-chat",
        },
        minimax: {
          endpoint: "https://api.minimax.chat",
          model: "abab6.5s-chat",
        }
      };

      const mapping = providerMapping[provider];
      return {
        name: provider,
        endpoint: mapping.endpoint,
        apiKey: ai.value.apiKey,
        model: mapping.model,
        timeout: ai.value.timeout,
        retryAttempts: ai.value.retryAttempts,
      };
    };

    return {
      // 状态
      isInitialized: readonly(isInitialized),
      isLoading: readonly(isLoading),
      error: readonly(error),
      lastError: readonly(lastError),

      // 配置
      app: readonly(app),
      ai: readonly(ai),
      mcp: readonly(mcp),
      browser: readonly(browser),
      currentProvider: readonly(currentProvider),

      // 计算属性
      isProduction,
      isDevelopment,
      isDebugMode,
      hasValidAPIKey,
      isConfigured,

      // 动作
      initialize,
      switchProvider,
      setAPIKey,
      updateMCPConfig,
      updateBrowserConfig,
      updateAIConfig,
      reset,
      validate,
      getCurrentProviderConfig,
    };
  },
  {
    persist: true
  }
);
