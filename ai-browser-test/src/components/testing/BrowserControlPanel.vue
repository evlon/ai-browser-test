<template>
  <div class="bg-white rounded-lg shadow-sm border p-6 h-full">
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-xl font-semibold text-gray-900">浏览器控制</h2>
      <div class="flex items-center space-x-2">
        <div
          v-if="isExecuting"
          class="flex items-center space-x-1 text-sm text-red-600"
        >
          <div class="w-2 h-2 bg-red-600 rounded-full animate-pulse"></div>
          <span>执行中</span>
        </div>
        <div
          v-else-if="testExecution"
          class="flex items-center space-x-1 text-sm"
          :class="getExecutionStatusClass(testExecution.status)"
        >
          <div
            class="w-2 h-2 rounded-full"
            :class="getExecutionStatusDotClass(testExecution.status)"
          ></div>
          <span>{{ getExecutionStatusLabel(testExecution.status) }}</span>
        </div>
        <div v-else class="text-sm text-gray-500">
          待机
        </div>
      </div>
    </div>

    <!-- 测试执行信息 -->
    <div v-if="testExecution" class="mb-6">
      <div class="bg-gray-50 rounded-lg p-4 border">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-medium text-gray-900">执行信息</h3>
          <span
            class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
            :class="getExecutionStatusBadgeClass(testExecution.status)"
          >
            {{ getExecutionStatusLabel(testExecution.status) }}
          </span>
        </div>
        
        <div class="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span class="text-gray-500">执行ID:</span>
            <p class="font-mono text-xs text-gray-900 mt-1">{{ testExecution.id }}</p>
          </div>
          <div>
            <span class="text-gray-500">开始时间:</span>
            <p class="text-gray-900 mt-1">{{ formatDate(testExecution.startTime) }}</p>
          </div>
          <div v-if="testExecution.endTime">
            <span class="text-gray-500">结束时间:</span>
            <p class="text-gray-900 mt-1">{{ formatDate(testExecution.endTime) }}</p>
          </div>
          <div>
            <span class="text-gray-500">当前步骤:</span>
            <p class="text-gray-900 mt-1">
              {{ (testExecution.currentStep || 0) + 1 }} / {{ getTotalSteps() }}
            </p>
          </div>
        </div>
        
        <!-- 进度条 -->
        <div class="mt-4">
          <div class="flex items-center justify-between text-sm text-gray-600 mb-1">
            <span>执行进度</span>
            <span>{{ Math.round(((testExecution.currentStep || 0) / getTotalSteps()) * 100) }}%</span>
          </div>
          <div class="w-full bg-gray-200 rounded-full h-2">
            <div
              class="bg-blue-600 h-2 rounded-full transition-all duration-300"
              :style="{ width: `${((testExecution.currentStep || 0) / getTotalSteps()) * 100}%` }"
            ></div>
          </div>
        </div>
      </div>
    </div>

    <!-- 控制按钮 -->
    <div v-if="testExecution" class="mb-6">
      <div class="flex space-x-3">
        <button
          v-if="isExecuting"
          @click="handleStop"
          class="flex-1 flex justify-center items-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
        >
          <svg class="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
            <path
              fill-rule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z"
              clip-rule="evenodd"
            />
          </svg>
          停止测试
        </button>
        
        <button
          v-if="testExecution.status === 'completed'"
          @click="exportResults"
          class="flex-1 flex justify-center items-center py-2.5 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
        >
          <svg class="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
            <path
              fill-rule="evenodd"
              d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
              clip-rule="evenodd"
            />
          </svg>
          导出结果
        </button>
      </div>
    </div>

    <!-- 执行日志 -->
    <div v-if="testExecution" class="flex-1 mb-6">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-medium text-gray-900">执行日志</h3>
        <button
          @click="clearLogs"
          class="text-xs text-gray-500 hover:text-gray-700 focus:outline-none"
        >
          清空
        </button>
      </div>
      
      <div class="bg-black rounded-lg p-4 h-48 overflow-y-auto">
        <div
          v-for="(log, index) in testExecution.logs"
          :key="index"
          class="text-sm font-mono text-green-400 mb-1"
        >
          {{ log }}
        </div>
        <div
          v-if="isExecuting"
          class="text-sm font-mono text-yellow-400 animate-pulse"
        >
          {{ formatCurrentTime() }} 正在执行步骤 {{ (testExecution.currentStep || 0) + 1 }}...
        </div>
      </div>
    </div>

    <!-- 生成的脚本 -->
    <div v-if="generatedScript" class="flex-1">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-medium text-gray-900">生成的测试脚本</h3>
        <div class="flex space-x-2">
          <button
            @click="copyScript"
            class="text-xs text-blue-600 hover:text-blue-800 focus:outline-none"
          >
            复制
          </button>
          <button
            @click="downloadScript"
            class="text-xs text-green-600 hover:text-green-800 focus:outline-none"
          >
            下载
          </button>
        </div>
      </div>
      
      <div class="bg-gray-900 rounded-lg p-4 h-64 overflow-y-auto">
        <pre class="text-sm text-gray-300 whitespace-pre-wrap font-mono">
{{ generatedScript.code }}
        </pre>
      </div>
      
      <div class="mt-3 text-xs text-gray-500">
        <div class="flex items-center justify-between">
          <span>语言: {{ generatedScript.language }}</span>
          <span>生成时间: {{ formatDate(generatedScript.metadata.generatedAt) }}</span>
        </div>
        <div class="mt-1">
          提供商: {{ generatedScript.metadata.provider }} | 版本: {{ generatedScript.metadata.version }}
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="flex flex-col items-center justify-center py-12">
      <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <svg class="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
          <path
            fill-rule="evenodd"
            d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
            clip-rule="evenodd"
          />
        </svg>
      </div>
      <h3 class="text-lg font-medium text-gray-900 mb-2">暂无执行记录</h3>
      <p class="text-sm text-gray-500 text-center max-w-sm">
        执行测试后将显示详细的日志和生成的脚本
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { TestExecution, GeneratedScript } from '@/types/testing';
import { useUIStore } from '@/stores/ui';
import { logger } from '@/utils/logger';

interface Props {
  testExecution: TestExecution | null;
  generatedScript: GeneratedScript | null;
  isExecuting?: boolean;
}

interface Emits {
  (e: 'stop-test'): void;
  (e: 'export-results', execution: TestExecution): void;
  (e: 'clear-logs'): void;
}

const props = withDefaults(defineProps<Props>(), {
  isExecuting: false,
});

const emit = defineEmits<Emits>();

const uiStore = useUIStore();

// 方法
const formatDate = (date: Date): string => {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
};

const formatCurrentTime = (): string => {
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date());
};

const getTotalSteps = (): number => {
  // 这里应该从plan中获取步骤数，暂时使用固定值
  return props.testExecution?.results?.length || 0;
};

const getExecutionStatusLabel = (status: string): string => {
  const labels: Record<string, string> = {
    pending: '等待中',
    running: '执行中',
    completed: '已完成',
    failed: '已失败',
    stopped: '已停止',
  };
  return labels[status] || status;
};

const getExecutionStatusClass = (status: string): string => {
  const classes: Record<string, string> = {
    pending: 'text-gray-600',
    running: 'text-red-600',
    completed: 'text-green-600',
    failed: 'text-red-600',
    stopped: 'text-yellow-600',
  };
  return classes[status] || 'text-gray-600';
};

const getExecutionStatusDotClass = (status: string): string => {
  const classes: Record<string, string> = {
    pending: 'bg-gray-400',
    running: 'bg-red-600',
    completed: 'bg-green-600',
    failed: 'bg-red-600',
    stopped: 'bg-yellow-600',
  };
  return classes[status] || 'bg-gray-400';
};

const getExecutionStatusBadgeClass = (status: string): string => {
  const classes: Record<string, string> = {
    pending: 'bg-gray-100 text-gray-800',
    running: 'bg-red-100 text-red-800',
    completed: 'bg-green-100 text-green-800',
    failed: 'bg-red-100 text-red-800',
    stopped: 'bg-yellow-100 text-yellow-800',
  };
  return classes[status] || 'bg-gray-100 text-gray-800';
};

const handleStop = () => {
  logger.info('停止测试执行', { executionId: props.testExecution?.id }, 'component');
  emit('stop-test');
};

const exportResults = () => {
  if (props.testExecution) {
    logger.info('导出测试结果', { executionId: props.testExecution.id }, 'component');
    emit('export-results', props.testExecution);
  }
};

const clearLogs = () => {
  if (props.testExecution) {
    logger.info('清空执行日志', { executionId: props.testExecution.id }, 'component');
    emit('clear-logs');
  }
};

const copyScript = () => {
  if (props.generatedScript) {
    navigator.clipboard.writeText(props.generatedScript.code).then(() => {
      uiStore.showSuccess('复制成功', '测试脚本已复制到剪贴板');
      logger.info('复制测试脚本', { 
        language: props.generatedScript.language,
        lineCount: props.generatedScript.code.split('\n').length
      }, 'component');
    }).catch(() => {
      uiStore.showError('复制失败', '无法访问剪贴板');
    });
  }
};

const downloadScript = () => {
  if (props.generatedScript) {
    const blob = new Blob([props.generatedScript.code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `test-script-${Date.now()}.${props.generatedScript.language}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    uiStore.showSuccess('下载成功', '测试脚本已开始下载');
    logger.info('下载测试脚本', {
      filename: a.download,
      language: props.generatedScript.language
    }, 'component');
  }
};
</script>

<style scoped>
/* 滚动条样式 */
.h-48::-webkit-scrollbar,
.h-64::-webkit-scrollbar {
  width: 6px;
}

.h-48::-webkit-scrollbar-track,
.h-64::-webkit-scrollbar-track {
  background: #1f2937;
  border-radius: 3px;
}

.h-48::-webkit-scrollbar-thumb,
.h-64::-webkit-scrollbar-thumb {
  background: #4b5563;
  border-radius: 3px;
}

.h-48::-webkit-scrollbar-thumb:hover,
.h-64::-webkit-scrollbar-thumb:hover {
  background: #6b7280;
}

/* 代码高亮 */
pre {
  line-height: 1.4;
  tab-size: 2;
}

/* 动画效果 */
.animate-pulse {
  animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

/* 进度条动画 */
.bg-blue-600 {
  transition: width 0.3s ease-in-out;
}

/* 悬停效果 */
button:hover {
  transform: translateY(-1px);
  transition: all 0.2s ease;
}

button:active {
  transform: translateY(0);
}

/* 响应式调整 */
@media (max-width: 640px) {
  .grid-cols-2 {
    grid-template-columns: 1fr;
  }
  
  .space-x-3 > * + * {
    margin-left: 0.75rem;
  }
}
</style>