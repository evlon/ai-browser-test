// import type {
//   AIRequest,
//   AIResponse,
//   TestPlanRequest,
//   TestPlan,
//   TestCaseOptimizationRequest,
//   TestStep,
//   AIProviderConfig,
// } from '@/types/ai';
// import type { APIResponse } from '@/types/api';
// import { configManager } from '@/config/env';
// import { logger } from '@/utils/logger';
// import { errorHandler } from '@/utils/errorHandler';
// import { AppError } from '@/utils/errorHandler';
// import { AI_PROMPTS } from '@/types/ai';

// export interface AIProvider {
//   name: 'deepseek' | 'minimax';
//   config: AIProviderConfig;
//   generateTestPlan(request: TestPlanRequest): Promise<TestPlan>;
//   optimizeTestCases(request: TestCaseOptimizationRequest): Promise<TestStep[]>;
//   testConnection(): Promise<boolean>;
// }

// export class DeepseekProvider implements AIProvider {
//   name = 'deepseek' as const;
//   private config: AIProviderConfig;

//   constructor(config: AIProviderConfig) {
//     this.config = config;
//   }

//   async generateTestPlan(request: TestPlanRequest): Promise<TestPlan> {
//     try {
//       const prompt = AI_PROMPTS.TEST_PLAN_GENERATION.userPrompt
//         .replace('{url}', request.url)
//         .replace('{description}', request.description)
//         .replace('{requirements}', request.requirements);

//       const response = await this.callAPI({
//         model: this.config.model || 'deepseek-chat',
//         messages: [
//           {
//             role: 'system',
//             content: AI_PROMPTS.TEST_PLAN_GENERATION.systemPrompt,
//           },
//           {
//             role: 'user',
//             content: prompt,
//           },
//         ],
//         max_tokens: 2000,
//         temperature: 0.7,
//       });

//       const content = response.choices[0]?.message?.content || '';
//       return this.parseTestPlan(content, request);
//     } catch (error) {
//       logger.error('Deepseek测试计划生成失败', { error: (error as Error).message }, 'ai');
//       throw new AppError(
//         `Deepseek测试计划生成失败: ${(error as Error).message}`,
//         'AI_GENERATION_ERROR',
//         'ai'
//       );
//     }
//   }

//   async optimizeTestCases(request: TestCaseOptimizationRequest): Promise<TestStep[]> {
//     try {
//       const prompt = AI_PROMPTS.TEST_CASE_OPTIMIZATION.userPrompt
//         .replace('{testCases}', JSON.stringify(request.testCases, null, 2))
//         .replace('{feedback}', request.feedback)
//         .replace('{context}', JSON.stringify(request.context));

//       const response = await this.callAPI({
//         model: this.config.model || 'deepseek-chat',
//         messages: [
//           {
//             role: 'system',
//             content: AI_PROMPTS.TEST_CASE_OPTIMIZATION.systemPrompt,
//           },
//           {
//             role: 'user',
//             content: prompt,
//           },
//         ],
//         max_tokens: 1500,
//         temperature: 0.5,
//       });

//       const content = response.choices[0]?.message?.content || '';
//       return this.parseTestSteps(content);
//     } catch (error) {
//       logger.error('Deepseek测试用例优化失败', { error: (error as Error).message }, 'ai');
//       throw new AppError(
//         `Deepseek测试用例优化失败: ${(error as Error).message}`,
//         'AI_OPTIMIZATION_ERROR',
//         'ai'
//       );
//     }
//   }

//   private async callAPI(request: AIRequest): Promise<AIResponse> {
//     // 检查API密钥是否有效
//     if (!this.config.apiKey || this.config.apiKey.trim() === '') {
//       throw new AppError('API密钥未配置，请先配置有效的API密钥', 'API_KEY_MISSING', 'ai');
//     }

//     const response = await errorHandler.retry(
//       async () => {
//         const res = await fetch(this.config.baseURL + '/chat/completions', {
//           method: 'POST',
//           headers: {
//             'Content-Type': 'application/json',
//             'Authorization': `Bearer ${this.config.apiKey}`,
//           },
//           body: JSON.stringify(request),
//         });

//         if (!res.ok) {
//           // 401错误直接抛出，不重试
//           if (res.status === 401) {
//             throw new AppError('API密钥无效或未授权，请检查API密钥配置', 'API_UNAUTHORIZED', 'ai');
//           }
//           throw new AppError(`API请求失败: ${res.status} ${res.statusText}`, 'API_ERROR', 'ai');
//         }

//         return (await res.json()) as AIResponse;
//       },
//       { 
//         maxAttempts: this.config.maxRetries,
//         // 对于401错误不重试
//         shouldRetry: (error: Error) => !error.message.includes('API_UNAUTHORIZED')
//       },
//       'deepseek-api'
//     );

//     return response;
//   }

//   private parseTestPlan(content: string, request: TestPlanRequest): TestPlan {
//     try {
//       // 简单的文本解析，提取测试步骤
//       const lines = content.split('\n').filter(line => line.trim());
//       const steps: TestStep[] = [];
      
//       let stepCount = 0;
//       for (const line of lines) {
//         if (line.includes('步骤') || line.includes('step') || line.includes('Step')) {
//           stepCount++;
//           steps.push({
//             id: `step-${stepCount}`,
//             order: stepCount,
//             action: this.extractAction(line),
//             selector: this.extractSelector(line),
//             description: line.trim(),
//             value: this.extractValue(line),
//             timeout: 10000,
//           });
//         }
//       }

//       // 如果没有提取到步骤，生成默认步骤
//       if (steps.length === 0) {
//         steps.push(
//           {
//             id: 'step-1',
//             order: 1,
//             action: 'navigate',
//             value: request.url,
//             description: `导航到 ${request.url}`,
//             timeout: 30000,
//           },
//           {
//             id: 'step-2',
//             order: 2,
//             action: 'wait',
//             value: '5000',
//             description: '等待页面加载',
//             timeout: 10000,
//           },
//           {
//             id: 'step-3',
//             order: 3,
//             action: 'screenshot',
//             description: '截图验证',
//             timeout: 5000,
//           }
//         );
//       }

//       return {
//         id: `plan-${Date.now()}`,
//         title: `${request.description} - 测试计划`,
//         description: request.description,
//         targetUrl: request.url,
//         steps,
//         createdAt: new Date(),
//         provider: 'deepseek',
//       };
//     } catch (error) {
//       throw new AppError(`测试计划解析失败: ${(error as Error).message}`, 'PARSING_ERROR', 'ai');
//     }
//   }

//   private parseTestSteps(content: string): TestStep[] {
//     try {
//       const lines = content.split('\n').filter(line => line.trim());
//       const steps: TestStep[] = [];
//       let stepCount = 0;

//       for (const line of lines) {
//         if (line.includes('步骤') || line.includes('step')) {
//           stepCount++;
//           steps.push({
//             id: `opt-step-${stepCount}`,
//             order: stepCount,
//             action: this.extractAction(line),
//             selector: this.extractSelector(line),
//             description: line.trim(),
//             value: this.extractValue(line),
//             timeout: 10000,
//           });
//         }
//       }

//       return steps.length > 0 ? steps : [];
//     } catch (error) {
//       throw new AppError(`测试步骤解析失败: ${(error as Error).message}`, 'PARSING_ERROR', 'ai');
//     }
//   }

//   private extractAction(line: string): 'navigate' | 'click' | 'type' | 'wait' | 'screenshot' | 'assert' {
//     const lowerLine = line.toLowerCase();
//     if (lowerLine.includes('导航') || lowerLine.includes('navigate')) return 'navigate';
//     if (lowerLine.includes('点击') || lowerLine.includes('click')) return 'click';
//     if (lowerLine.includes('输入') || lowerLine.includes('type')) return 'type';
//     if (lowerLine.includes('等待') || lowerLine.includes('wait')) return 'wait';
//     if (lowerLine.includes('截图') || lowerLine.includes('screenshot')) return 'screenshot';
//     if (lowerLine.includes('断言') || lowerLine.includes('assert')) return 'assert';
//     return 'navigate';
//   }

//   private extractSelector(line: string): string | undefined {
//     const selectorMatch = line.match(/["']([^"']+)["']/);
//     return selectorMatch?.[1];
//   }

//   private extractValue(line: string): string | undefined {
//     const valueMatch = line.match(/[:：]\s*["']?([^"'，,\n]+)["']?/);
//     return valueMatch?.[1]?.trim();
//   }

//   async testConnection(): Promise<boolean> {
//     try {
//       // 发送一个简单的测试请求来验证API连接
//       const response = await this.callAPI({
//         model: this.config.model || 'deepseek-chat',
//         messages: [
//           {
//             role: 'system',
//             content: '你是一个测试助手，请回复"pong"',
//           },
//           {
//             role: 'user',
//             content: 'ping',
//           },
//         ],
//         max_tokens: 10,
//         temperature: 0.1,
//       });

//       const content = response.choices[0]?.message?.content || '';
//       return content.toLowerCase().includes('pong') || response.choices.length > 0;
//     } catch (error) {
//       logger.error('Deepseek连接测试失败', { error: (error as Error).message }, 'ai');
//       return false;
//     }
//   }
// }

// export class MinimaxProvider implements AIProvider {
//   name = 'minimax' as const;
//   private config: AIProviderConfig;

//   constructor(config: AIProviderConfig) {
//     this.config = config;
//   }

//   async generateTestPlan(request: TestPlanRequest): Promise<TestPlan> {
//     try {
//       const prompt = AI_PROMPTS.TEST_PLAN_GENERATION.userPrompt
//         .replace('{url}', request.url)
//         .replace('{description}', request.description)
//         .replace('{requirements}', request.requirements);

//       const response = await this.callAPI({
//         model: this.config.model || 'abab6.5s-chat',
//         messages: [
//           {
//             role: 'system',
//             content: AI_PROMPTS.TEST_PLAN_GENERATION.systemPrompt,
//           },
//           {
//             role: 'user',
//             content: prompt,
//           },
//         ],
//         max_tokens: 2000,
//         temperature: 0.7,
//       });

//       const content = response.choices[0]?.message?.content || '';
//       return this.parseTestPlan(content, request);
//     } catch (error) {
//       logger.error('MiniMax测试计划生成失败', { error: (error as Error).message }, 'ai');
//       throw new AppError(
//         `MiniMax测试计划生成失败: ${(error as Error).message}`,
//         'AI_GENERATION_ERROR',
//         'ai'
//       );
//     }
//   }

//   async optimizeTestCases(request: TestCaseOptimizationRequest): Promise<TestStep[]> {
//     try {
//       const prompt = AI_PROMPTS.TEST_CASE_OPTIMIZATION.userPrompt
//         .replace('{testCases}', JSON.stringify(request.testCases, null, 2))
//         .replace('{feedback}', request.feedback)
//         .replace('{context}', JSON.stringify(request.context));

//       const response = await this.callAPI({
//         model: this.config.model || 'abab6.5s-chat',
//         messages: [
//           {
//             role: 'system',
//             content: AI_PROMPTS.TEST_CASE_OPTIMIZATION.systemPrompt,
//           },
//           {
//             role: 'user',
//             content: prompt,
//           },
//         ],
//         max_tokens: 1500,
//         temperature: 0.5,
//       });

//       const content = response.choices[0]?.message?.content || '';
//       return this.parseTestSteps(content);
//     } catch (error) {
//       logger.error('MiniMax测试用例优化失败', { error: (error as Error).message }, 'ai');
//       throw new AppError(
//         `MiniMax测试用例优化失败: ${(error as Error).message}`,
//         'AI_OPTIMIZATION_ERROR',
//         'ai'
//       );
//     }
//   }

//   private async callAPI(request: AIRequest): Promise<AIResponse> {
//     const response = await errorHandler.retry(
//       async () => {
//         const res = await fetch(this.config.baseURL + '/v1/text/chatcompletion_v2', {
//           method: 'POST',
//           headers: {
//             'Content-Type': 'application/json',
//             'Authorization': `Bearer ${this.config.apiKey}`,
//           },
//           body: JSON.stringify(request),
//         });

//         if (!res.ok) {
//           throw new AppError(`API请求失败: ${res.status} ${res.statusText}`, 'API_ERROR', 'ai');
//         }

//         return (await res.json()) as AIResponse;
//       },
//       { maxAttempts: this.config.maxRetries },
//       'minimax-api'
//     );

//     return response;
//   }

//   private parseTestPlan(content: string, request: TestPlanRequest): TestPlan {
//     // 与Deepseek相同的解析逻辑
//     return {
//       id: `plan-${Date.now()}`,
//       title: `${request.description} - 测试计划`,
//       description: request.description,
//       targetUrl: request.url,
//       steps: [
//         {
//           id: 'step-1',
//           order: 1,
//           action: 'navigate',
//           value: request.url,
//           description: `导航到 ${request.url}`,
//           timeout: 30000,
//         },
//         {
//           id: 'step-2',
//           order: 2,
//           action: 'wait',
//           value: '5000',
//           description: '等待页面加载',
//           timeout: 10000,
//         },
//         {
//           id: 'step-3',
//           order: 3,
//           action: 'screenshot',
//           description: '截图验证',
//           timeout: 5000,
//         }
//       ],
//       createdAt: new Date(),
//       provider: 'minimax',
//     };
//   }

//   private parseTestSteps(content: string): TestStep[] {
//     return [];
//   }

//   async testConnection(): Promise<boolean> {
//     try {
//       // 发送一个简单的测试请求来验证API连接
//       const response = await this.callAPI({
//         model: this.config.model || 'abab6.5s-chat',
//         messages: [
//           {
//             role: 'system',
//             content: '你是一个测试助手，请回复"pong"',
//           },
//           {
//             role: 'user',
//             content: 'ping',
//           },
//         ],
//         max_tokens: 10,
//         temperature: 0.1,
//       });

//       const content = response.choices[0]?.message?.content || '';
//       return content.toLowerCase().includes('pong') || response.choices.length > 0;
//     } catch (error) {
//       logger.error('MiniMax连接测试失败', { error: (error as Error).message }, 'ai');
//       return false;
//     }
//   }
// }

// export class AIService {
//   private provider: AIProvider | null = null;

//   async initialize(): Promise<void> {
//     try {
//       const config = configManager.getCurrentProviderConfig();
//       const providerConfig: AIProviderConfig = {
//         name: config.name as 'deepseek' | 'minimax',
//         apiKey: config.apiKey,
//         baseURL: config.endpoint,
//         model: config.name === 'deepseek' ? 'deepseek-chat' : 'abab6.5s-chat',
//         timeout: config.timeout,
//         maxRetries: config.retryAttempts,
//       };

//       switch (config.name) {
//         case 'deepseek':
//           this.provider = new DeepseekProvider(providerConfig);
//           break;
//         case 'minimax':
//           this.provider = new MinimaxProvider(providerConfig);
//           break;
//         default:
//           throw new AppError(`不支持的AI提供商: ${config.name}`, 'UNSUPPORTED_PROVIDER', 'ai');
//       }

//       logger.info('AI服务初始化完成', { provider: config.name }, 'ai');
//     } catch (error) {
//       logger.error('AI服务初始化失败', { error: (error as Error).message }, 'ai');
//       throw new AppError(
//         `AI服务初始化失败: ${(error as Error).message}`,
//         'AI_INIT_ERROR',
//         'ai'
//       );
//     }
//   }

//   async generateTestPlan(request: TestPlanRequest): Promise<TestPlan> {
//     if (!this.provider) {
//       throw new AppError('AI服务未初始化', 'AI_NOT_INITIALIZED', 'ai');
//     }

//     return this.provider.generateTestPlan(request);
//   }

//   async optimizeTestCases(request: TestCaseOptimizationRequest): Promise<TestStep[]> {
//     if (!this.provider) {
//       throw new AppError('AI服务未初始化', 'AI_NOT_INITIALIZED', 'ai');
//     }

//     return this.provider.optimizeTestCases(request);
//   }

//   getCurrentProvider(): 'deepseek' | 'minimax' | null {
//     return this.provider?.name || null;
//   }

//   async testConnection(): Promise<boolean> {
//     if (!this.provider) {
//       throw new AppError('AI服务未初始化', 'AI_NOT_INITIALIZED', 'ai');
//     }

//     return this.provider.testConnection();
//   }

//   async switchProvider(provider: 'deepseek' | 'minimax'): Promise<void> {
//     const config = configManager.getCurrentProviderConfig();
//     if (config.name === provider) {
//       return; // 已经是当前提供商
//     }

//     // 重新初始化
//     const providerConfig: AIProviderConfig = {
//       name: provider,
//       apiKey: config.apiKey,
//       baseURL: config.endpoint,
//       model: provider === 'deepseek' ? 'deepseek-chat' : 'abab6.5s-chat',
//       timeout: config.timeout,
//       maxRetries: config.retryAttempts,
//     };

//     switch (provider) {
//       case 'deepseek':
//         this.provider = new DeepseekProvider(providerConfig);
//         break;
//       case 'minimax':
//         this.provider = new MinimaxProvider(providerConfig);
//         break;
//     }

//     logger.info('切换AI提供商', { from: config.name, to: provider }, 'ai');
//   }
// }

// // 导出单例实例
// export const aiService = new AIService();
