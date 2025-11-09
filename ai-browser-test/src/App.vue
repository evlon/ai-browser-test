<template>
  <div id="app" class="min-h-screen bg-gray-50">
    <!-- 配置模式 -->
    <div v-if="showConfigPanel">
      <ConfigPanel @close="showConfigPanel = false" />
    </div>
    
    <!-- 正常模式 -->
    <div v-else>
      <!-- 加载状态 -->
      <div v-if="appStatus === 'loading'" class="flex items-center justify-center min-h-screen">
        <div class="text-center">
          <div class="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
          <p class="mt-4 text-lg text-gray-600">正在初始化应用...</p>
        </div>
      </div>
      
      <!-- 错误状态 -->
      <div v-else-if="appStatus === 'error'" class="flex items-center justify-center min-h-screen">
        <div class="text-center max-w-md">
          <div class="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 class="text-2xl font-bold text-gray-900 mb-4">应用初始化失败</h2>
          <p class="text-gray-600 mb-6">{{ appError }}</p>
          <button
            @click="retryInitialization"
            class="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md"
          >
            重新初始化
          </button>
        </div>
      </div>
      
      <!-- 配置未完成状态 -->
      <div v-else-if="appStatus === 'unconfigured'" class="flex items-center justify-center min-h-screen">
        <div class="text-center max-w-md">
          <div class="text-yellow-500 text-6xl mb-4">⚙️</div>
          <h2 class="text-2xl font-bold text-gray-900 mb-4">欢迎使用AI浏览器测试平台</h2>
          <p class="text-gray-600 mb-6">请先配置必要的API密钥和MCP服务器信息</p>
          <button
            @click="showConfigPanel = true"
            class="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md"
          >
            开始配置
          </button>
        </div>
      </div>
      
      <!-- 正常运行状态 -->
      <div v-else-if="appStatus === 'ready'">
        <!-- 头部导航 -->
        <header class="bg-white shadow-sm border-b">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex justify-between items-center py-4">
              <h1 class="text-2xl font-bold text-gray-900">
                {{ configStore.app.name }}
              </h1>
              <div class="flex items-center space-x-4">
                <div class="text-sm text-gray-500">
                  版本: {{ configStore.app.version }}
                </div>
                <div class="flex items-center space-x-2">
                  <div 
                    class="w-2 h-2 rounded-full"
                    :class="configStore.isConfigured ? 'bg-green-500' : 'bg-yellow-500'"
                  ></div>
                  <span class="text-sm text-gray-500">
                    {{ configStore.isConfigured ? '已配置' : '待配置' }}
                  </span>
                </div>
                <button
                  @click="showConfigPanel = true"
                  class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  配置
                </button>
              </div>
            </div>
          </div>
        </header>
        
        <!-- 主要内容 -->
        <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <!-- 测试需求输入 -->
            <TestRequirementInput 
              v-model="testRequirement"
              @generate-plan="handleGeneratePlan"
              :is-loading="isGeneratingPlan"
            />
            
            <!-- AI规划显示 -->
            <AITestPlan 
              :plan="testingStore.currentPlan"
              :is-generating="isGeneratingPlan"
              :is-executing="testingStore.isRunning"
              @start-test="handleStartTest"
              @optimize-plan="handleOptimizePlan"
            />
            
            <!-- 浏览器控制和脚本显示 -->
            <BrowserControlPanel 
              :test-execution="testingStore.currentExecution"
              :generated-script="testingStore.generatedScript"
              :is-executing="testingStore.isRunning"
              @stop-test="handleStopTest"
            />
          </div>
        </main>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useConfigStore } from '@/stores/config';
import { useTestingStore } from '@/stores/testing';
import { useUIStore } from '@/stores/ui';
import { aiService } from '@/services/aiService';
import { getMCPService } from '@/services/mcpService';
import { logger } from '@/utils/logger';
import TestRequirementInput from '@/components/testing/TestRequirementInput.vue';
import AITestPlan from '@/components/testing/AITestPlan.vue';
import BrowserControlPanel from '@/components/testing/BrowserControlPanel.vue';
import ConfigPanel from '@/components/config/ConfigPanel.vue';
import type { TestRequirement, TestPlan, GeneratedScript } from '@/types/testing';

// 应用状态类型
type AppStatus = 'loading' | 'error' | 'unconfigured' | 'ready';

// 状态管理
const configStore = useConfigStore();
const testingStore = useTestingStore();
const uiStore = useUIStore();

// 响应式数据
const showConfigPanel = ref(false);
const appStatus = ref<AppStatus>('loading');
const appError = ref<string>('');

// 测试需求输入
const testRequirement = ref<TestRequirement>({
  url: '',
  description: '',
  steps: [],
  assertions: [],
});

// 测试计划和脚本
const testPlan = ref<TestPlan | null>(null);
const generatedScript = ref<GeneratedScript | null>(null);

// 加载状态
const isGeneratingPlan = ref(false);
const isExecuting = ref(false);

// 计算属性
const isAppReady = computed(() => appStatus.value === 'ready');

/**
 * 安全日志记录 - 避免配置未初始化时的错误
 */
const safeLog = {
  info: (message: string, data?: any, context?: string) => {
    try {
      logger.info(message, data, context);
    } catch {
      console.log(`[${context || 'app'}] ${message}`, data || '');
    }
  },
  warn: (message: string, data?: any, context?: string) => {
    try {
      logger.warn(message, data, context);
    } catch {
      console.warn(`[${context || 'app'}] ${message}`, data || '');
    }
  },
  error: (message: string, data?: any, context?: string) => {
    try {
      logger.error(message, data, context);
    } catch {
      console.error(`[${context || 'app'}] ${message}`, data || '');
    }
  }
};

/**
 * 初始化UI Store
 */
const initializeUI = async (): Promise<boolean> => {
  try {
    uiStore.initialize();
    safeLog.info('UI Store初始化完成', 'ui');
    return true;
  } catch (error) {
    safeLog.error('UI Store初始化失败', { error: (error as Error).message }, 'ui');
    return false;
  }
};

/**
 * 初始化配置系统
 */
const initializeConfig = async (): Promise<boolean> => {
  try {
    await configStore.initialize();
    safeLog.info('配置系统初始化完成', 'config');
    return true;
  } catch (error) {
    safeLog.error('配置系统初始化失败', { error: (error as Error).message }, 'config');
    return false;
  }
};

/**
 * 初始化AI服务
 */
const initializeAIService = async (): Promise<boolean> => {
  try {
    await aiService.initialize();
    safeLog.info('AI服务初始化完成', 'ai');
    return true;
  } catch (error) {
    safeLog.warn('AI服务初始化失败', { error: (error as Error).message }, 'ai');
    return false;
  }
};

/**
 * 初始化MCP服务
 */
const initializeMCPService = async (): Promise<boolean> => {
  try {
    const mcpService = getMCPService(configStore.mcp.serverUrl);
    await mcpService.connect();
    safeLog.info('MCP服务连接成功', 'mcp');
    return true;
  } catch (error) {
    safeLog.warn('MCP服务连接失败', { error: (error as Error).message }, 'mcp');
    return false;
  }
};

/**
 * 应用初始化主流程
 */
const initializeApp = async () => {
  appStatus.value = 'loading';
  appError.value = '';

  try {
    // 步骤1: 初始化UI Store
    safeLog.info('开始初始化UI Store', 'app');
    const uiInitialized = await initializeUI();
    if (!uiInitialized) {
      throw new Error('UI Store初始化失败');
    }

    // 步骤2: 初始化配置系统
    safeLog.info('开始初始化配置系统', 'app');
    const configInitialized = await initializeConfig();
    if (!configInitialized) {
      throw new Error('配置系统初始化失败');
    }

    // 步骤3: 检查配置状态
    if (!configStore.isConfigured) {
      appStatus.value = 'unconfigured';
      safeLog.info('应用配置未完成，等待用户配置', 'app');
      return;
    }

    // 步骤4: 初始化AI服务
    safeLog.info('开始初始化AI服务', 'app');
    const aiInitialized = await initializeAIService();
    if (!aiInitialized) {
      safeLog.warn('AI服务初始化失败，但应用继续运行', 'app');
    }

    // 步骤5: 初始化MCP服务（可选，不影响主要功能）
    safeLog.info('开始初始化MCP服务', 'app');
    const mcpInitialized = await initializeMCPService();
    if (!mcpInitialized) {
      safeLog.warn('MCP服务初始化失败，但应用继续运行', 'app');
    }

    // 所有初始化步骤完成
    appStatus.value = 'ready';
    safeLog.info('应用初始化完成', 'app');

  } catch (error) {
    appStatus.value = 'error';
    appError.value = (error as Error).message;
    safeLog.error('应用初始化失败', { error: appError.value }, 'app');
  }
};

/**
 * 重新初始化应用
 */
const retryInitialization = () => {
  configStore.reset();
  initializeApp();
};

/**
 * 生成测试计划
 */
const handleGeneratePlan = async (requirement: TestRequirement) => {
  // 检查API密钥是否有效
  if (!configStore.hasValidAPIKey) {
    uiStore.showError('配置错误', '请先配置有效的API密钥');
    return;
  }

  // 防止重复提交
  if (isGeneratingPlan.value) {
    return;
  }

  isGeneratingPlan.value = true;
  
  try {
    testingStore.setTestRequirement(requirement);
    
    const plan = await aiService.generateTestPlan({
      url: requirement.url,
      description: requirement.description,
      requirements: requirement.steps.join('\n'),
    });
    
    testPlan.value = plan;
    testingStore.setTestPlan(plan);
    
    uiStore.showSuccess('生成成功', 'AI测试计划生成完成');
    safeLog.info('AI测试计划生成完成', { planId: plan.id }, 'ai');
  } catch (error) {
    const appError = error as any;
    
    // 根据错误类型显示不同的提示信息
    if (appError.code === 'API_KEY_MISSING' || appError.code === 'API_UNAUTHORIZED') {
      uiStore.showError('API配置错误', '请检查API密钥配置，或切换到配置面板进行设置');
    } else {
      uiStore.showError('生成失败', appError.message || 'AI服务不可用');
    }
    
    safeLog.error('AI测试计划生成失败', { error: appError.message }, 'ai');
  } finally {
    isGeneratingPlan.value = false;
  }
};

/**
 * 开始测试执行
 */
const handleStartTest = async (plan: TestPlan) => {
  if (!isAppReady.value) {
    uiStore.showError('应用未就绪', '请等待应用初始化完成');
    return;
  }

  isExecuting.value = true;
  
  try {
    testingStore.startTestExecution(plan);
    
    const mcpService = getMCPService(configStore.mcp.serverUrl);
    
    if (!mcpService.isConnected()) {
      try {
        await mcpService.connect();
      } catch (error) {
        throw new Error(`MCP服务器连接失败: ${(error as Error).message}`);
      }
    }
    
    // 执行测试步骤
    for (let i = 0; i < plan.steps.length; i++) {
      const step = plan.steps[i];
      testingStore.updateExecutionStep(i, 'running', `正在执行步骤 ${i + 1}: ${step.description}`);
      
      try {
        if (step.type === 'navigation' && step.value) {
          await mcpService.navigateTo(step.value);
        } else if (step.type === 'click' && step.value) {
          await mcpService.executeScript(`
            const element = document.querySelector('${step.value}');
            if (element) element.click();
          `);
        } else if (step.type === 'input' && step.value) {
          await mcpService.executeScript(`
            const element = document.querySelector('${step.value}');
            if (element) element.value = '${step.description || 'test'}';'
          `);
        } else {
          await mcpService.executeScript(step.description);
        }
        
        testingStore.updateExecutionStep(i, 'completed', `步骤 ${i + 1} 执行成功`);
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (error) {
        testingStore.updateExecutionStep(i, 'failed', `步骤 ${i + 1} 执行失败: ${(error as Error).message}`);
        throw error;
      }
    }
    
    testingStore.completeTestExecution(true, '所有步骤执行完成');
    const script = testingStore.generateTestScript(plan);
    generatedScript.value = script;
    
    uiStore.showSuccess('执行完成', '测试执行成功');
    safeLog.info('测试执行完成', { executionId: testingStore.currentExecution?.id }, 'testing');
  } catch (error) {
    testingStore.completeTestExecution(false, '测试执行失败');
    const appError = error as any;
    uiStore.showError('执行失败', appError.message || '测试执行过程中出现错误');
    safeLog.error('测试执行失败', { error: appError.message }, 'testing');
  } finally {
    isExecuting.value = false;
  }
};

/**
 * 停止测试执行
 */
const handleStopTest = () => {
  testingStore.stopTestExecution();
  uiStore.showInfo('已停止', '测试执行已停止');
  safeLog.info('测试执行停止', { executionId: testingStore.currentExecution?.id }, 'testing');
};

/**
 * 优化测试计划
 */
const handleOptimizePlan = async (plan: TestPlan) => {
  if (!configStore.hasValidAPIKey) {
    uiStore.showError('配置错误', '请先配置API密钥');
    return;
  }

  try {
    const optimizedSteps = await aiService.optimizeTestCases({
      testCases: plan.steps.map(step => step.description),
      feedback: '基于执行反馈进行优化',
      context: {
        browser: configStore.browser.type,
        viewport: `${configStore.browser.viewport.width}x${configStore.browser.viewport.height}`,
      },
    });
    
    if (testPlan.value) {
      const newPlan = {
        ...testPlan.value,
        steps: optimizedSteps.length > 0 ? optimizedSteps : testPlan.value.steps,
      };
      testPlan.value = newPlan;
      testingStore.setTestPlan(newPlan);
    }
    
    uiStore.showSuccess('优化成功', '测试计划优化完成');
    safeLog.info('测试计划优化完成', { planId: testPlan.value?.id }, 'ai');
  } catch (error) {
    const appError = error as any;
    uiStore.showError('优化失败', appError.message || 'AI优化服务不可用');
    safeLog.error('测试计划优化失败', { error: appError.message }, 'ai');
  }
};

// 监听配置面板关闭事件
const handleConfigPanelClose = () => {
  showConfigPanel.value = false;
  // 配置完成后重新检查应用状态
  if (configStore.isConfigured) {
    initializeApp();
  }
};

// 生命周期
onMounted(() => {
  initializeApp();
});
</script>

<style scoped>
#app {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.animate-spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>