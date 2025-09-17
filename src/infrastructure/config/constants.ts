/**
 * Application constants
 */

export const CONSTANTS = {
  // API prefixes
  API_PREFIX: '/api/v1',

  // Cookies
  COOKIES: {
    ACCESS_TOKEN: 'access_token',
    REFRESH_TOKEN: 'refresh_token',
  },

  // CORS settings
  CORS_ORIGINS: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000', 'http://localhost:8080'],

  // JWT settings
  JWT: {
    ISSUER: process.env.JWT_ISSUER || 'video-streaming-app',
    AUDIENCE: process.env.JWT_AUDIENCE || 'video-streaming-clients',
  },

  // Cache prefixes
  CACHE_KEYS: {
    SESSION_PREFIX: 'session:',
    USER_PREFIX: 'user:',
    CHANNEL_PREFIX: 'channel:',
    VIDEO_PREFIX: 'video:',
  },

  // Session expiry times (in seconds)
  SESSION: {
    SHORT_EXPIRY: 60 * 60 * 24, // 1 day
    LONG_EXPIRY: 60 * 60 * 24 * 30, // 30 days
  },

  // Rate limiting
  RATE_LIMIT: {
    AUTH_MAX_REQUESTS: 10,
    AUTH_WINDOW_MS: 60 * 1000, // 1 minute
  },

  // External services
  EXTERNAL_SERVICES: {
    VIDEO_PROCESSOR_URL: process.env.VIDEO_PROCESSOR_URL || 'http://localhost:8000',
  },
};