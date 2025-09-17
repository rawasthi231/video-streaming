import { AuthResponse, AuthTokens, JWTPayload, LoginCredentials, PasswordChangeData, RegistrationData, SessionInfo } from '../../domain/auth.entity';
import { SafeUser, UserSession } from '../../domain/user.entity';

/**
 * Auth service interface defines the contract for authentication operations
 */
export interface IAuthService {
  /**
   * Register a new user
   */
  register(data: RegistrationData): Promise<AuthResponse>;

  /**
   * Login a user with email and password
   */
  login(credentials: LoginCredentials): Promise<AuthResponse>;

  /**
   * Logout a user by deactivating their session
   */
  logout(sessionId: string): Promise<boolean>;

  /**
   * Refresh authentication tokens using refresh token
   */
  refreshTokens(refreshToken: string): Promise<{ accessToken: string; expiresIn: number }>;

  /**
   * Get user profile
   */
  getProfile(userId: string): Promise<SafeUser | null>;

  /**
   * Change user password
   */
  changePassword(data: PasswordChangeData): Promise<boolean>;

  /**
   * Generate authentication tokens (access and refresh)
   */
  generateTokens(userId: string, sessionId: string): AuthTokens;

  /**
   * Verify a token (access or refresh)
   */
  verifyToken(token: string, type: 'access' | 'refresh'): JWTPayload | null;

  /**
   * Create a user session
   */
  createSession(sessionInfo: SessionInfo): Promise<UserSession>;

  /**
   * Get session by ID
   */
  getSession(sessionId: string): Promise<UserSession | null>;

  /**
   * Update session access time
   */
  updateSessionAccess(sessionId: string): Promise<void>;

  /**
   * Delete a session
   */
  deleteSession(sessionId: string): Promise<void>;
}