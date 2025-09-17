import { PaginatedResult, PaginationOptions } from '../../types/common';
import { SafeUser } from '../../domain/user.entity';

/**
 * User service interface defines the contract for user management operations
 */
export interface IUserService {
  /**
   * Find user by ID
   */
  findById(userId: string): Promise<SafeUser | null>;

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
  updateProfile(
    userId: string, 
    profileData: {
      displayName?: string;
      bio?: string;
      website?: string;
      location?: string;
    }
  ): Promise<SafeUser | null>;

  /**
   * Change user password
   */
  changePassword(userId: string, currentPassword: string, newPassword: string): Promise<boolean>;

  /**
   * Deactivate user account
   */
  deactivateUser(userId: string): Promise<boolean>;

  /**
   * Search users with pagination
   */
  searchUsers(
    query: string,
    paginationOptions: PaginationOptions
  ): Promise<PaginatedResult<SafeUser>>;

  /**
   * Get user by username
   */
  findByUsername(username: string): Promise<SafeUser | null>;

  /**
   * Upload profile picture
   */
  uploadProfilePicture(userId: string, file: Buffer, mimeType: string): Promise<string | null>;

  /**
   * Remove profile picture
   */
  removeProfilePicture(userId: string): Promise<boolean>;

  /**
   * Verify user email
   */
  verifyEmail(token: string): Promise<boolean>;

  /**
   * Resend verification email
   */
  resendVerificationEmail(userId: string): Promise<boolean>;

  /**
   * Request password reset
   */
  requestPasswordReset(email: string): Promise<boolean>;

  /**
   * Reset password with token
   */
  resetPassword(token: string, newPassword: string): Promise<boolean>;
}