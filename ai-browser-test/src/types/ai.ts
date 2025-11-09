// AI相关类型定义

export interface AIRequest {
  prompt: string;
  model: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  stop?: string[];
}

export interface AIResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: AIChoice[];
  usage: AIUsage;
}

export interface AIChoice {
  index: number;
  message: AIMessage;
  finishReason: 'stop' | 'length' | 'content_filter' | 'function_call' | 'tool_calls';
}

export interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  name?: string;
}

export interface AIUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface TestPlanRequest {
  url: string;
  description: string;
  requirements: string;
  constraints?: {
    maxSteps?: number;
    includeAssertions?: boolean;
    includeScreenshots?: boolean;
    timeout?: number;
  };
}

export interface TestCaseOptimizationRequest {
  testCases: string[];
  feedback: string;
  context: {
    browser: string;
    viewport: string;
    performance?: string;
  };
}

export interface PageAnalysisRequest {
  html: string;
  url: string;
  viewport: { width: number; height: number };
  userAgent: string;
}

export interface AIProviderConfig {
  name: 'deepseek' | 'minimax';
  apiKey: string;
  baseURL: string;
  model: string;
  timeout: number;
  maxRetries: number;
}

export interface AIError {
  code: string;
  message: string;
  details?: any;
  timestamp: Date;
}

export interface AIPromptTemplate {
  name: string;
  description: string;
  systemPrompt: string;
  userPrompt: string;
  parameters: {
    required: string[];
    optional: string[];
  };
  example?: {
    input: any;
    output: any;
  };
}

// Prompt模板
export const AI_PROMPTS = {
  TEST_PLAN_GENERATION: {
    name: 'test-plan-generation',
    description: '生成测试计划',
    systemPrompt: `你是一个专业的自动化测试专家。你的任务是根据用户提供的网站信息和测试需求，生成详细的测试计划。

请生成结构化的测试计划，包括：
1. 测试目标
2. 测试范围
3. 详细的测试步骤
4. 预期的结果和断言

要求：
- 步骤要具体、可执行
- 包含适当的等待和验证
- 考虑页面加载时间和用户交互
- 生成5-8个测试步骤`,
    
    userPrompt: `请为以下网站生成测试计划：

网站URL: {url}
测试需求: {description}
具体要求: {requirements}

请生成结构化的测试计划。`,

    parameters: {
      required: ['url', 'description', 'requirements'],
      optional: ['maxSteps', 'includeAssertions', 'includeScreenshots']
    }
  },

  TEST_CASE_OPTIMIZATION: {
    name: 'test-case-optimization',
    description: '优化测试用例',
    systemPrompt: `你是一个专业的自动化测试优化专家。你的任务是根据反馈和执行情况优化测试用例。

请分析当前测试用例的问题，并提供改进建议。`,
    
    userPrompt: `请优化以下测试用例：

原始测试用例: {testCases}
执行反馈: {feedback}
执行环境: {context}

请提供优化后的测试用例。`,

    parameters: {
      required: ['testCases', 'feedback', 'context'],
      optional: ['performance']
    }
  },

  PAGE_ANALYSIS: {
    name: 'page-analysis',
    description: '分析页面结构',
    systemPrompt: `你是一个页面结构分析专家。你的任务是从HTML代码中识别页面元素、布局和交互点。

请分析页面结构，包括：
1. 主要功能区域
2. 交互元素（按钮、输入框、链接等）
3. 页面结构层次
4. 潜在的选择器`,

    userPrompt: `请分析以下页面的HTML结构：

页面URL: {url}
HTML代码: {html}
视口大小: {viewport}
用户代理: {userAgent}

请提供页面分析结果。`,

    parameters: {
      required: ['url', 'html', 'viewport', 'userAgent'],
      optional: []
    }
  }
} as const;
