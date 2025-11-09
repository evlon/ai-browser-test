<template>
  <div class="config-panel">
    <!-- 配置头部 -->
    <div class="bg-white shadow-sm border-b">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between items-center py-4">
          <div class="flex items-center space-x-4">
            <button
              @click="$emit('close')"
              class="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              ← 返回
            </button>
            <h2 class="text-xl font-bold text-gray-900">配置管理</h2>
          </div>
          <div class="flex items-center space-x-4">
            <button
              @click="testConfiguration"
              :disabled="isTesting"
              class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span v-if="isTesting" class="animate-spin mr-2">⟳</span>
              {{ isTesting ? "测试中..." : "测试配置" }}
            </button>
            <button
              @click="saveConfiguration"
              :disabled="!hasChanges"
              class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              保存配置
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 配置内容 -->
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <!-- AI配置 -->
        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 class="text-lg font-medium text-gray-900 mb-4">AI配置</h3>

          <div class="space-y-4">
            <!-- AI提供商选择 -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2"
                >AI提供商</label
              >
              <select
                v-model="config.ai.provider"
                class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              >
                <option value="deepseek">DeepSeek</option>
                <option value="minimax">MiniMax</option>
              </select>
            </div>

            <!-- DeepSeek配置 -->
            <div v-if="config.ai.provider === 'deepseek'">
              <div class="flex items-center justify-between mb-2">
                <label class="block text-sm font-medium text-gray-700"
                  >DeepSeek API密钥</label
                >
                <button
                  type="button"
                  @click="toggleDeepSeekKeyVisibility"
                  class="text-xs text-blue-600 hover:text-blue-500"
                >
                  {{ showDeepSeekKey ? "隐藏" : "显示" }}
                </button>
              </div>
              <input
                :key="'deepseek-' + showDeepSeekKey"
                v-model="config.ai.keys.deepseek"
                :type="showDeepSeekKey ? 'text' : 'password'"
                placeholder="请输入DeepSeek API密钥"
                class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
              <p class="text-xs text-gray-500 mt-1">
                请访问
                <a
                  href="https://platform.deepseek.com/api_keys"
                  target="_blank"
                  class="text-blue-600 hover:text-blue-500"
                  >DeepSeek平台</a
                >
                获取API密钥
              </p>
            </div>

            <!-- MiniMax配置 -->
            <div v-if="config.ai.provider === 'minimax'">
              <div class="flex items-center justify-between mb-2">
                <label class="block text-sm font-medium text-gray-700"
                  >MiniMax API密钥</label
                >
                <button
                  type="button"
                  @click="toggleMiniMaxKeyVisibility"
                  class="text-xs text-blue-600 hover:text-blue-500"
                >
                  {{ showMiniMaxKey ? "隐藏" : "显示" }}
                </button>
              </div>
              <input
                :key="'minimax-' + showMiniMaxKey"
                v-model="config.ai.keys.minimax"
                :type="showMiniMaxKey ? 'text' : 'password'"
                placeholder="请输入MiniMax API密钥"
                class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
              <p class="text-xs text-gray-500 mt-1">
                请访问
                <a
                  href="https://api.minimax.chat"
                  target="_blank"
                  class="text-blue-600 hover:text-blue-500"
                  >MiniMax平台</a
                >
                获取API密钥
              </p>
            </div>

            <!-- 请求超时 -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2"
                >请求超时（毫秒）</label
              >
              <input
                v-model.number="config.ai.timeout"
                type="number"
                min="1000"
                max="60000"
                class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
            </div>

            <!-- 重试次数 -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2"
                >重试次数</label
              >
              <input
                v-model.number="config.ai.retryAttempts"
                type="number"
                min="0"
                max="10"
                class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
            </div>
          </div>
        </div>

        <!-- MCP配置 -->
        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 class="text-lg font-medium text-gray-900 mb-4">MCP配置</h3>

          <div class="space-y-4">
            <!-- MCP服务器地址 -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2"
                >MCP服务器地址</label
              >
              <input
                v-model="config.mcp.serverUrl"
                type="text"
                placeholder="ws://localhost:3000"
                class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
              <p class="text-xs text-gray-500 mt-1">
                支持 HTTP/HTTPS 协议 (http:// 或 https://) 或 WebSocket 协议
                (ws:// 或 wss://)
              </p>
            </div>

            <!-- 连接超时 -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2"
                >连接超时（毫秒）</label
              >
              <input
                v-model.number="config.mcp.timeout"
                type="number"
                min="1000"
                max="120000"
                class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
            </div>

            <!-- 重试次数 -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2"
                >重试次数</label
              >
              <input
                v-model.number="config.mcp.retryAttempts"
                type="number"
                min="0"
                max="10"
                class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
            </div>
          </div>
        </div>

        <!-- 浏览器配置 -->
        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 class="text-lg font-medium text-gray-900 mb-4">浏览器配置</h3>

          <div class="space-y-4">
            <!-- 浏览器类型 -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2"
                >浏览器类型</label
              >
              <select
                v-model="config.browser.type"
                class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              >
                <option value="chromium">Chromium</option>
                <option value="firefox">Firefox</option>
                <option value="webkit">WebKit</option>
              </select>
            </div>

            <!-- 无头模式 -->
            <div class="flex items-center">
              <input
                v-model="config.browser.headless"
                type="checkbox"
                id="headless-mode"
                class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label
                for="headless-mode"
                class="ml-2 block text-sm text-gray-700"
              >
                无头模式（不显示浏览器界面）
              </label>
            </div>

            <!-- 视口尺寸 -->
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2"
                  >视口宽度</label
                >
                <input
                  v-model.number="config.browser.viewport.width"
                  type="number"
                  min="320"
                  max="3840"
                  class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2"
                  >视口高度</label
                >
                <input
                  v-model.number="config.browser.viewport.height"
                  type="number"
                  min="240"
                  max="2160"
                  class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                />
              </div>
            </div>

            <!-- 操作超时 -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2"
                >操作超时（毫秒）</label
              >
              <input
                v-model.number="config.browser.timeout"
                type="number"
                min="1000"
                max="60000"
                class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
            </div>
          </div>
        </div>

        <!-- 状态信息 -->
        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 class="text-lg font-medium text-gray-900 mb-4">配置状态</h3>

          <div class="space-y-4">
            <!-- 配置验证状态 -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2"
                >配置状态</label
              >
              <div class="flex items-center">
                <div
                  class="w-3 h-3 rounded-full mr-2"
                  :class="{
                    'bg-green-500': isConfigValid,
                    'bg-yellow-500': !isConfigValid && hasBasicConfig,
                    'bg-red-500': !hasBasicConfig,
                  }"
                ></div>
                <span class="text-sm">
                  {{ getConfigStatusText }}
                </span>
              </div>
            </div>

            <!-- 测试结果 -->
            <div v-if="testResult">
              <label class="block text-sm font-medium text-gray-700 mb-2"
                >测试结果</label
              >
              <div
                class="p-3 rounded-md text-sm"
                :class="{
                  'bg-green-50 text-green-700 border border-green-200':
                    testResult.success,
                  'bg-red-50 text-red-700 border border-red-200':
                    !testResult.success,
                }"
              >
                {{ testResult.message }}

                <!-- 详细测试结果 -->
                <div v-if="testResult.details" class="mt-3 space-y-2">
                  <div
                    v-for="detail in testResult.details"
                    :key="detail.service"
                    class="flex items-center justify-between"
                  >
                    <span class="text-xs">{{ detail.service }}</span>
                    <div class="flex items-center">
                      <div
                        class="w-2 h-2 rounded-full mr-2"
                        :class="detail.success ? 'bg-green-500' : 'bg-red-500'"
                      ></div>
                      <span class="text-xs">{{
                        detail.success ? "✓" : "✗"
                      }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 配置提示 -->
            <div class="bg-blue-50 border border-blue-200 rounded-md p-4">
              <h4 class="text-sm font-medium text-blue-800 mb-2">配置说明</h4>
              <ul class="text-xs text-blue-700 space-y-1">
                <li>• 配置完成后请先点击"测试配置"验证配置是否正确</li>
                <li>• 测试成功后点击"保存配置"使配置生效</li>
                <li>• AI API密钥是必填项，用于生成测试计划</li>
                <li>• MCP服务器地址用于浏览器自动化操作</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, watch } from "vue";
import { useConfigStore } from "@/stores/config";
import { useUIStore } from "@/stores/ui";
import { getMCPService } from "@/services/mcpService";
import { aiService } from "@/services/aiService";
import { logger } from "@/utils/logger";
import type {
  AppConfig,
  AIConfig,
  MCPConfig,
  BrowserConfig,
} from "@/types/common";

// 状态管理
const configStore = useConfigStore();
const uiStore = useUIStore();

// 配置数据 - 添加防御性检查
const config = reactive({
  app: configStore.app
    ? { ...configStore.app }
    : { name: "", version: "", env: "development" },
  ai: configStore.ai
    ? { ...configStore.ai }
    : {
        provider: "deepseek",
        endpoints: { deepseek: "", minimax: "" },
        keys: { deepseek: "", minimax: "" },
        timeout: 10000,
        retryAttempts: 3,
      },
  mcp: configStore.mcp
    ? { ...configStore.mcp }
    : {
        serverUrl: "",
        timeout: 30000,
        retryAttempts: 3,
        connectionType: "http",
      },
  browser: configStore.browser
    ? {
        ...configStore.browser,
        viewport: configStore.browser.viewport
          ? { ...configStore.browser.viewport }
          : { width: 1920, height: 1080 },
      }
    : {
        type: "chromium",
        headless: true,
        timeout: 30000,
        viewport: { width: 1920, height: 1080 },
      },
});

// 测试状态
const isTesting = ref(false);
const testResult = ref<{ success: boolean; message: string } | null>(null);

// 明文显示状态
const showDeepSeekKey = ref(false);
const showMiniMaxKey = ref(false);

// 计算属性
const hasChanges = computed(() => {
  return (
    JSON.stringify(config.app) !== JSON.stringify(configStore.app) ||
    JSON.stringify(config.ai) !== JSON.stringify(configStore.ai) ||
    JSON.stringify(config.mcp) !== JSON.stringify(configStore.mcp) ||
    JSON.stringify(config.browser) !== JSON.stringify(configStore.browser)
  );
});

const isConfigValid = computed(() => {
  const hasAIKey = config.ai.keys[config.ai.provider]?.trim() !== "";
  const hasMCPServer = config.mcp.serverUrl?.trim() !== "";
  return hasAIKey && hasMCPServer;
});

const hasBasicConfig = computed(() => {
  return config.mcp.serverUrl?.trim() !== "";
});

const getConfigStatusText = computed(() => {
  if (isConfigValid.value) return "配置完整，可以开始使用";
  if (hasBasicConfig.value) return "配置基本完整，建议补充AI API密钥";
  return "配置不完整，请完成必要配置";
});

// 方法
const toggleDeepSeekKeyVisibility = () => {
  // 保存当前值
  const currentValue = config.ai.keys.deepseek;
  // 切换显示状态
  showDeepSeekKey.value = !showDeepSeekKey.value;
  // 确保值不会丢失
  if (config.ai.keys.deepseek !== currentValue) {
    config.ai.keys.deepseek = currentValue;
  }
};

const toggleMiniMaxKeyVisibility = () => {
  // 保存当前值
  const currentValue = config.ai.keys.minimax;
  // 切换显示状态
  showMiniMaxKey.value = !showMiniMaxKey.value;
  // 确保值不会丢失
  if (config.ai.keys.minimax !== currentValue) {
    config.ai.keys.minimax = currentValue;
  }
};

const testConfiguration = async () => {
  isTesting.value = true;
  testResult.value = null;

  try {
    const testResults = [];

    // 测试MCP连接
    if (config.mcp.serverUrl?.trim()) {
      try {
        const mcpService = getMCPService(config.mcp.serverUrl);
        const isConnected = await mcpService.testConnection();
        testResults.push({
          service: "MCP服务器",
          success: isConnected,
          message: isConnected ? "MCP服务器连接成功" : "MCP服务器连接失败",
        });
      } catch (error) {
        testResults.push({
          service: "MCP服务器",
          success: false,
          message: `MCP连接错误: ${(error as Error).message}`,
        });
      }
    } else {
      testResults.push({
        service: "MCP服务器",
        success: false,
        message: "MCP服务器地址未配置",
      });
    }

    // 测试AI服务连接
    const aiKey = config.ai.keys[config.ai.provider]?.trim();
    if (aiKey) {
      try {
        // 创建临时的AI服务配置进行测试
        const testConfig = {
          baseURL: config.ai.endpoints[config.ai.provider],
          apiKey: aiKey,
          timeout: config.ai.timeout,
          maxRetries: config.ai.retryAttempts,
        };

        // 发送简单的测试请求
        const testResponse = await fetch(testConfig.baseURL, {
          method: "HEAD",
          headers: {
            Authorization: `Bearer ${testConfig.apiKey}`,
          },
        });

        const isAIAvailable = testResponse.status !== 401;
        testResults.push({
          service: `${config.ai.provider.toUpperCase()} AI服务`,
          success: isAIAvailable,
          message: isAIAvailable
            ? "AI服务连接成功"
            : "AI服务认证失败，请检查API密钥",
        });
      } catch (error) {
        testResults.push({
          service: `${config.ai.provider.toUpperCase()} AI服务`,
          success: false,
          message: `AI服务连接错误: ${(error as Error).message}`,
        });
      }
    } else {
      testResults.push({
        service: "AI服务",
        success: false,
        message: "AI API密钥未配置",
      });
    }

    // 汇总测试结果
    const allSuccess = testResults.every((result) => result.success);
    const failedServices = testResults.filter((result) => !result.success);

    if (allSuccess) {
      testResult.value = {
        success: true,
        message: "配置测试成功！所有服务连接正常。",
      };
      uiStore.showSuccess("测试成功", "所有服务连接正常");
    } else {
      testResult.value = {
        success: false,
        message: `配置测试失败：${failedServices
          .map((s) => s.service)
          .join("、")}连接异常。详细结果见下方。`,
      };
      uiStore.showWarning("测试失败", "部分服务连接异常");
    }

    // 显示详细测试结果
    testResult.value.details = testResults;

    logger.info(
      "配置测试完成",
      {
        success: testResult.value.success,
        details: testResults,
      },
      "config"
    );
  } catch (error) {
    testResult.value = {
      success: false,
      message: `配置测试失败：${(error as Error).message}`,
    };
    uiStore.showError("测试失败", "配置验证过程中出现错误");
    logger.error("配置测试失败", { error: (error as Error).message }, "config");
  } finally {
    isTesting.value = false;
  }
};

const saveConfiguration = async () => {
  try {
    // 更新配置存储 - 使用正确的比较方式
    const storeAI = configStore.ai?.value || {};
    const storeMCP = configStore.mcp?.value || {};
    const storeBrowser = configStore.browser?.value || {};
    let hasChangesValue = hasChanges.value;

    // 更新AI配置
    if (JSON.stringify(config.ai) !== JSON.stringify(storeAI)) {
      // 更新AI提供商
      if (config.ai.provider !== configStore.currentProvider) {
        await configStore.switchProvider(config.ai.provider);
      }

      // 更新API密钥
      configStore.setAPIKey(
        config.ai.provider,
        config.ai.keys[config.ai.provider]
      );

      // 更新其他AI配置（需要扩展配置存储的方法）
      configStore.updateAIConfig({
        provider: config.ai.provider,
        endpoints: config.ai.endpoints,
        keys: config.ai.keys,
        timeout: config.ai.timeout,
        retryAttempts: config.ai.retryAttempts,
      });
    }

    // 更新MCP配置
    if (JSON.stringify(config.mcp) !== JSON.stringify(storeMCP)) {
      configStore.updateMCPConfig(config.mcp);
    }

    // 更新浏览器配置
    if (JSON.stringify(config.browser) !== JSON.stringify(storeBrowser)) {
      configStore.updateBrowserConfig(config.browser);
    }

    uiStore.showSuccess("保存成功", "配置已更新并生效");
    logger.info("配置保存成功", { hasChanges: hasChangesValue }, "config");

    // 清空测试结果
    testResult.value = null;
  } catch (error) {
    uiStore.showError("保存失败", "配置更新过程中出现错误");
    logger.error("配置保存失败", { error: (error as Error).message }, "config");
  }
};

// 监听配置变化
watch(
  () => config,
  () => {
    testResult.value = null;
  },
  { deep: true }
);
</script>

<style scoped>
.config-panel {
  min-height: 100vh;
  background-color: #f9fafb;
}

.animate-spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
