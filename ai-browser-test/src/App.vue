<template>
  <div id="app" class="min-h-screen bg-gray-50">
    <div v-if="!configStore.isInitialized" class="flex items-center justify-center min-h-screen">
      <div class="text-center">
        <div class="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
        <p class="mt-4 text-lg text-gray-600">正在初始化配置...</p>
      </div>
    </div>
    
    <div v-else-if="configStore.error" class="flex items-center justify-center min-h-screen">
      <div class="text-center max-w-md">
        <div class="text-red-500 text-6xl mb-4">⚠️</div>
        <h2 class="text-2xl font-bold text-gray-900 mb-4">配置错误</h2>
        <p class="text-gray-600 mb-6">{{ configStore.error }}</p>
        <button
          @click="retryInitialization"
          class="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md"
        >
          重新初始化
        </button>
      </div>
    </div>
    
    <div v-else>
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
                <div class="w-2 h-2 bg-green-500 rounded-full"></div>
                <span class="text-sm text-gray-500">已配置</span>
              </div>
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
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useConfigStore } from '@/stores/config';
import { useTestingStore } from '@/stores/testing';
import { useUIStore } from '@/stores/ui';
import { aiService } from '@/services/aiService';
import { logger } from '@/utils/logger';
import { errorHandler } from '@/utils/errorHandler';
import TestRequirementInput from '@/components/testing/TestRequirementInput.vue';
import AITestPlan from '@/components/testing/AITestPlan.vue';
import BrowserControlPanel from '@/components/testing/BrowserControlPanel.vue';
import type { TestRequirement, TestPlan, TestExecution, GeneratedScript } from '@/types/testing';

// 状态管理
const configStore = useConfigStore();
const testingStore = useTestingStore();
const uiStore = useUIStore();

// 响应式数据 - 简化为只需要测试需求输入
const testRequirement = ref<TestRequirement>({
  url: '',
  description: '',
  steps: [],
  assertions: [],
});

// 加载状态
const isGeneratingPlan = ref(false);
const isExecuting = ref(false);

// 方法
const initializeApp = async () => {
  try {
    // 初始化UI store
    uiStore.initialize();
    
    // 初始化配置
    await configStore.initialize();
    
    if (configStore.isConfigured) {
      await aiService.initialize();
      logger.info('应用初始化完成', 'app');
    }
  } catch (error) {
    logger.error('应用初始化失败', { error: (error as Error).message }, 'app');
  }
};

const retryInitialization = () => {
  configStore.reset();
  initializeApp();
};

const handleGeneratePlan = async (requirement: TestRequirement) => {
  if (!configStore.hasValidAPIKey) {
    uiStore.showError('配置错误', '请先配置API密钥');
    return;
  }

  isGeneratingPlan.value = true;
  
  try {
    // 更新测试需求
    testingStore.setTestRequirement(requirement);
    
    // 生成测试计划
    const plan = await aiService.generateTestPlan({
      url: requirement.url,
      description: requirement.description,
      requirements: requirement.steps.join('\n'),
    });
    
    // 更新状态
    testPlan.value = plan;
    testingStore.setTestPlan(plan);
    
    uiStore.showSuccess('生成成功', 'AI测试计划生成完成');
    logger.info('AI测试计划生成完成', { planId: plan.id }, 'ai');
  } catch (error) {
    const appError = error as any;
    uiStore.showError('生成失败', appError.message || 'AI服务不可用');
    logger.error('AI测试计划生成失败', { error: appError.message }, 'ai');
  } finally {
    isGeneratingPlan.value = false;
  }
};

const handleStartTest = async (plan: TestPlan) => {
  isExecuting.value = true;
  
  try {
    // 使用store管理测试执行
    testingStore.startTestExecution(plan);
    
    // 模拟执行步骤
    for (let i = 0; i < plan.steps.length; i++) {
      testingStore.updateExecutionStep(i, 'running', `正在执行步骤 ${i + 1}: ${plan.steps[i].description}`);
      
      // 模拟步骤执行时间
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      testingStore.updateExecutionStep(i, 'completed', `步骤 ${i + 1} 执行成功`);
    }
    
    testingStore.completeTestExecution(true, '所有步骤执行完成');
    
    // 生成脚本
    const script = testingStore.generateTestScript(plan);
    generatedScript.value = script;
    
    uiStore.showSuccess('执行完成', '测试脚本生成完成');
    logger.info('测试执行完成', { executionId: testingStore.currentExecution?.id }, 'testing');
  } catch (error) {
    testingStore.completeTestExecution(false, '测试执行失败');
    const appError = error as any;
    uiStore.showError('执行失败', appError.message || '测试执行过程中出现错误');
    logger.error('测试执行失败', { error: appError.message }, 'testing');
  } finally {
    isExecuting.value = false;
  }
};

const handleStopTest = () => {
  testingStore.stopTestExecution();
  uiStore.showInfo('已停止', '测试执行已停止');
  logger.info('测试执行停止', { executionId: testingStore.currentExecution?.id }, 'testing');
};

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
    logger.info('测试计划优化完成', { planId: testPlan.value?.id }, 'ai');
  } catch (error) {
    const appError = error as any;
    uiStore.showError('优化失败', appError.message || 'AI优化服务不可用');
    logger.error('测试计划优化失败', { error: appError.message }, 'ai');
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

/* 动画效果 */
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.animate-spin {
  animation: spin 1s linear infinite;
}
</style>
