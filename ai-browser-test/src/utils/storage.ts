import { configManager } from '@/config/env';
import { logger } from './logger';
import { AppError, errorHandler } from './errorHandler';

export interface StorageItem {
  key: string;
  value: any;
  timestamp: number;
  ttl?: number;
  type: string;
}

export interface StorageConfig {
  maxSize: number;
  ttl: number;
  compression: boolean;
  encryption: boolean;
}

export class StorageService {
  private storage: Storage;
  private config: StorageConfig;
  private prefix: string = 'ai-browser-test';

  constructor() {
    try {
      const config = configManager.get('storage');
      const type = config.type;
      
      this.storage = type === 'localStorage' ? window.localStorage : window.sessionStorage;
      this.config = {
        maxSize: config.maxSize,
        ttl: config.ttl,
        compression: false, // 暂时不支持压缩
        encryption: false, // 暂时不支持加密
      };
    } catch (error) {
      // 如果配置加载失败，使用默认配置
      this.storage = window.localStorage;
      this.config = {
        maxSize: 50,
        ttl: 300000,
        compression: false,
        encryption: false,
      };
    }
  }

  /**
   * 设置存储项
   */
  set<T>(key: string, value: T, ttl?: number): void {
    try {
      this.validateKey(key);
      this.checkSize();

      const storageItem: StorageItem = {
        key: this.getFullKey(key),
        value: this.serialize(value),
        timestamp: Date.now(),
        ttl: ttl || this.config.ttl,
        type: typeof value,
      };

      const serialized = this.serialize(storageItem);
      this.storage.setItem(this.getFullKey(key), serialized);

      logger.debug('存储数据', { key, type: typeof value });
    } catch (error) {
      logger.error('存储数据失败', { key, error: (error as Error).message });
      throw new AppError(`存储失败: ${(error as Error).message}`, 'STORAGE_ERROR', 'storage');
    }
  }

  /**
   * 获取存储项
   */
  get<T>(key: string): T | null {
    try {
      this.validateKey(key);

      const serialized = this.storage.getItem(this.getFullKey(key));
      if (!serialized) {
        return null;
      }

      const item: StorageItem = this.deserialize(serialized);
      
      // 检查是否过期
      if (this.isExpired(item)) {
        this.remove(key);
        logger.debug('数据已过期', { key });
        return null;
      }

      logger.debug('获取存储数据', { key, type: item.type });
      return this.deserialize(item.value);
    } catch (error) {
      logger.error('获取存储数据失败', { key, error: (error as Error).message });
      return null;
    }
  }

  /**
   * 检查存储项是否存在且未过期
   */
  has(key: string): boolean {
    return this.get(key) !== null;
  }

  /**
   * 移除存储项
   */
  remove(key: string): void {
    try {
      this.validateKey(key);
      this.storage.removeItem(this.getFullKey(key));
      logger.debug('移除存储数据', { key });
    } catch (error) {
      logger.error('移除存储数据失败', { key, error: (error as Error).message });
      throw new AppError(`移除失败: ${(error as Error).message}`, 'STORAGE_ERROR', 'storage');
    }
  }

  /**
   * 清空所有存储项
   */
  clear(): void {
    try {
      const keys = this.getKeys();
      keys.forEach(key => this.storage.removeItem(key));
      logger.info('清空所有存储数据', { count: keys.length });
    } catch (error) {
      logger.error('清空存储数据失败', { error: (error as Error).message });
      throw new AppError(`清空失败: ${(error as Error).message}`, 'STORAGE_ERROR', 'storage');
    }
  }

  /**
   * 获取所有键名
   */
  getKeys(): string[] {
    const keys: string[] = [];
    for (let i = 0; i < this.storage.length; i++) {
      const key = this.storage.key(i);
      if (key && key.startsWith(`${this.prefix}:`)) {
        keys.push(key.substring(this.prefix.length + 1));
      }
    }
    return keys;
  }

  /**
   * 获取存储使用情况
   */
  getUsage(): { count: number; size: number; percentage: number } {
    let size = 0;
    const keys = this.getKeys();
    
    keys.forEach(key => {
      const item = this.storage.getItem(this.getFullKey(key));
      if (item) {
        size += item.length;
      }
    });

    return {
      count: keys.length,
      size: Math.round(size / 1024), // KB
      percentage: Math.round((size / (1024 * 1024)) * 100), // MB
    };
  }

  /**
   * 清理过期数据
   */
  clean(): void {
    try {
      const keys = this.getKeys();
      let cleanedCount = 0;

      keys.forEach(key => {
        const serialized = this.storage.getItem(this.getFullKey(key));
        if (serialized) {
          const item: StorageItem = this.deserialize(serialized);
          if (this.isExpired(item)) {
            this.remove(key);
            cleanedCount++;
          }
        }
      });

      logger.info('清理过期数据完成', { cleanedCount, total: keys.length });
    } catch (error) {
      logger.error('清理过期数据失败', { error: (error as Error).message });
    }
  }

  /**
   * 批量设置
   */
  async setBatch(items: Record<string, any>, ttl?: number): Promise<void> {
    const operations = Object.entries(items).map(([key, value]) => 
      this.set(key, value, ttl)
    );
    
    await Promise.all(operations);
  }

  /**
   * 批量获取
   */
  async getBatch<T>(keys: string[]): Promise<Record<string, T | null>> {
    const results: Record<string, T | null> = {};
    
    keys.forEach(key => {
      results[key] = this.get<T>(key);
    });
    
    return results;
  }

  private validateKey(key: string): void {
    if (!key || typeof key !== 'string') {
      throw new AppError('存储键名无效', 'VALIDATION_ERROR', 'storage');
    }
    
    if (key.length > 100) {
      throw new AppError('存储键名过长', 'VALIDATION_ERROR', 'storage');
    }

    if (key.includes(':')) {
      throw new AppError('存储键名不能包含冒号', 'VALIDATION_ERROR', 'storage');
    }
  }

  private checkSize(): void {
    const usage = this.getUsage();
    if (usage.percentage >= this.config.maxSize) {
      // 清理最旧的数据
      this.clean();
      
      // 再次检查
      const newUsage = this.getUsage();
      if (newUsage.percentage >= this.config.maxSize) {
        throw new AppError('存储空间不足', 'STORAGE_ERROR', 'storage');
      }
    }
  }

  private isExpired(item: StorageItem): boolean {
    if (!item.ttl) return false;
    return Date.now() - item.timestamp > item.ttl;
  }

  private getFullKey(key: string): string {
    return `${this.prefix}:${key}`;
  }

  private serialize(data: any): string {
    try {
      return JSON.stringify(data);
    } catch (error) {
      throw new AppError('数据序列化失败', 'SERIALIZATION_ERROR', 'storage');
    }
  }

  private deserialize<T>(data: string): T {
    try {
      return JSON.parse(data);
    } catch (error) {
      logger.error('数据反序列化失败', { data, error: (error as Error).message });
      throw new AppError('数据反序列化失败', 'DESERIALIZATION_ERROR', 'storage');
    }
  }
}

// 导出单例实例
export const storage = new StorageService();

// 注册周期性清理
if (typeof window !== 'undefined') {
  setInterval(() => {
    try {
      storage.clean();
    } catch (error) {
      logger.error('周期性清理失败', { error: (error as Error).message });
    }
  }, 5 * 60 * 1000); // 每5分钟清理一次
}
