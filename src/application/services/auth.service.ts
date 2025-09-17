import { v4 as uuidv4 } from 'uuid';
import { IAuthService } from '../../core/use-cases/auth/auth.service.interface';
import { AuthResponse, AuthTokens, JWTPayload, LoginCredentials, PasswordChangeData, RegistrationData, SessionInfo } from '../../core/domain/auth.entity';
import { SafeUser, UserSession } from '../../core/domain/user.entity';
import { UserRepository } from '../../core/repositories/user.repository';
import { PasswordService } from '../../infrastructure/services/password.service';
import { TokenService } from '../../infrastructure/services/token.service';
import { CacheService } from '../../infrastructure/services/cache.service';
import { Logger } from '../../infrastructure/services/logger.service';

export class AuthService implements IAuthService {
  private readonly sessionExpiryShort: number;
  private readonly sessionExpiryLong: number;

  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
    private readonly cacheService: CacheService,
    private readonly logger: Logger,
    config: {
      sessionExpiryShort: number; // in seconds
      sessionExpiryLong: number; // in seconds
    }
  ) {
    this.sessionExpiryShort = config.sessionExpiryShort;
    this.sessionExpiryLong = config.sessionExpiryLong;
  }

  async register(data: RegistrationData): Promise<AuthResponse> {
    try {
      // Check for duplicates
      const [emailExists, usernameExists] = await Promise.all([
        this.userRepository.emailExists(data.email),
        this.userRepository.usernameExists(data.username),
      ]);

      if (emailExists) {
        throw new Error('Email already in use');
      }
      if (usernameExists) {
        throw new Error('Username already in use');
      }

      // Hash password
      const passwordHash = await this.passwordService.hash(data.password);

      // Create user
      const user = await this.userRepository.createUser({
        username: data.username,
        email: data.email,
        passwordHash,
        displayName: data.displayName || data.username,
        isEmailVerified: false,
        isActive: true,
        loginAttempts: 0,
      });

      // Create session
      const sessionId = this.generateSessionId();
      const tokens = this.generateTokens(user.id, sessionId);
      const expiresAt = this.calculateSessionExpiry(false);

      const session = await this.userRepository.createUserSession({
        userId: user.id,
        sessionId,
        refreshToken: tokens.refreshToken,
        isActive: true,
        rememberMe: false,
        expiresAt,
        lastAccessedAt: new Date(),
      });

      // Store session in cache
      await this.createSession(session);

      return {
        user,
        tokens,
        session: { 
          sessionId, 
          expiresAt: expiresAt.toISOString() 
        },
      };
    } catch (error) {
      this.logger.error('Registration failed:', error as Record<string, any>);
      throw error;
    }
  }

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      // Find user by email
      const userEntity = await this.userRepository.findByEmailWithPassword(credentials.email);
      if (!userEntity) {
        throw new Error('Invalid email or password');
      }

      // Verify password
      const passwordValid = await this.passwordService.verify(credentials.password, userEntity.passwordHash);
      if (!passwordValid) {
        throw new Error('Invalid email or password');
      }

      // Get safe user
      const user = await this.userRepository.findById(userEntity.id);
      if (!user) {
        throw new Error('Failed to retrieve user');
      }

      // Update last login
      await this.userRepository.updateLastLogin(user.id);

      // Create session
      const sessionId = this.generateSessionId();
      const tokens = this.generateTokens(user.id, sessionId);
      const expiresAt = this.calculateSessionExpiry(Boolean(credentials.rememberMe));

      const session = await this.userRepository.createUserSession({
        userId: user.id,
        sessionId,
        refreshToken: tokens.refreshToken,
        isActive: true,
        rememberMe: Boolean(credentials.rememberMe),
        expiresAt,
        lastAccessedAt: new Date(),
      });

      // Store session in cache
      await this.createSession(session);

      return {
        user,
        tokens,
        session: { 
          sessionId, 
          expiresAt: expiresAt.toISOString() 
        },
      };
    } catch (error) {
      this.logger.error('Login failed:', error as Record<string, any>);
      throw error;
    }
  }

  async logout(sessionId: string): Promise<boolean> {
    try {
      await this.deleteSession(sessionId);
      await this.userRepository.deactivateSession(sessionId);
      return true;
    } catch (error) {
      this.logger.error('Logout failed:', error as Record<string, any>);
      throw error;
    }
  }

  async refreshTokens(refreshToken: string): Promise<{ accessToken: string; expiresIn: number }> {
    try {
      const decoded = this.verifyToken(refreshToken, 'refresh');
      if (!decoded) {
        throw new Error('Invalid or expired refresh token');
      }

      const session = await this.getSession(decoded.sessionId);
      if (!session) {
        throw new Error('Session has expired');
      }

      const user = await this.userRepository.findById(decoded.userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Generate new tokens
      const tokens = this.generateTokens(decoded.userId, decoded.sessionId);
      
      // Update session with new refresh token
      session.refreshToken = tokens.refreshToken;
      await this.createSession(session);

      return {
        accessToken: tokens.accessToken,
        expiresIn: tokens.expiresIn,
      };
    } catch (error) {
      this.logger.error('Token refresh failed:', error as Record<string, any>);
      throw error;
    }
  }

  async getProfile(userId: string): Promise<SafeUser | null> {
    try {
      return await this.userRepository.findById(userId);
    } catch (error) {
      this.logger.error('Profile fetch failed:', error as Record<string, any>);
      throw error;
    }
  }

  async changePassword(data: PasswordChangeData): Promise<boolean> {
    try {
      // Get user with password
      const user = await this.userRepository.findByIdWithPassword(data.userId);
      if (!user) {
        return false;
      }

      // Verify current password
      const isCurrentPasswordValid = await this.passwordService.verify(
        data.currentPassword,
        user.passwordHash
      );

      if (!isCurrentPasswordValid) {
        return false;
      }

      // Hash new password
      const hashedNewPassword = await this.passwordService.hash(data.newPassword);

      // Update password in database
      const success = await this.userRepository.updatePassword(data.userId, hashedNewPassword);
      
      return success;
    } catch (error) {
      this.logger.error('Change password failed:', error as Record<string, any>);
      throw error;
    }
  }

  generateTokens(userId: string, sessionId: string): AuthTokens {
    const accessToken = this.tokenService.generateToken(userId, sessionId, 'access');
    const refreshToken = this.tokenService.generateToken(userId, sessionId, 'refresh');
    
    const expiresIn = this.tokenService.calculateExpirySeconds(accessToken);
    const refreshExpiresIn = this.tokenService.calculateExpirySeconds(refreshToken);

    return {
      accessToken,
      refreshToken,
      expiresIn,
      refreshExpiresIn,
    };
  }

  verifyToken(token: string, type: 'access' | 'refresh'): JWTPayload | null {
    return this.tokenService.verifyToken(token, type);
  }

  async createSession(sessionInfo: UserSession): Promise<UserSession> {
    try {
      // Store session in cache
      const sessionKey = `session:${sessionInfo.sessionId}`;
      await this.cacheService.set(
        sessionKey,
        JSON.stringify(sessionInfo),
        Math.floor((sessionInfo.expiresAt.getTime() - Date.now()) / 1000)
      );
      
      return sessionInfo;
    } catch (error) {
      this.logger.error('Create session failed:', error as Record<string, any>);
      throw error;
    }
  }

  async getSession(sessionId: string): Promise<UserSession | null> {
    try {
      // Try to get from cache first
      const sessionKey = `session:${sessionId}`;
      const cachedSession = await this.cacheService.get(sessionKey);
      
      if (cachedSession) {
        return JSON.parse(cachedSession) as UserSession;
      }
      
      // Fall back to database
      const dbSession = await this.userRepository.findUserSession(sessionId);
      if (!dbSession) {
        return null;
      }
      
      // Cache the session for future use
      await this.createSession(dbSession);
      
      return dbSession;
    } catch (error) {
      this.logger.error('Get session failed:', error as Record<string, any>);
      throw error;
    }
  }

  async updateSessionAccess(sessionId: string): Promise<void> {
    try {
      // Update in database
      await this.userRepository.updateSessionLastAccessed(sessionId);
      
      // Update in cache
      const session = await this.getSession(sessionId);
      if (session) {
        session.lastAccessedAt = new Date();
        await this.createSession(session);
      }
    } catch (error) {
      this.logger.error('Update session access failed:', error as Record<string, any>);
      throw error;
    }
  }

  async deleteSession(sessionId: string): Promise<void> {
    try {
      // Delete from cache
      const sessionKey = `session:${sessionId}`;
      await this.cacheService.delete(sessionKey);
      
      // Mark as inactive in database
      await this.userRepository.deactivateSession(sessionId);
    } catch (error) {
      this.logger.error('Delete session failed:', error as Record<string, any>);
      throw error;
    }
  }

  /**
   * Helper methods
   */
  private generateSessionId(): string {
    return uuidv4();
  }

  private calculateSessionExpiry(rememberMe: boolean): Date {
    const expirySeconds = rememberMe ? this.sessionExpiryLong : this.sessionExpiryShort;
    const expiresAt = new Date();
    expiresAt.setSeconds(expiresAt.getSeconds() + expirySeconds);
    return expiresAt;
  }
}