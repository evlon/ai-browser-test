// 测试相关类型定义

export interface TestRequirement {
  url: string;
  description: string;
  steps: string[];
  assertions: string[];
}

export interface TestPlan {
  id: string;
  title: string;
  description: string;
  targetUrl: string;
  steps: TestStep[];
  createdAt: Date;
  provider: 'deepseek' | 'minimax';
}

export interface TestStep {
  id: string;
  order: number;
  action: 'navigate' | 'click' | 'type' | 'wait' | 'screenshot' | 'assert';
  selector?: string;
  value?: string;
  description: string;
  expected?: string;
  timeout?: number;
}

export interface TestExecution {
  id: string;
  planId: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'stopped';
  startTime: Date;
  endTime?: Date;
  currentStep?: number;
  results: TestResult[];
  logs: string[];
}

export interface TestResult {
  stepId: string;
  status: 'success' | 'failed' | 'skipped';
  timestamp: Date;
  message: string;
  details?: any;
  screenshot?: string;
  duration?: number;
}

export interface GeneratedScript {
  language: 'javascript' | 'typescript' | 'python';
  code: string;
  imports: string[];
  functions: string[];
  testCases: string[];
  metadata: {
    generatedAt: Date;
    provider: 'deepseek' | 'minimax';
    version: string;
  };
}

export interface PlaywrightOptions {
  headless?: boolean;
  viewport?: { width: number; height: number };
  timeout?: number;
  retries?: number;
}

export interface BrowserInfo {
  userAgent: string;
  viewport: { width: number; height: number };
  devicePixelRatio: number;
  timezone: string;
  language: string;
}

export interface PageElement {
  tagName: string;
  id?: string;
  className?: string;
  textContent?: string;
  attributes: Record<string, string>;
  position: { x: number; y: number; width: number; height: number };
}
