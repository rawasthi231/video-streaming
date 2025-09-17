import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

// Environment variables with defaults and types
export const ENV = {
  // General
  NODE_ENV: (process.env.NODE_ENV as 'development' | 'production' | 'test') || 'development',
  PORT: parseInt(process.env.PORT || '3000', 10),
  
  // API
  API_VERSION: process.env.API_VERSION || 'v1',
  
  // Security
  COOKIE_SECRET: process.env.COOKIE_SECRET || 'video-streaming-secret',
  COOKIE_DOMAIN: process.env.COOKIE_DOMAIN || undefined,
  COOKIE_SECURE: process.env.COOKIE_SECURE === 'true',
  COOKIE_HTTP_ONLY: process.env.COOKIE_HTTP_ONLY !== 'false',
  COOKIE_SAME_SITE: process.env.COOKIE_SAME_SITE || 'strict',
  
  // JWT
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || 'access-secret-key',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'refresh-secret-key',
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  
  // CORS
  CORS_ORIGINS: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],
  
  // Rate limiting
  RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
  RATE_LIMIT_MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  
  // Database
  DB_HOST: process.env.DB_HOST || 'localhost',
  DB_PORT: parseInt(process.env.DB_PORT || '5432', 10),
  DB_USER: process.env.DB_USER || 'postgres',
  DB_PASSWORD: process.env.DB_PASSWORD || 'postgres',
  DB_NAME: process.env.DB_NAME || 'video_streaming',
  
  // Redis
  REDIS_HOST: process.env.REDIS_HOST || 'localhost',
  REDIS_PORT: parseInt(process.env.REDIS_PORT || '6379', 10),
  REDIS_PASSWORD: process.env.REDIS_PASSWORD,
  REDIS_URL: process.env.REDIS_URL,
  
  // External services
  VIDEO_PROCESSOR_URL: process.env.VIDEO_PROCESSOR_URL,
  
  // Logging
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
};

// Constants that don't change between environments
export const CONSTANTS = {
  // API prefixes
  API_PREFIX: `/api/${ENV.API_VERSION}`,
  
  // Cookies
  COOKIES: {
    ACCESS_TOKEN: 'access_token',
    REFRESH_TOKEN: 'refresh_token',
  },
  
  // JWT
  JWT: {
    ISSUER: 'video-streaming-api',
    AUDIENCE: 'video-streaming-client',
  },
  
  // Session
  SESSION: {
    SHORT_EXPIRY: 24 * 60 * 60, // 1 day in seconds
    LONG_EXPIRY: 30 * 24 * 60 * 60, // 30 days in seconds
  },
  
  // CORS
  CORS_ORIGINS: ENV.CORS_ORIGINS,
};