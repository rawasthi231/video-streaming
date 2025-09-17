import Redis from 'ioredis';
import { CacheService, InMemoryCacheService as BaseInMemoryCacheService } from '../services/cache.service';

/**
 * Redis implementation of the CacheService
 */
export class RedisCacheService implements CacheService {
  private client: Redis;

  constructor(
    private readonly config: {
      host: string;
      port: number | string;
      password?: string | undefined;
    }
  ) {
    const options: any = {
      host: config.host,
      port: Number(config.port),
    };
    
    if (config.password) {
      options.password = config.password;
    }
    
    this.client = new Redis(options);
  }

  /**
   * Set a value in the cache with optional expiration
   */
  async set(key: string, value: string, expirationSeconds?: number): Promise<void> {
    if (expirationSeconds) {
      await this.client.set(key, value, 'EX', expirationSeconds);
    } else {
      await this.client.set(key, value);
    }
  }

  /**
   * Get a value from the cache
   */
  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  /**
   * Delete a value from the cache
   */
  async delete(key: string): Promise<void> {
    await this.client.del(key);
  }

  /**
   * Check if a key exists in the cache
   */
  async exists(key: string): Promise<boolean> {
    const result = await this.client.exists(key);
    return result === 1;
  }

  /**
   * Set expiration time for a key
   */
  async expire(key: string, expirationSeconds: number): Promise<void> {
    await this.client.expire(key, expirationSeconds);
  }

  /**
   * Check cache connection health
   */
  async healthCheck(): Promise<boolean> {
    try {
      const result = await this.client.ping();
      return result === 'PONG';
    } catch (error) {
      return false;
    }
  }

  /**
   * Close cache connection
   */
  async close(): Promise<void> {
    await this.client.quit();
  }
}

/**
 * Re-export the in-memory cache service
 */
export { BaseInMemoryCacheService as InMemoryCacheService };