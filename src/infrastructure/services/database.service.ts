/**
 * Database service interface for abstracting database operations
 */

export interface QueryResult<T> {
  rows: T[];
  rowCount?: number | undefined;
}

export interface DatabaseService {
  /**
   * Execute SQL query with parameters
   */
  query<T = any>(text: string, params?: any[]): Promise<QueryResult<T>>;
  
  /**
   * Begin a transaction
   */
  beginTransaction(): Promise<void>;
  
  /**
   * Commit a transaction
   */
  commitTransaction(): Promise<void>;
  
  /**
   * Rollback a transaction
   */
  rollbackTransaction(): Promise<void>;
  
  /**
   * Check database connection health
   */
  healthCheck(): Promise<boolean>;
  
  /**
   * Close database connection
   */
  close(): Promise<void>;
}