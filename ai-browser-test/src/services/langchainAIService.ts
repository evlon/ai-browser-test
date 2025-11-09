import { ChatOpenAI } from '@langchain/openai';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { RunnableSequence } from '@langchain/core/runnables';
import { configManager } from '@/config/env';
import { logger } from '@/utils/logger';
import { AppError } from '@/utils/errorHandler';
import type {
  TestPlanRequest,
  TestPlan,
  TestCaseOptimizationRequest,
  TestStep,
} from '@/types/ai';

// LangChain支持的AI提供商配置
export interface LangChainProviderConfig {
  name: 'openai' | 'anthropic' | 'azure_openai' | 'custom';
  apiKey: string;
  baseURL?: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
  timeout?: number;
  maxRetries?: number;
}

// 支持的AI提供商映射
export const PROVIDER_MAPPING = {
  deepseek: {
    name: 'openai' as const,
    baseURL: 'https://api.deepseek.com',
    model: 'deepseek-chat',
  },
  minimax: {
    name: 'openai' as const,
    baseURL: 'https://api.minimax.chat',
    model: 'abab6.5s-chat',
  }
} as const;

export class LangChainAIService {
  private chatModel: ChatOpenAI | null = null;
  private currentProvider: string | null = null;

  async initialize(): Promise<void> {
    try {
      const config = configManager.getCurrentProviderConfig();
      await this.switchProvider(config.name as 'deepseek' | 'minimax');
      logger.info('LangChain AI服务初始化完成', { provider: config.name }, 'ai');
    } catch (error) {
      logger.error('LangChain AI服务初始化失败', { error: (error as Error).message }, 'ai');
      throw new AppError(
        `LangChain AI服务初始化失败: ${(error as Error).message}`,
        'AI_INIT_ERROR',
        'ai'
      );
    }
  }

  async switchProvider(provider: 'deepseek' | 'minimax'): Promise<void> {
    const config = configManager.getCurrentProviderConfig();
    const providerMapping = PROVIDER_MAPPING[provider];
    
    if (!providerMapping) {
      throw new AppError(`不支持的AI提供商: ${provider}`, 'UNSUPPORTED_PROVIDER', 'ai');
    }

    // 创建LangChain聊天模型
    this.chatModel = new ChatOpenAI({
      apiKey: config.apiKey,
      model: providerMapping.model,
      temperature: 0.7,
      maxTokens: 2000,
      maxRetries: config.retryAttempts,
      timeout: config.timeout,
      configuration: {
        baseURL: providerMapping.baseURL,
      },
    });

    this.currentProvider = provider;
    logger.info('切换AI提供商', { from: this.currentProvider, to: provider }, 'ai');
  }

  async generateTestPlan(request: TestPlanRequest): Promise<TestPlan> {
    if (!this.chatModel) {
      throw new AppError('AI服务未初始化', 'AI_NOT_INITIALIZED', 'ai');
    }

    try {
      // 创建测试计划生成提示模板
      const prompt = ChatPromptTemplate.fromTemplate(`
你是一个专业的自动化测试专家。请为以下网站生成详细的测试计划：

网站URL: {url}
测试需求: {description}
具体要求: {requirements}

请生成结构化的测试计划，包括：
1. 测试目标
2. 测试范围
3. 详细的测试步骤（5-8个步骤）
4. 预期的结果和断言

要求：
- 步骤要具体、可执行
- 包含适当的等待和验证
- 考虑页面加载时间和用户交互
- 返回JSON格式的测试计划
      `);

      const outputParser = new StringOutputParser();
      const chain = RunnableSequence.from([prompt, this.chatModel, outputParser]);

      const result = await chain.invoke({
        url: request.url,
        description: request.description,
        requirements: request.requirements,
      });

      return this.parseTestPlan(result, request);
    } catch (error) {
      logger.error('测试计划生成失败', { error: (error as Error).message }, 'ai');
      throw new AppError(
        `测试计划生成失败: ${(error as Error).message}`,
        'AI_GENERATION_ERROR',
        'ai'
      );
    }
  }

  async optimizeTestCases(request: TestCaseOptimizationRequest): Promise<TestStep[]> {
    if (!this.chatModel) {
      throw new AppError('AI服务未初始化', 'AI_NOT_INITIALIZED', 'ai');
    }

    try {
      const prompt = ChatPromptTemplate.fromTemplate(`
你是一个专业的自动化测试优化专家。请根据反馈优化以下测试用例：

原始测试用例: {testCases}
执行反馈: {feedback}
执行环境: {context}

请提供优化后的测试用例，确保：
- 提高测试的稳定性和可靠性
- 优化选择器和等待策略
- 考虑边界情况和异常处理
- 返回JSON格式的优化后测试步骤
      `);

      const outputParser = new StringOutputParser();
      const chain = RunnableSequence.from([prompt, this.chatModel, outputParser]);

      const result = await chain.invoke({
        testCases: JSON.stringify(request.testCases, null, 2),
        feedback: request.feedback,
        context: JSON.stringify(request.context),
      });

      return this.parseTestSteps(result);
    } catch (error) {
      logger.error('测试用例优化失败', { error: (error as Error).message }, 'ai');
      throw new AppError(
        `测试用例优化失败: ${(error as Error).message}`,
        'AI_OPTIMIZATION_ERROR',
        'ai'
      );
    }
  }

  async testConnection(): Promise<boolean> {
    if (!this.chatModel) {
      await this.initialize();
    }

    try {
      // 使用LangChain的简单测试
      const prompt = ChatPromptTemplate.fromTemplate('请回复"pong"');
      const outputParser = new StringOutputParser();
      const chain = RunnableSequence.from([prompt, this.chatModel, outputParser]);

      const result = await chain.invoke({});
      return result.toLowerCase().includes('pong');
    } catch (error) {
      logger.error('AI服务连接测试失败', { error: (error as Error).message }, 'ai');
      return false;
    }
  }

  private parseTestPlan(content: string, request: TestPlanRequest): TestPlan {
    try {
      // 简单的JSON解析，如果失败则使用默认逻辑
      let parsed;
      try {
        parsed = JSON.parse(content);
      } catch {
        // 如果JSON解析失败，使用文本解析
        return this.parseTextTestPlan(content, request);
      }

      // 验证解析结果并转换为TestPlan格式
      return {
        id: `plan-${Date.now()}`,
        title: parsed.title || `${request.description} - 测试计划`,
        description: request.description,
        targetUrl: request.url,
        steps: this.parseStepsFromObject(parsed.steps || []),
        createdAt: new Date(),
        provider: this.currentProvider || 'unknown',
      };
    } catch (error) {
      throw new AppError(`测试计划解析失败: ${(error as Error).message}`, 'PARSING_ERROR', 'ai');
    }
  }

  private parseTextTestPlan(content: string, request: TestPlanRequest): TestPlan {
    const lines = content.split('\n').filter(line => line.trim());
    const steps: TestStep[] = [];
    
    let stepCount = 0;
    for (const line of lines) {
      if (line.includes('步骤') || line.includes('step') || line.includes('Step')) {
        stepCount++;
        steps.push({
          id: `step-${stepCount}`,
          order: stepCount,
          action: this.extractAction(line),
          selector: this.extractSelector(line),
          description: line.trim(),
          value: this.extractValue(line),
          timeout: 10000,
        });
      }
    }

    // 如果没有提取到步骤，生成默认步骤
    if (steps.length === 0) {
      steps.push(
        {
          id: 'step-1',
          order: 1,
          action: 'navigate',
          value: request.url,
          description: `导航到 ${request.url}`,
          timeout: 30000,
        },
        {
          id: 'step-2',
          order: 2,
          action: 'wait',
          value: '5000',
          description: '等待页面加载',
          timeout: 10000,
        },
        {
          id: 'step-3',
          order: 3,
          action: 'screenshot',
          description: '截图验证',
          timeout: 5000,
        }
      );
    }

    return {
      id: `plan-${Date.now()}`,
      title: `${request.description} - 测试计划`,
      description: request.description,
      targetUrl: request.url,
      steps,
      createdAt: new Date(),
      provider: this.currentProvider || 'unknown',
    };
  }

  private parseStepsFromObject(stepsData: any[]): TestStep[] {
    return stepsData.map((step, index) => ({
      id: step.id || `step-${index + 1}`,
      order: step.order || index + 1,
      action: step.action || 'navigate',
      selector: step.selector,
      description: step.description || step.name || `步骤 ${index + 1}`,
      value: step.value,
      timeout: step.timeout || 10000,
    }));
  }

  private parseTestSteps(content: string): TestStep[] {
    try {
      let parsed;
      try {
        parsed = JSON.parse(content);
      } catch {
        return this.parseTextTestSteps(content);
      }

      return this.parseStepsFromObject(Array.isArray(parsed) ? parsed : parsed.steps || []);
    } catch (error) {
      throw new AppError(`测试步骤解析失败: ${(error as Error).message}`, 'PARSING_ERROR', 'ai');
    }
  }

  private parseTextTestSteps(content: string): TestStep[] {
    const lines = content.split('\n').filter(line => line.trim());
    const steps: TestStep[] = [];
    let stepCount = 0;

    for (const line of lines) {
      if (line.includes('步骤') || line.includes('step')) {
        stepCount++;
        steps.push({
          id: `opt-step-${stepCount}`,
          order: stepCount,
          action: this.extractAction(line),
          selector: this.extractSelector(line),
          description: line.trim(),
          value: this.extractValue(line),
          timeout: 10000,
        });
      }
    }

    return steps.length > 0 ? steps : [];
  }

  private extractAction(line: string): 'navigate' | 'click' | 'type' | 'wait' | 'screenshot' | 'assert' {
    const lowerLine = line.toLowerCase();
    if (lowerLine.includes('导航') || lowerLine.includes('navigate')) return 'navigate';
    if (lowerLine.includes('点击') || lowerLine.includes('click')) return 'click';
    if (lowerLine.includes('输入') || lowerLine.includes('type')) return 'type';
    if (lowerLine.includes('等待') || lowerLine.includes('wait')) return 'wait';
    if (lowerLine.includes('截图') || lowerLine.includes('screenshot')) return 'screenshot';
    if (lowerLine.includes('断言') || lowerLine.includes('assert')) return 'assert';
    return 'navigate';
  }

  private extractSelector(line: string): string | undefined {
    const selectorMatch = line.match(/["']([^"']+)["']/);
    return selectorMatch?.[1];
  }

  private extractValue(line: string): string | undefined {
    const valueMatch = line.match(/[:：]\s*["']?([^"'，,\n]+)["']?/);
    return valueMatch?.[1]?.trim();
  }

  getCurrentProvider(): string | null {
    return this.currentProvider;
  }
}

// 导出单例实例
export const langchainAIService = new LangChainAIService();