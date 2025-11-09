import { ref, computed, readonly } from 'vue';
import { defineStore } from 'pinia';
import type { TestRequirement, TestPlan, TestExecution, TestResult, GeneratedScript } from '@/types/testing';
import { logger } from '@/utils/logger';
import { AppError } from '@/utils/errorHandler';

export interface TestingState {
  // 测试计划
  currentPlan: TestPlan | null;
  plans: TestPlan[];
  
  // 测试执行
  currentExecution: TestExecution | null;
  executions: TestExecution[];
  
  // 生成脚本
  generatedScript: GeneratedScript | null;
  
  // 状态
  isGeneratingPlan: boolean;
  isExecuting: boolean;
  isOptimizing: boolean;
  
  // 错误
  lastError: AppError | null;
}

export const useTestingStore = defineStore('testing', () => {
  // 状态
  const currentPlan = ref<TestPlan | null>(null);
  const plans = ref<TestPlan[]>([]);
  const currentExecution = ref<TestExecution | null>(null);
  const executions = ref<TestExecution[]>([]);
  const generatedScript = ref<GeneratedScript | null>(null);
  
  // 加载状态
  const isGeneratingPlan = ref(false);
  const isExecuting = ref(false);
  const isOptimizing = ref(false);
  const lastError = ref<AppError | null>(null);

  // 计算属性
  const isRunning = computed(() => isExecuting.value && currentExecution.value?.status === 'running');
  const isCompleted = computed(() => currentExecution.value?.status === 'completed');
  const isFailed = computed(() => currentExecution.value?.status === 'failed');
  const isStopped = computed(() => currentExecution.value?.status === 'stopped');
  
  const currentPlanSteps = computed(() => currentPlan.value?.steps || []);
  const currentExecutionResults = computed(() => currentExecution.value?.results || []);
  const currentExecutionLogs = computed(() => currentExecution.value?.logs || []);
  
  const totalPlans = computed(() => plans.value.length);
  const totalExecutions = computed(() => executions.value.length);
  const successfulExecutions = computed(() => 
    executions.value.filter(exec => exec.status === 'completed').length
  );

  // 动作
  const setTestRequirement = (requirement: TestRequirement) => {
    logger.info('设置测试需求', { requirement }, 'testing');
    // 这里可以根据需要存储需求到某个地方
  };

  const setTestPlan = (plan: TestPlan | null) => {
    currentPlan.value = plan;
    if (plan) {
      // 添加到历史记录
      const existingIndex = plans.value.findIndex(p => p.id === plan.id);
      if (existingIndex >= 0) {
        plans.value[existingIndex] = plan;
      } else {
        plans.value.unshift(plan);
      }
      
      // 保持最多50个计划
      if (plans.value.length > 50) {
        plans.value = plans.value.slice(0, 50);
      }
    }
    
    logger.info('设置测试计划', { planId: plan?.id, stepCount: plan?.steps.length }, 'testing');
  };

  const startTestExecution = (plan: TestPlan) => {
    if (isExecuting.value) {
      throw new AppError('已有测试正在执行', 'TEST_ALREADY_RUNNING', 'testing');
    }

    const execution: TestExecution = {
      id: `exec-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      planId: plan.id,
      status: 'running',
      startTime: new Date(),
      currentStep: 0,
      results: [],
      logs: [],
    };

    currentExecution.value = execution;
    executions.value.unshift(execution);
    isExecuting.value = true;
    lastError.value = null;

    logger.info('开始测试执行', { 
      executionId: execution.id, 
      planId: plan.id,
      stepCount: plan.steps.length 
    }, 'testing');
  };

  const stopTestExecution = () => {
    if (currentExecution.value) {
      currentExecution.value.status = 'stopped';
      currentExecution.value.endTime = new Date();
      logger.info('测试执行停止', { 
        executionId: currentExecution.value.id,
        completedSteps: currentExecution.value.currentStep
      }, 'testing');
    }
    
    isExecuting.value = false;
  };

  const updateExecutionStep = (stepIndex: number, status: 'running' | 'completed' | 'failed', message?: string) => {
    if (currentExecution.value) {
      currentExecution.value.currentStep = stepIndex;
      
      const result: TestResult = {
        stepId: currentExecution.value.currentStep.toString(),
        status: status === 'completed' ? 'success' : status === 'failed' ? 'failed' : 'skipped',
        timestamp: new Date(),
        message: message || `步骤 ${stepIndex + 1} ${status}`,
        duration: 0, // 会在完成后计算
      };

      currentExecution.value.results[stepIndex] = result;
      
      if (message) {
        currentExecution.value.logs.push(`[${new Date().toLocaleTimeString()}] ${message}`);
      }
    }
  };

  const completeTestExecution = (success: boolean, finalMessage?: string) => {
    if (currentExecution.value) {
      currentExecution.value.status = success ? 'completed' : 'failed';
      currentExecution.value.endTime = new Date();
      
      if (finalMessage) {
        currentExecution.value.logs.push(`[${new Date().toLocaleTimeString()}] ${finalMessage}`);
      }
      
      logger.info('测试执行完成', {
        executionId: currentExecution.value.id,
        status: currentExecution.value.status,
        successRate: calculateSuccessRate(currentExecution.value)
      }, 'testing');
    }
    
    isExecuting.value = false;
  };

  const generateTestScript = (plan: TestPlan) => {
    const script: GeneratedScript = {
      language: 'typescript',
      code: generatePlaywrightScript(plan),
      imports: ['import { test, expect } from "@playwright/test";'],
      functions: ['test.describe()', 'test()', 'test.step()'],
      testCases: plan.steps.map(step => `test('${step.description}', async ({ page }) => { ... });`),
      metadata: {
        generatedAt: new Date(),
        provider: plan.provider,
        version: '1.0.0',
      },
    };

    generatedScript.value = script;
    logger.info('生成测试脚本', { 
      scriptId: script.metadata.generatedAt.getTime(),
      provider: script.metadata.provider,
      lineCount: script.code.split('\n').length
    }, 'testing');
    
    return script;
  };

  const clearCurrentExecution = () => {
    currentExecution.value = null;
    isExecuting.value = false;
    isOptimizing.value = false;
    lastError.value = null;
  };

  const clearCurrentPlan = () => {
    currentPlan.value = null;
    generatedScript.value = null;
  };

  const clearHistory = () => {
    plans.value = [];
    executions.value = [];
    generatedScript.value = null;
    logger.info('清除测试历史', 'testing');
  };

  const setError = (error: AppError) => {
    lastError.value = error;
    logger.error('测试错误', { 
      error: error.message,
      code: error.code,
      context: error.context
    }, 'testing');
  };

  const clearError = () => {
    lastError.value = null;
  };

  // 辅助函数
  const calculateSuccessRate = (execution: TestExecution): number => {
    if (execution.results.length === 0) return 0;
    const successful = execution.results.filter(r => r.status === 'success').length;
    return Math.round((successful / execution.results.length) * 100);
  };

  const generatePlaywrightScript = (plan: TestPlan): string => {
    let script = `import { test, expect } from "@playwright/test";\n\n`;
    
    script += `test.describe('${plan.title}', () => {\n`;
    script += `  test('${plan.description}', async ({ page }) => {\n`;
    
    plan.steps.forEach((step, index) => {
      script += `    // ${step.description}\n`;
      script += `    await test.step('${step.description}', async () => {\n`;
      
      switch (step.action) {
        case 'navigate':
          script += `      await page.goto('${step.value || plan.targetUrl}');\n`;
          break;
        case 'click':
          script += `      await page.click('${step.selector || '[data-testid="..."]'}');\n`;
          break;
        case 'type':
          script += `      await page.fill('${step.selector || '[data-testid="..."]'}', '${step.value || ''}');\n`;
          break;
        case 'wait':
          script += `      await page.waitForTimeout(${parseInt(step.value || '1000')});\n`;
          break;
        case 'screenshot':
          script += `      await page.screenshot({ path: 'screenshots/step-${step.order}.png' });\n`;
          break;
        case 'assert':
          script += `      await expect(page.locator('${step.selector || '[data-testid="..."]'}')).toBeVisible();\n`;
          break;
        default:
          script += `      // 未知的动作类型: ${step.action}\n`;
      }
      
      if (step.timeout) {
        script += `      await page.waitForTimeout(${step.timeout} - 1000); // 额外等待时间\n`;
      }
      
      script += `    });\n\n`;
    });
    
    script += `  });\n`;
    script += `});\n`;
    
    return script;
  };

  // 获取统计信息
  const getStatistics = () => {
    return {
      totalPlans: totalPlans.value,
      totalExecutions: totalExecutions.value,
      successfulExecutions: successfulExecutions.value,
      successRate: totalExecutions.value > 0 ? Math.round((successfulExecutions.value / totalExecutions.value) * 100) : 0,
      isRunning: isRunning.value,
      currentPlan: currentPlan.value,
      currentExecution: currentExecution.value,
    };
  };

  return {
    // 状态
    currentPlan: readonly(currentPlan),
    plans: readonly(plans),
    currentExecution: readonly(currentExecution),
    executions: readonly(executions),
    generatedScript: readonly(generatedScript),
    isGeneratingPlan: readonly(isGeneratingPlan),
    isExecuting: readonly(isExecuting),
    isOptimizing: readonly(isOptimizing),
    lastError: readonly(lastError),
    
    // 计算属性
    isRunning,
    isCompleted,
    isFailed,
    isStopped,
    currentPlanSteps,
    currentExecutionResults,
    currentExecutionLogs,
    totalPlans,
    totalExecutions,
    successfulExecutions,
    
    // 动作
    setTestRequirement,
    setTestPlan,
    startTestExecution,
    stopTestExecution,
    updateExecutionStep,
    completeTestExecution,
    generateTestScript,
    clearCurrentExecution,
    clearCurrentPlan,
    clearHistory,
    setError,
    clearError,
    
    // 辅助功能
    getStatistics,
  };
}, {
  persist: false,
});