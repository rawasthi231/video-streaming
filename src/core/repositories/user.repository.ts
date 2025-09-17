import { PaginatedResult, PaginationOptions } from '../types/common';
import { User, UserWithPassword, SafeUser, UserSession } from '../domain/user.entity';

/**
 * Repository interface for User entity operations
 */
export interface UserRepository {
  /**
   * Create a new user
   */
  createUser(userData: Omit<UserWithPassword, 'id' | 'createdAt' | 'updatedAt'>): Promise<SafeUser>;
  
  /**
   * Find user by ID and return safe user data
   */
  findById(userId: string): Promise<SafeUser | null>;
  
  /**
   * Find user by ID and return complete user data including password hash
   */
  findByIdWithPassword(userId: string): Promise<UserWithPassword | null>;
  
  /**
   * Find user by email and return complete user data including password hash
   */
  findByEmailWithPassword(email: string): Promise<UserWithPassword | null>;
  
  /**
   * Find user by username and return complete user data including password hash
   */
  findByUsernameWithPassword(username: string): Promise<UserWithPassword | null>;
  
  /**
   * Check if email exists
   */
  emailExists(email: string): Promise<boolean>;
  
  /**
   * Check if username exists
   */
  usernameExists(username: string): Promise<boolean>;
  
  /**
   * Update user's last login time
   */
  updateLastLogin(userId: string): Promise<void>;
  
  /**
   * Update user profile
   */
  updateProfile(userId: string, profileData: Partial<User>): Promise<SafeUser | null>;
  
  /**
   * Update user password
   */
  updatePassword(userId: string, passwordHash: string): Promise<boolean>;
  
  /**
   * Deactivate user account
   */
  deactivateUser(userId: string): Promise<boolean>;
  
  /**
   * Create user session
   */
  createUserSession(sessionData: Omit<UserSession, 'id' | 'createdAt' | 'updatedAt'>): Promise<UserSession>;
  
  /**
   * Find user session by session ID
   */
  findUserSession(sessionId: string): Promise<UserSession | null>;
  
  /**
   * Update session last accessed time
   */
  updateSessionLastAccessed(sessionId: string): Promise<void>;
  
  /**
   * Deactivate user session
   */
  deactivateSession(sessionId: string): Promise<void>;
  
  /**
   * Deactivate all user sessions
   */
  deactivateAllUserSessions(userId: string): Promise<void>;
}