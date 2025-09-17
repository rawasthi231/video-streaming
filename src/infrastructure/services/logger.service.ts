/**
 * Logger service interface for abstracting logging operations
 */

export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error'
}

export interface Logger {
  /**
   * Log a debug message
   */
  debug(message: string, meta?: Record<string, any>): void;
  
  /**
   * Log an info message
   */
  info(message: string, meta?: Record<string, any>): void;
  
  /**
   * Log a warning message
   */
  warn(message: string, meta?: Record<string, any>): void;
  
  /**
   * Log an error message
   */
  error(message: string, meta?: Record<string, any> | Error): void;
}

/**
 * Logger configuration options
 */
export interface LoggerConfig {
  level: LogLevel;
  service?: string;
  format?: 'json' | 'text';
  transports?: string[];
}