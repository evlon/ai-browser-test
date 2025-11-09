import { configManager } from '@/config/env';

export type LogLevel = 'error' | 'warn' | 'info' | 'debug';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  data?: any;
  context?: string;
}

export interface Logger {
  error(message: string, data?: any, context?: string): void;
  warn(message: string, data?: any, context?: string): void;
  info(message: string, data?: any, context?: string): void;
  debug(message: string, data?: any, context?: string): void;
}

class ConsoleLogger implements Logger {
  private getLogLevel(): LogLevel {
    try {
      return configManager.get('logging').level;
    } catch {
      return 'info';
    }
  }

  private shouldLog(level: LogLevel): boolean {
    const configLevel = this.getLogLevel();
    const levels: LogLevel[] = ['debug', 'info', 'warn', 'error'];
    return levels.indexOf(level) <= levels.indexOf(configLevel);
  }

  private formatMessage(level: LogLevel, message: string, data?: any, context?: string): string {
    const timestamp = new Date().toISOString();
    const contextStr = context ? `[${context}]` : '';
    const dataStr = data ? ` ${JSON.stringify(data)}` : '';
    return `[${timestamp}] [${level.toUpperCase()}] ${contextStr} ${message}${dataStr}`;
  }

  private log(level: LogLevel, message: string, data?: any, context?: string): void {
    if (!this.shouldLog(level)) return;

    const formattedMessage = this.formatMessage(level, message, data, context);
    
    switch (level) {
      case 'error':
        console.error(formattedMessage);
        if (data) console.error(data);
        break;
      case 'warn':
        console.warn(formattedMessage);
        if (data) console.warn(data);
        break;
      case 'info':
        console.info(formattedMessage);
        if (data) console.info(data);
        break;
      case 'debug':
        if (configManager.get('logging').logToConsole) {
          console.debug(formattedMessage);
          if (data) console.debug(data);
        }
        break;
    }
  }

  error(message: string, data?: any, context?: string): void {
    this.log('error', message, data, context);
  }

  warn(message: string, data?: any, context?: string): void {
    this.log('warn', message, data, context);
  }

  info(message: string, data?: any, context?: string): void {
    this.log('info', message, data, context);
  }

  debug(message: string, data?: any, context?: string): void {
    this.log('debug', message, data, context);
  }
}

class FileLogger implements Logger {
  private logFile: string[] = [];
  private maxSize: number = 1000;

  private addToFile(level: LogLevel, message: string, data?: any, context?: string): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      data,
      context,
    };

    this.logFile.push(JSON.stringify(entry));
    
    if (this.logFile.length > this.maxSize) {
      this.logFile.shift();
    }
  }

  error(message: string, data?: any, context?: string): void {
    if (configManager.get('logging').logToFile) {
      this.addToFile('error', message, data, context);
    }
  }

  warn(message: string, data?: any, context?: string): void {
    if (configManager.get('logging').logToFile) {
      this.addToFile('warn', message, data, context);
    }
  }

  info(message: string, data?: any, context?: string): void {
    if (configManager.get('logging').logToFile) {
      this.addToFile('info', message, data, context);
    }
  }

  debug(message: string, data?: any, context?: string): void {
    if (configManager.get('logging').logToFile) {
      this.addToFile('debug', message, data, context);
    }
  }

  getLogs(): string[] {
    return [...this.logFile];
  }

  clear(): void {
    this.logFile = [];
  }
}

export class LoggerFactory {
  private static consoleLogger: ConsoleLogger = new ConsoleLogger();
  private static fileLogger: FileLogger = new FileLogger();

  static getLogger(name?: string): Logger {
    const logger = {
      error: (message: string, data?: any, context?: string) => {
        const ctx = name ? `${name}.${context || 'error'}` : context;
        LoggerFactory.consoleLogger.error(message, data, ctx);
        LoggerFactory.fileLogger.error(message, data, ctx);
      },
      warn: (message: string, data?: any, context?: string) => {
        const ctx = name ? `${name}.${context || 'warn'}` : context;
        LoggerFactory.consoleLogger.warn(message, data, ctx);
        LoggerFactory.fileLogger.warn(message, data, ctx);
      },
      info: (message: string, data?: any, context?: string) => {
        const ctx = name ? `${name}.${context || 'info'}` : context;
        LoggerFactory.consoleLogger.info(message, data, ctx);
        LoggerFactory.fileLogger.info(message, data, ctx);
      },
      debug: (message: string, data?: any, context?: string) => {
        const ctx = name ? `${name}.${context || 'debug'}` : context;
        LoggerFactory.consoleLogger.debug(message, data, ctx);
        LoggerFactory.fileLogger.debug(message, data, ctx);
      },
    };

    return logger;
  }

  static getLogs(): string[] {
    return LoggerFactory.fileLogger.getLogs();
  }

  static clearLogs(): void {
    LoggerFactory.fileLogger.clear();
  }
}

// 导出默认logger
export const logger = LoggerFactory.getLogger('app');
