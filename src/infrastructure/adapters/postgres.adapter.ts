import { Pool, PoolClient } from 'pg';
import { DatabaseService, QueryResult } from '../services/database.service';

/**
 * PostgreSQL implementation of the DatabaseService
 */
export class PostgresDatabaseService implements DatabaseService {
  private pool: Pool;
  private client: PoolClient | null = null;
  private inTransaction = false;

  constructor(
    private readonly config: {
      host: string;
      port: number | string;
      user: string;
      password: string;
      database: string;
    }
  ) {
    this.pool = new Pool({
      host: config.host,
      port: Number(config.port),
      user: config.user,
      password: config.password,
      database: config.database,
    });
  }

  /**
   * Execute SQL query with parameters
   */
  async query<T = any>(text: string, params?: any[]): Promise<QueryResult<T>> {
    try {
      // If in transaction, use the client
      if (this.inTransaction && this.client) {
        const result = await this.client.query(text, params);
        return {
          rows: result.rows,
          rowCount: result.rowCount || undefined,
        };
      }

      // Otherwise use the pool
      const result = await this.pool.query(text, params);
      return {
        rows: result.rows,
        rowCount: result.rowCount || undefined,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Begin a transaction
   */
  async beginTransaction(): Promise<void> {
    if (this.inTransaction) {
      throw new Error('Transaction already in progress');
    }

    this.client = await this.pool.connect();
    await this.client.query('BEGIN');
    this.inTransaction = true;
  }

  /**
   * Commit a transaction
   */
  async commitTransaction(): Promise<void> {
    if (!this.inTransaction || !this.client) {
      throw new Error('No transaction in progress');
    }

    try {
      await this.client.query('COMMIT');
    } finally {
      this.client.release();
      this.client = null;
      this.inTransaction = false;
    }
  }

  /**
   * Rollback a transaction
   */
  async rollbackTransaction(): Promise<void> {
    if (!this.inTransaction || !this.client) {
      throw new Error('No transaction in progress');
    }

    try {
      await this.client.query('ROLLBACK');
    } finally {
      this.client.release();
      this.client = null;
      this.inTransaction = false;
    }
  }

  /**
   * Check database connection health
   */
  async healthCheck(): Promise<boolean> {
    try {
      const client = await this.pool.connect();
      const result = await client.query('SELECT 1');
      client.release();
      return result.rows.length === 1;
    } catch (error) {
      return false;
    }
  }

  /**
   * Close database connection
   */
  async close(): Promise<void> {
    try {
      if (this.client) {
        this.client.release();
        this.client = null;
      }
      await this.pool.end();
    } catch (error) {
      throw error;
    }
  }
}