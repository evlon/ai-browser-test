<template>
  <div class="bg-white rounded-lg shadow-sm border p-6">
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-xl font-semibold text-gray-900">测试需求输入</h2>
      <div class="flex items-center space-x-2">
        <div class="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
        <span class="text-sm text-gray-500">准备就绪</span>
      </div>
    </div>

    <form @submit.prevent="handleSubmit" class="space-y-6">
      <!-- 目标URL -->
      <div>
        <label for="url" class="block text-sm font-medium text-gray-700 mb-2">
          目标网站URL *
        </label>
        <div class="relative">
          <input
            id="url"
            v-model="localRequirement.url"
            type="url"
            required
            placeholder="https://example.com"
            class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            :class="{ 'border-red-300 focus:border-red-500 focus:ring-red-500': urlError }"
            @blur="validateUrl"
          />
          <div class="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
            <svg
              v-if="localRequirement.url && isValidUrl"
              class="h-5 w-5 text-green-500"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fill-rule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clip-rule="evenodd"
              />
            </svg>
          </div>
        </div>
        <p v-if="urlError" class="mt-1 text-sm text-red-600">{{ urlError }}</p>
      </div>

      <!-- 测试描述 -->
      <div>
        <label for="description" class="block text-sm font-medium text-gray-700 mb-2">
          测试描述 *
        </label>
        <textarea
          id="description"
          v-model="localRequirement.description"
          required
          rows="3"
          placeholder="请描述您希望测试的具体功能或场景..."
          class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
          @blur="validateDescription"
        ></textarea>
        <p class="mt-1 text-sm text-gray-500">
          详细描述有助于AI生成更准确的测试计划
        </p>
        <p v-if="descriptionError" class="mt-1 text-sm text-red-600">{{ descriptionError }}</p>
      </div>

      <!-- 测试步骤 -->
      <div>
        <div class="flex items-center justify-between mb-2">
          <label class="block text-sm font-medium text-gray-700">
            特定测试步骤
          </label>
          <button
            type="button"
            @click="addStep"
            class="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <svg class="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
              <path
                fill-rule="evenodd"
                d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"
                clip-rule="evenodd"
              />
            </svg>
            添加步骤
          </button>
        </div>
        
        <div class="space-y-2">
          <div
            v-for="(step, index) in localRequirement.steps"
            :key="index"
            class="flex items-start space-x-3"
          >
            <div class="flex-shrink-0">
              <span class="inline-flex items-center justify-center w-6 h-6 bg-gray-100 text-gray-600 text-xs font-medium rounded-full">
                {{ index + 1 }}
              </span>
            </div>
            <div class="flex-1">
              <input
                v-model="localRequirement.steps[index]"
                type="text"
                placeholder="输入测试步骤..."
                class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
            </div>
            <div class="flex-shrink-0">
              <button
                type="button"
                @click="removeStep(index)"
                class="text-red-600 hover:text-red-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fill-rule="evenodd"
                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                    clip-rule="evenodd"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
        
        <p class="mt-1 text-sm text-gray-500">
          添加特定的测试步骤（可选，AI会基于描述自动生成）
        </p>
      </div>

      <!-- 断言 -->
      <div>
        <div class="flex items-center justify-between mb-2">
          <label class="block text-sm font-medium text-gray-700">
            验证断言
          </label>
          <button
            type="button"
            @click="addAssertion"
            class="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-green-700 bg-green-100 hover:bg-green-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
          >
            <svg class="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
              <path
                fill-rule="evenodd"
                d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"
                clip-rule="evenodd"
              />
            </svg>
            添加断言
          </button>
        </div>
        
        <div class="space-y-2">
          <div
            v-for="(assertion, index) in localRequirement.assertions"
            :key="index"
            class="flex items-start space-x-3"
          >
            <div class="flex-shrink-0">
              <svg class="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fill-rule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clip-rule="evenodd"
                />
              </svg>
            </div>
            <div class="flex-1">
              <input
                v-model="localRequirement.assertions[index]"
                type="text"
                placeholder="输入验证条件..."
                class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
            </div>
            <div class="flex-shrink-0">
              <button
                type="button"
                @click="removeAssertion(index)"
                class="text-red-600 hover:text-red-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fill-rule="evenodd"
                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                    clip-rule="evenodd"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
        
        <p class="mt-1 text-sm text-gray-500">
          添加验证条件以确保测试的正确性
        </p>
      </div>

      <!-- 提交按钮 -->
      <div class="pt-4 border-t">
        <button
          type="submit"
          :disabled="!isValid || isLoading"
          class="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
        >
          <svg
            v-if="isLoading"
            class="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span v-else class="mr-2">
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fill-rule="evenodd"
                d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z"
                clip-rule="evenodd"
              />
            </svg>
          </span>
          {{ isLoading ? '正在生成测试计划...' : '生成AI测试计划' }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import type { TestRequirement } from '@/types/testing';
import { useUIStore } from '@/stores/ui';
import { logger } from '@/utils/logger';

interface Props {
  modelValue: TestRequirement;
  isLoading?: boolean;
}

interface Emits {
  (e: 'update:modelValue', value: TestRequirement): void;
  (e: 'generate-plan', value: TestRequirement): void;
  (e: 'validate', value: { isValid: boolean; errors: Record<string, string> }): void;
}

const props = withDefaults(defineProps<Props>(), {
  isLoading: false,
});

const emit = defineEmits<Emits>();

const uiStore = useUIStore();

// 本地状态
const localRequirement = ref<TestRequirement>({
  url: '',
  description: '',
  steps: [],
  assertions: [],
});

// 验证状态
const urlError = ref('');
const descriptionError = ref('');

// 计算属性
const isValidUrl = computed(() => {
  if (!localRequirement.value.url) return false;
  try {
    new URL(localRequirement.value.url);
    return true;
  } catch {
    return false;
  }
});

const isValid = computed(() => {
  return (
    isValidUrl.value &&
    localRequirement.value.description.trim().length > 0
  );
});

// 验证方法
const validateUrl = () => {
  if (!localRequirement.value.url) {
    urlError.value = '请输入目标网站URL';
  } else if (!isValidUrl.value) {
    urlError.value = '请输入有效的URL地址';
  } else {
    urlError.value = '';
  }
};

const validateDescription = () => {
  const desc = localRequirement.value.description.trim();
  if (!desc) {
    descriptionError.value = '请输入测试描述';
  } else if (desc.length < 10) {
    descriptionError.value = '测试描述至少需要10个字符';
  } else {
    descriptionError.value = '';
  }
};

// 步骤操作
const addStep = () => {
  localRequirement.value.steps.push('');
};

const removeStep = (index: number) => {
  localRequirement.value.steps.splice(index, 1);
};

// 断言操作
const addAssertion = () => {
  localRequirement.value.assertions.push('');
};

const removeAssertion = (index: number) => {
  localRequirement.value.assertions.splice(index, 1);
};

// 验证并提交
const handleSubmit = () => {
  // 验证所有字段
  validateUrl();
  validateDescription();

  const errors: Record<string, string> = {};
  if (urlError.value) errors.url = urlError.value;
  if (descriptionError.value) errors.description = descriptionError.value;

  emit('validate', { isValid: isValid.value, errors });

  if (isValid.value) {
    // 清理空值
    const cleanRequirement = {
      ...localRequirement.value,
      steps: localRequirement.value.steps.filter(step => step.trim().length > 0),
      assertions: localRequirement.value.assertions.filter(assertion => assertion.trim().length > 0),
    };

    logger.info('生成测试计划请求', {
      url: cleanRequirement.url,
      stepCount: cleanRequirement.steps.length,
      assertionCount: cleanRequirement.assertions.length,
    }, 'component');

    emit('generate-plan', cleanRequirement);
  } else {
    uiStore.showError('验证失败', '请检查输入信息的有效性');
  }
};

// 监听数据变化
watch(
  () => props.modelValue,
  (newValue) => {
    localRequirement.value = { ...newValue };
  },
  { deep: true, immediate: true }
);

watch(
  () => localRequirement.value,
  (newValue) => {
    emit('update:modelValue', { ...newValue });
  },
  { deep: true }
);

// 组件挂载时设置默认值
onMounted(() => {
  if (!localRequirement.value.url) {
    localRequirement.value.url = 'https://';
  }
});

// 快捷键支持
const handleKeydown = (event: KeyboardEvent) => {
  if (event.ctrlKey && event.key === 'Enter') {
    event.preventDefault();
    if (isValid.value && !props.isLoading) {
      handleSubmit();
    }
  }
};

onMounted(() => {
  document.addEventListener('keydown', handleKeydown);
});

onMounted(() => {
  document.removeEventListener('keydown', handleKeydown);
});
</script>

<style scoped>
/* 动画效果 */
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from, .fade-leave-to {
  opacity: 0;
}

/* 输入框聚焦效果 */
input:focus, textarea:focus {
  transform: translateY(-1px);
  transition: all 0.2s ease;
}

/* 按钮悬停效果 */
button:not(:disabled):hover {
  transform: translateY(-1px);
  transition: all 0.2s ease;
}

button:disabled {
  transform: none;
}

/* 响应式调整 */
@media (max-width: 640px) {
  .space-x-3 > * + * {
    margin-left: 0.5rem;
  }
}
</style>