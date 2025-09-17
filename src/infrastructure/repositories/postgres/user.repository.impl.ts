import { v4 as uuidv4 } from 'uuid';
import { UserRepository } from '../../../core/repositories/user.repository';
import { SafeUser, User, UserSession, UserWithPassword } from '../../../core/domain/user.entity';
import { DatabaseService } from '../../services/database.service';
import { Logger } from '../../services/logger.service';

export class PostgresUserRepository implements UserRepository {
  constructor(
    private readonly db: DatabaseService,
    private readonly logger: Logger
  ) {}

  async createUser(userData: Omit<UserWithPassword, 'id' | 'createdAt' | 'updatedAt'>): Promise<SafeUser> {
    try {
      const userId = uuidv4();
      
      const query = `
        INSERT INTO users (
          id, username, email, password_hash, display_name, 
          is_email_verified, is_active, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
        RETURNING id, username, email, display_name, profile_picture,
                 is_email_verified, is_active, last_login_at, created_at, updated_at
      `;
      
      const values = [
        userId,
        userData.username.toLowerCase(),
        userData.email.toLowerCase(),
        userData.passwordHash,
        userData.displayName || userData.username,
        userData.isEmailVerified ?? false,
        userData.isActive ?? true,
      ];
      
      const result = await this.db.query<UserWithPassword>(query, values);
      
      if (result.rows.length === 0) {
        throw new Error('Failed to create user');
      }
      
      const userEntity = result.rows[0];
      if (!userEntity) {
        throw new Error('Failed to create user - no data returned');
      }
      
      this.logger.info('User created successfully:', {
        userId: userEntity.id,
        username: userEntity.username,
        email: userEntity.email,
      });
      
      return this.toSafeUser(userEntity);
    } catch (error) {
      this.logger.error('Failed to create user:', error as Record<string, any>);
      throw error;
    }
  }

  async findById(userId: string): Promise<SafeUser | null> {
    try {
      const query = `
        SELECT id, username, email, display_name, profile_picture,
               bio, website, location, birth_date, is_email_verified,
               is_active, last_login_at, created_at, updated_at
        FROM users 
        WHERE id = $1 AND is_active = true
      `;
      
      const result = await this.db.query<UserWithPassword>(query, [userId]);
      
      const userEntity = result.rows[0];
      if (!userEntity) {
        return null;
      }
      
      return this.toSafeUser(userEntity);
    } catch (error) {
      this.logger.error('Failed to find user by ID:', error as Record<string, any>);
      throw error;
    }
  }

  async findByIdWithPassword(userId: string): Promise<UserWithPassword | null> {
    try {
      const query = `
        SELECT * FROM users 
        WHERE id = $1 AND is_active = true
      `;
      
      const result = await this.db.query<UserWithPassword>(query, [userId]);
      
      return result.rows[0] || null;
    } catch (error) {
      this.logger.error('Failed to find user by ID with password:', error as Record<string, any>);
      throw error;
    }
  }

  async findByEmailWithPassword(email: string): Promise<UserWithPassword | null> {
    try {
      const query = `
        SELECT * FROM users 
        WHERE email = $1 AND is_active = true
      `;
      
      const result = await this.db.query<UserWithPassword>(query, [email.toLowerCase()]);
      
      return result.rows[0] || null;
    } catch (error) {
      this.logger.error('Failed to find user by email:', error as Record<string, any>);
      throw error;
    }
  }

  async findByUsernameWithPassword(username: string): Promise<UserWithPassword | null> {
    try {
      const query = `
        SELECT * FROM users 
        WHERE username = $1 AND is_active = true
      `;
      
      const result = await this.db.query<UserWithPassword>(query, [username.toLowerCase()]);
      
      return result.rows[0] || null;
    } catch (error) {
      this.logger.error('Failed to find user by username:', error as Record<string, any>);
      throw error;
    }
  }

  async emailExists(email: string): Promise<boolean> {
    try {
      const query = `
        SELECT 1 FROM users WHERE email = $1 LIMIT 1
      `;
      
      const result = await this.db.query(query, [email.toLowerCase()]);
      return result.rows.length > 0;
    } catch (error) {
      this.logger.error('Failed to check if email exists:', error as Record<string, any>);
      throw error;
    }
  }

  async usernameExists(username: string): Promise<boolean> {
    try {
      const query = `
        SELECT 1 FROM users WHERE username = $1 LIMIT 1
      `;
      
      const result = await this.db.query(query, [username.toLowerCase()]);
      return result.rows.length > 0;
    } catch (error) {
      this.logger.error('Failed to check if username exists:', error as Record<string, any>);
      throw error;
    }
  }

  async updateLastLogin(userId: string): Promise<void> {
    try {
      const query = `
        UPDATE users 
        SET last_login_at = NOW(), updated_at = NOW()
        WHERE id = $1
      `;
      
      await this.db.query(query, [userId]);
    } catch (error) {
      this.logger.error('Failed to update last login:', error as Record<string, any>);
      throw error;
    }
  }

  async updateProfile(userId: string, profileData: Partial<User>): Promise<SafeUser | null> {
    try {
      const updateFields = [];
      const values = [];
      let paramIndex = 1;

      // Build dynamic update query
      if (profileData.displayName !== undefined) {
        updateFields.push(`display_name = $${paramIndex++}`);
        values.push(profileData.displayName);
      }
      
      if (profileData.bio !== undefined) {
        updateFields.push(`bio = $${paramIndex++}`);
        values.push(profileData.bio);
      }
      
      if (profileData.website !== undefined) {
        updateFields.push(`website = $${paramIndex++}`);
        values.push(profileData.website);
      }
      
      if (profileData.location !== undefined) {
        updateFields.push(`location = $${paramIndex++}`);
        values.push(profileData.location);
      }

      if (profileData.profilePicture !== undefined) {
        updateFields.push(`profile_picture = $${paramIndex++}`);
        values.push(profileData.profilePicture);
      }

      if (updateFields.length === 0) {
        return await this.findById(userId);
      }

      updateFields.push(`updated_at = NOW()`);
      values.push(userId);

      const query = `
        UPDATE users 
        SET ${updateFields.join(', ')}
        WHERE id = $${paramIndex} AND is_active = true
        RETURNING id, username, email, display_name, profile_picture,
                 bio, website, location, birth_date, is_email_verified,
                 is_active, last_login_at, created_at, updated_at
      `;
      
      const result = await this.db.query<UserWithPassword>(query, values);
      
      const userEntity = result.rows[0];
      if (!userEntity) {
        return null;
      }
      
      this.logger.info('User profile updated:', {
        userId,
        updatedFields: Object.keys(profileData),
      });
      
      return this.toSafeUser(userEntity);
    } catch (error) {
      this.logger.error('Failed to update user profile:', error as Record<string, any>);
      throw error;
    }
  }

  async updatePassword(userId: string, passwordHash: string): Promise<boolean> {
    try {
      const query = `
        UPDATE users 
        SET password_hash = $1, updated_at = NOW()
        WHERE id = $2
      `;
      
      const result = await this.db.query(query, [passwordHash, userId]);
      
      this.logger.info('User password updated:', { userId });
      
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      this.logger.error('Failed to update user password:', error as Record<string, any>);
      throw error;
    }
  }

  async deactivateUser(userId: string): Promise<boolean> {
    try {
      const query = `
        UPDATE users 
        SET is_active = false, updated_at = NOW()
        WHERE id = $1
      `;
      
      const result = await this.db.query(query, [userId]);
      
      this.logger.info('User account deactivated:', { userId });
      
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      this.logger.error('Failed to deactivate user:', error as Record<string, any>);
      throw error;
    }
  }

  async createUserSession(sessionData: Omit<UserSession, 'id' | 'createdAt' | 'updatedAt'>): Promise<UserSession> {
    try {
      const sessionId = uuidv4();
      const query = `
        INSERT INTO user_sessions (
          id, user_id, session_id, refresh_token, user_agent, ip_address,
          is_active, remember_me, expires_at, created_at, last_accessed_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
        RETURNING *
      `;
      
      const values = [
        sessionId,
        sessionData.userId,
        sessionData.sessionId,
        sessionData.refreshToken,
        sessionData.userAgent || null,
        sessionData.ipAddress || null,
        sessionData.isActive,
        sessionData.rememberMe,
        sessionData.expiresAt,
      ];
      
      const result = await this.db.query<UserSession>(query, values);
      
      const sessionEntity = result.rows[0];
      if (!sessionEntity) {
        throw new Error('Failed to create user session');
      }
      
      return sessionEntity;
    } catch (error) {
      this.logger.error('Failed to create user session:', error as Record<string, any>);
      throw error;
    }
  }

  async findUserSession(sessionId: string): Promise<UserSession | null> {
    try {
      const query = `
        SELECT * FROM user_sessions 
        WHERE session_id = $1 AND is_active = true AND expires_at > NOW()
      `;
      
      const result = await this.db.query<UserSession>(query, [sessionId]);
      
      return result.rows[0] || null;
    } catch (error) {
      this.logger.error('Failed to find user session:', error as Record<string, any>);
      throw error;
    }
  }

  async updateSessionLastAccessed(sessionId: string): Promise<void> {
    try {
      const query = `
        UPDATE user_sessions 
        SET last_accessed_at = NOW()
        WHERE session_id = $1
      `;
      
      await this.db.query(query, [sessionId]);
    } catch (error) {
      this.logger.error('Failed to update session last accessed:', error as Record<string, any>);
      throw error;
    }
  }

  async deactivateSession(sessionId: string): Promise<void> {
    try {
      const query = `
        UPDATE user_sessions 
        SET is_active = false
        WHERE session_id = $1
      `;
      
      await this.db.query(query, [sessionId]);
    } catch (error) {
      this.logger.error('Failed to deactivate session:', error as Record<string, any>);
      throw error;
    }
  }

  async deactivateAllUserSessions(userId: string): Promise<void> {
    try {
      const query = `
        UPDATE user_sessions 
        SET is_active = false
        WHERE user_id = $1
      `;
      
      await this.db.query(query, [userId]);
    } catch (error) {
      this.logger.error('Failed to deactivate all user sessions:', error as Record<string, any>);
      throw error;
    }
  }

  /**
   * Helper methods
   */
  private toSafeUser(userEntity: UserWithPassword): SafeUser {
    return {
      id: userEntity.id,
      username: userEntity.username,
      email: userEntity.email,
      displayName: userEntity.displayName,
      profilePicture: userEntity.profilePicture,
      isEmailVerified: userEntity.isEmailVerified,
      isActive: userEntity.isActive,
      lastLoginAt: userEntity.lastLoginAt,
      createdAt: userEntity.createdAt,
      updatedAt: userEntity.updatedAt,
    };
  }
}