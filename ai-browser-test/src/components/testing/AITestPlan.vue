<template>
  <div class="bg-white rounded-lg shadow-sm border p-6 h-full">
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-xl font-semibold text-gray-900">AI测试计划</h2>
      <div class="flex items-center space-x-2">
        <div
          v-if="plan"
          class="flex items-center space-x-1 text-sm text-gray-500"
        >
          <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{{ plan.steps.length }} 步骤</span>
        </div>
        <div
          v-else-if="isGenerating"
          class="flex items-center space-x-1 text-sm text-blue-600"
        >
          <div class="w-3 h-3 bg-blue-600 rounded-full animate-pulse"></div>
          <span>生成中...</span>
        </div>
        <div v-else class="text-sm text-gray-500">
          等待计划
        </div>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="isGenerating" class="flex flex-col items-center justify-center py-12">
      <div class="relative">
        <div class="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
        <div class="absolute inset-0 flex items-center justify-center">
          <svg class="w-6 h-6 text-blue-600 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </div>
      </div>
      <h3 class="mt-4 text-lg font-medium text-gray-900">AI正在生成测试计划</h3>
      <p class="mt-2 text-sm text-gray-500 text-center max-w-sm">
        基于您的需求分析页面结构，生成详细的测试步骤和验证方案
      </p>
    </div>

    <!-- 计划内容 -->
    <div v-else-if="plan" class="space-y-4">
      <!-- 计划信息 -->
      <div class="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
        <div class="flex items-start justify-between">
          <div class="flex-1">
            <h3 class="text-lg font-semibold text-gray-900 mb-1">{{ plan.title }}</h3>
            <p class="text-sm text-gray-600 mb-2">{{ plan.description }}</p>
            <div class="flex items-center space-x-4 text-xs text-gray-500">
              <div class="flex items-center">
                <svg class="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
                </svg>
                <span>AI生成</span>
              </div>
              <div class="flex items-center">
                <svg class="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clip-rule="evenodd" />
                </svg>
                <span>{{ formatDate(plan.createdAt) }}</span>
              </div>
              <div class="flex items-center">
                <svg class="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 8a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 12a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 16a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" />
                </svg>
                <span>步骤: {{ plan.steps.length }}</span>
              </div>
            </div>
          </div>
          <div class="ml-4 flex-shrink-0">
            <button
              @click="optimizePlan"
              class="inline-flex items-center px-3 py-1.5 border border-gray-300 text-xs font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
            >
              <svg class="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              优化
            </button>
          </div>
        </div>
      </div>

      <!-- 测试步骤列表 -->
      <div class="space-y-3 max-h-80 overflow-y-auto">
        <div
          v-for="(step, index) in plan.steps"
          :key="step.id"
          class="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors duration-150"
        >
          <div class="flex items-start space-x-3">
            <!-- 步骤编号 -->
            <div class="flex-shrink-0">
              <div
                class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium"
                :class="{
                  'bg-blue-100 text-blue-800': index < getCurrentStepIndex(),
                  'bg-gray-100 text-gray-600': index >= getCurrentStepIndex(),
                }"
              >
                {{ index + 1 }}
              </div>
            </div>

            <!-- 步骤信息 -->
            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between">
                <h4 class="text-sm font-medium text-gray-900">{{ step.description }}</h4>
                <div class="flex items-center space-x-2">
                  <span
                    class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
                    :class="getActionClass(step.action)"
                  >
                    {{ getActionLabel(step.action) }}
                  </span>
                </div>
              </div>
              
              <!-- 步骤详情 -->
              <div class="mt-2 space-y-1 text-xs text-gray-500">
                <div v-if="step.selector" class="flex items-center">
                  <span class="font-medium">选择器:</span>
                  <code class="ml-1 px-1 py-0.5 bg-gray-100 rounded text-gray-700">{{ step.selector }}</code>
                </div>
                <div v-if="step.value" class="flex items-center">
                  <span class="font-medium">值:</span>
                  <code class="ml-1 px-1 py-0.5 bg-gray-100 rounded text-gray-700">{{ step.value }}</code>
                </div>
                <div v-if="step.timeout" class="flex items-center">
                  <span class="font-medium">超时:</span>
                  <span class="ml-1">{{ step.timeout }}ms</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 执行按钮 -->
      <div class="pt-4 border-t">
        <div class="flex space-x-3">
          <button
            @click="startTest"
            :disabled="isExecuting"
            class="flex-1 flex justify-center items-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
          >
            <svg
              v-if="isExecuting"
              class="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <svg
              v-else
              class="w-4 h-4 mr-2"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fill-rule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"
                clip-rule="evenodd"
              />
            </svg>
            {{ isExecuting ? '执行中...' : '开始测试' }}
          </button>
          
          <button
            @click="refreshPlan"
            class="flex items-center justify-center py-2.5 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
          >
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clip-rule="evenodd" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="flex flex-col items-center justify-center py-12">
      <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <svg class="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
          <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
          <path fill-rule="evenodd" d="M4 5a2 2 0 012-2v1a1 1 0 102 0V3h4a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 1a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clip-rule="evenodd" />
        </svg>
      </div>
      <h3 class="text-lg font-medium text-gray-900 mb-2">暂无测试计划</h3>
      <p class="text-sm text-gray-500 text-center max-w-sm">
        请在左侧输入测试需求，AI将为您生成详细的测试计划
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { TestPlan } from '@/types/testing';
import { useUIStore } from '@/stores/ui';
import { useTestingStore } from '@/stores/testing';
import { logger } from '@/utils/logger';

interface Props {
  plan: TestPlan | null;
  isGenerating?: boolean;
  isExecuting?: boolean;
}

interface Emits {
  (e: 'start-test', plan: TestPlan): void;
  (e: 'optimize-plan', plan: TestPlan): void;
  (e: 'refresh-plan', plan: TestPlan): void;
}

const props = withDefaults(defineProps<Props>(), {
  isGenerating: false,
  isExecuting: false,
});

const emit = defineEmits<Emits>();

const uiStore = useUIStore();
const testingStore = useTestingStore();

// 方法
const formatDate = (date: Date): string => {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

const getActionLabel = (action: string): string => {
  const labels: Record<string, string> = {
    navigate: '导航',
    click: '点击',
    type: '输入',
    wait: '等待',
    screenshot: '截图',
    assert: '断言',
  };
  return labels[action] || action;
};

const getActionClass = (action: string): string => {
  const classes: Record<string, string> = {
    navigate: 'bg-blue-100 text-blue-800',
    click: 'bg-green-100 text-green-800',
    type: 'bg-yellow-100 text-yellow-800',
    wait: 'bg-purple-100 text-purple-800',
    screenshot: 'bg-indigo-100 text-indigo-800',
    assert: 'bg-pink-100 text-pink-800',
  };
  return classes[action] || 'bg-gray-100 text-gray-800';
};

const getCurrentStepIndex = (): number => {
  return testingStore.currentExecution?.currentStep || 0;
};

const startTest = () => {
  if (props.plan) {
    logger.info('开始执行测试', { planId: props.plan.id }, 'component');
    emit('start-test', props.plan);
  }
};

const optimizePlan = () => {
  if (props.plan) {
    logger.info('优化测试计划', { planId: props.plan.id }, 'component');
    emit('optimize-plan', props.plan);
  }
};

const refreshPlan = () => {
  if (props.plan) {
    logger.info('刷新测试计划', { planId: props.plan.id }, 'component');
    emit('refresh-plan', props.plan);
  }
};
</script>

<style scoped>
/* 滚动条样式 */
.max-h-80::-webkit-scrollbar {
  width: 6px;
}

.max-h-80::-webkit-scrollbar-track {
  background: #f1f5f9;
  border-radius: 3px;
}

.max-h-80::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 3px;
}

.max-h-80::-webkit-scrollbar-thumb:hover {
  background: #94a3b8;
}

/* 动画效果 */
.border-4.border-t-blue-600 {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 步骤悬停效果 */
.hover\:bg-gray-50:hover {
  background-color: #f9fafb;
  transform: translateX(2px);
  transition: all 0.2s ease;
}

/* 响应式调整 */
@media (max-width: 640px) {
  .space-x-3 > * + * {
    margin-left: 0.75rem;
  }
}
</style>