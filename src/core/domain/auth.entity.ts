/**
 * Authentication domain entities and interfaces
 */

import { SafeUser } from './user.entity';

// JWT token types
export type TokenType = 'access' | 'refresh';

// JWT Payload structure
export interface JWTPayload {
  userId: string;
  sessionId: string;
  type: TokenType;
  iat: number;
  exp: number;
  iss: string;
  aud: string;
}

// Auth tokens issued to clients
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  refreshExpiresIn: number;
}

// Authentication response structure
export interface AuthResponse {
  user: SafeUser;
  tokens: AuthTokens;
  session: {
    sessionId: string;
    expiresAt: string;
  };
}

// Login credentials
export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

// Registration data
export interface RegistrationData {
  username: string;
  email: string;
  password: string;
  displayName?: string;
  agreeToTerms: boolean;
}

// Password change data
export interface PasswordChangeData {
  userId: string;
  currentPassword: string;
  newPassword: string;
}

// Session info
export interface SessionInfo {
  userId: string;
  sessionId: string;
  userAgent?: string;
  ipAddress?: string;
  rememberMe: boolean;
  expiresAt: Date;
}