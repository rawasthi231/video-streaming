/**
 * Cache service interface for storing session data
 */

export interface CacheService {
  /**
   * Set a value in the cache with optional expiration
   */
  set(key: string, value: string, expirationSeconds?: number): Promise<void>;
  
  /**
   * Get a value from the cache
   */
  get(key: string): Promise<string | null>;
  
  /**
   * Delete a value from the cache
   */
  delete(key: string): Promise<void>;
  
  /**
   * Check if a key exists in the cache
   */
  exists(key: string): Promise<boolean>;
  
  /**
   * Set expiration time for a key
   */
  expire(key: string, expirationSeconds: number): Promise<void>;
  
  /**
   * Check cache connection health
   */
  healthCheck(): Promise<boolean>;
  
  /**
   * Close cache connection
   */
  close(): Promise<void>;
}

/**
 * In-memory implementation of CacheService for development and testing
 */
export class InMemoryCacheService implements CacheService {
  private cache: Map<string, { value: string; expiresAt?: number | undefined }> = new Map();
  
  async set(key: string, value: string, expirationSeconds?: number): Promise<void> {
    const expiresAt = expirationSeconds ? Date.now() + expirationSeconds * 1000 : undefined;
    this.cache.set(key, { value, expiresAt });
  }
  
  async get(key: string): Promise<string | null> {
    const entry = this.cache.get(key);
    if (!entry) {
      return null;
    }
    
    if (entry.expiresAt && entry.expiresAt < Date.now()) {
      this.cache.delete(key);
      return null;
    }
    
    return entry.value;
  }
  
  async delete(key: string): Promise<void> {
    this.cache.delete(key);
  }
  
  async exists(key: string): Promise<boolean> {
    const entry = this.cache.get(key);
    if (!entry) {
      return false;
    }
    
    if (entry.expiresAt && entry.expiresAt < Date.now()) {
      this.cache.delete(key);
      return false;
    }
    
    return true;
  }
  
  async expire(key: string, expirationSeconds: number): Promise<void> {
    const entry = this.cache.get(key);
    if (entry) {
      entry.expiresAt = Date.now() + expirationSeconds * 1000;
      this.cache.set(key, entry);
    }
  }
  
  async healthCheck(): Promise<boolean> {
    return true;
  }
  
  async close(): Promise<void> {
    this.cache.clear();
  }
}