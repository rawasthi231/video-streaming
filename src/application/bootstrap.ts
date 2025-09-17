import { DatabaseService } from '../infrastructure/services/database.service';
import { CacheService, InMemoryCacheService } from '../infrastructure/services/cache.service';
import { Logger } from '../infrastructure/services/logger.service';
import { PasswordService } from '../infrastructure/services/password.service';
import { TokenService } from '../infrastructure/services/token.service';
import { PostgresUserRepository } from '../infrastructure/repositories/postgres/user.repository.impl';
import { AuthService } from './services/auth.service';
import { AuthController } from '../api/controllers/auth.controller';
import { AuthMiddleware } from '../api/middlewares/auth.middleware';
import { CONSTANTS } from '../infrastructure/config/constants';

/**
 * Application bootstrap to wire up all dependencies
 */
export class ApplicationBootstrap {
  private readonly logger: Logger;
  private readonly db: DatabaseService;
  private readonly cache: CacheService;
  private readonly passwordService: PasswordService;
  private readonly tokenService: TokenService;
  
  // Repositories
  private readonly userRepository: PostgresUserRepository;
  
  // Services
  private readonly authService: AuthService;
  
  // Controllers
  private readonly authController: AuthController;
  
  // Middlewares
  private readonly authMiddleware: AuthMiddleware;

  constructor(
    logger: Logger,
    db: DatabaseService,
    cache: CacheService
  ) {
    this.logger = logger;
    this.db = db;
    this.cache = cache;

    // Initialize services
    this.passwordService = new PasswordService();
    this.tokenService = new TokenService({
      accessTokenSecret: process.env.JWT_ACCESS_SECRET || 'access-secret',
      refreshTokenSecret: process.env.JWT_REFRESH_SECRET || 'refresh-secret',
      accessTokenExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
      refreshTokenExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
      issuer: CONSTANTS.JWT.ISSUER,
      audience: CONSTANTS.JWT.AUDIENCE,
    });

    // Initialize repositories
    this.userRepository = new PostgresUserRepository(this.db, this.logger);

    // Initialize services
    this.authService = new AuthService(
      this.userRepository,
      this.passwordService,
      this.tokenService,
      this.cache,
      this.logger,
      {
        sessionExpiryShort: CONSTANTS.SESSION.SHORT_EXPIRY,
        sessionExpiryLong: CONSTANTS.SESSION.LONG_EXPIRY,
      }
    );

    // Initialize controllers
    this.authController = new AuthController(this.authService, this.logger);

    // Initialize middlewares
    this.authMiddleware = new AuthMiddleware(this.authService, this.logger);
  }

  /**
   * Get auth controller
   */
  getAuthController(): AuthController {
    return this.authController;
  }

  /**
   * Get auth middleware
   */
  getAuthMiddleware(): AuthMiddleware {
    return this.authMiddleware;
  }

  /**
   * Get auth service
   */
  getAuthService(): AuthService {
    return this.authService;
  }

  /**
   * Initialize database connections
   */
  async initializeDatabases(): Promise<void> {
    try {
      // Test database connection
      const dbHealthy = await this.db.healthCheck();
      if (!dbHealthy) {
        throw new Error('Database connection failed');
      }
      this.logger.info('Database connected successfully');

      // Test cache connection
      const cacheHealthy = await this.cache.healthCheck();
      if (!cacheHealthy) {
        throw new Error('Cache connection failed');
      }
      this.logger.info('Cache connected successfully');

      this.logger.info('All database connections initialized successfully');
    } catch (error) {
      this.logger.error('Database initialization failed:', error as Record<string, any>);
      throw error;
    }
  }

  /**
   * Gracefully shutdown connections
   */
  async shutdown(): Promise<void> {
    try {
      await this.db.close();
      await this.cache.close();
      this.logger.info('Database connections closed successfully');
    } catch (error) {
      this.logger.error('Error closing database connections', { error });
      throw error;
    }
  }
}