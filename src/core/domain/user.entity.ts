import { BaseEntity } from '../types/common';

/**
 * User entity represents a user in the system
 */
export interface User extends BaseEntity {
  username: string;
  email: string;
  displayName?: string;
  profilePicture?: string;
  bio?: string;
  website?: string;
  location?: string;
  birthDate?: Date;
  isEmailVerified: boolean;
  isActive: boolean;
  lastLoginAt?: Date;
}

/**
 * UserWithPassword extends User with password for authentication purposes
 */
export interface UserWithPassword extends User {
  passwordHash: string;
  emailVerificationToken?: string;
  emailVerificationExpiresAt?: Date;
  passwordResetToken?: string;
  passwordResetExpiresAt?: Date;
  loginAttempts: number;
  lockedUntil?: Date;
}

/**
 * UserSession represents an active user session
 */
export interface UserSession extends BaseEntity {
  userId: string;
  sessionId: string;
  refreshToken: string;
  userAgent?: string;
  ipAddress?: string;
  isActive: boolean;
  rememberMe: boolean;
  expiresAt: Date;
  lastAccessedAt: Date;
}

/**
 * SafeUser is the user representation exposed to clients (without sensitive data)
 */
export interface SafeUser {
  id: string;
  username: string;
  email: string;
  displayName?: string | undefined;
  profilePicture?: string | undefined;
  isEmailVerified: boolean;
  isActive: boolean;
  lastLoginAt?: Date | undefined;
  createdAt: Date;
  updatedAt: Date;
}