import winston from 'winston';
import { Logger, LogLevel } from '../services/logger.service';

/**
 * Winston implementation of the Logger interface
 */
export class WinstonLogger implements Logger {
  private logger: winston.Logger;

  constructor(
    config: {
      level: string;
      service: string;
      format?: 'json' | 'text';
      transports?: string[];
    }
  ) {
    // Setup format
    const format = config.format === 'text'
      ? winston.format.combine(
          winston.format.timestamp(),
          winston.format.colorize(),
          winston.format.printf(
            ({ level, message, timestamp, ...rest }) =>
              `${timestamp} [${level}] [${config.service}]: ${message} ${
                Object.keys(rest).length ? JSON.stringify(rest) : ''
              }`
          )
        )
      : winston.format.combine(
          winston.format.timestamp(),
          winston.format.json()
        );
    
    // Setup transports
    const transports: winston.transport[] = [
      new winston.transports.Console()
    ];
    
    if (config.transports?.includes('file')) {
      transports.push(
        new winston.transports.File({ 
          filename: 'logs/error.log', 
          level: 'error' 
        }),
        new winston.transports.File({ 
          filename: 'logs/combined.log' 
        })
      );
    }

    // Create logger
    this.logger = winston.createLogger({
      level: config.level,
      format,
      defaultMeta: { service: config.service },
      transports
    });
  }

  /**
   * Log a debug message
   */
  debug(message: string, meta?: Record<string, any>): void {
    this.logger.debug(message, meta);
  }

  /**
   * Log an info message
   */
  info(message: string, meta?: Record<string, any>): void {
    this.logger.info(message, meta);
  }

  /**
   * Log a warning message
   */
  warn(message: string, meta?: Record<string, any>): void {
    this.logger.warn(message, meta);
  }

  /**
   * Log an error message
   */
  error(message: string, meta?: Record<string, any> | Error): void {
    if (meta instanceof Error) {
      this.logger.error(message, {
        error: {
          name: meta.name,
          message: meta.message,
          stack: meta.stack
        }
      });
    } else {
      this.logger.error(message, meta);
    }
  }
}