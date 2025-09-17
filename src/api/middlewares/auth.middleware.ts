import { Request, Response, NextFunction } from 'express';
import { IAuthService } from '../../core/use-cases/auth/auth.service.interface';
import { Logger } from '../../infrastructure/services/logger.service';
import { CONSTANTS } from '../../infrastructure/config/constants';
import { SafeUser } from '../../core/domain/user.entity';

// Extend Express Request interface
declare global {
  namespace Express {
    interface Request {
      user?: SafeUser;
      sessionId?: string;
      clientIP?: string;
    }
  }
}

/**
 * Authentication middleware factory
 */
export class AuthMiddleware {
  constructor(
    private readonly authService: IAuthService,
    private readonly logger: Logger
  ) {}

  /**
   * Middleware to authenticate requests with JWT token
   */
  authenticate = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      // Extract token from various sources
      let token: string | undefined;
      
      // 1. Check Authorization header (Bearer token)
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
      
      // 2. Check cookies
      if (!token && req.cookies) {
        token = req.cookies[CONSTANTS.COOKIES.ACCESS_TOKEN];
      }
      
      // 3. Check query parameter (for special cases like WebSocket upgrades)
      if (!token && req.query.token) {
        token = req.query.token as string;
      }

      if (!token) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Access token is required',
          },
        });
        return;
      }

      // Verify the access token
      const decoded = this.authService.verifyToken(token, 'access');
      if (!decoded) {
        res.status(401).json({
          success: false,
          error: {
            code: 'INVALID_TOKEN',
            message: 'Invalid or expired access token',
          },
        });
        return;
      }

      // Verify session exists and is active
      const session = await this.authService.getSession(decoded.sessionId);
      if (!session) {
        res.status(401).json({
          success: false,
          error: {
            code: 'SESSION_EXPIRED',
            message: 'Session has expired',
          },
        });
        return;
      }

      // Get user information
      const user = await this.authService.getProfile(decoded.userId);
      if (!user || !user.isActive) {
        res.status(401).json({
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User not found or inactive',
          },
        });
        return;
      }

      // Update session last accessed time
      await this.authService.updateSessionAccess(decoded.sessionId);

      // Attach user and session information to request
      req.user = user;
      req.sessionId = decoded.sessionId;
      req.clientIP = this.getClientIP(req);

      next();
    } catch (error) {
      this.logger.error('Authentication middleware error:', error as Record<string, any>);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Authentication processing failed',
        },
      });
    }
  };

  /**
   * Middleware for optional authentication - doesn't fail if token is missing
   */
  authenticateOptional = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      // Extract token from various sources
      let token: string | undefined;
      
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
      
      if (!token && req.cookies) {
        token = req.cookies[CONSTANTS.COOKIES.ACCESS_TOKEN];
      }
      
      if (!token && req.query.token) {
        token = req.query.token as string;
      }

      // If no token, continue without authentication
      if (!token) {
        req.clientIP = this.getClientIP(req);
        next();
        return;
      }

      // Try to verify token, but don't fail if invalid
      const decoded = this.authService.verifyToken(token, 'access');
      if (decoded) {
        const session = await this.authService.getSession(decoded.sessionId);
        if (session) {
          const user = await this.authService.getProfile(decoded.userId);
          if (user && user.isActive) {
            req.user = user;
            req.sessionId = decoded.sessionId;
            await this.authService.updateSessionAccess(decoded.sessionId);
          }
        }
      }

      req.clientIP = this.getClientIP(req);
      next();
    } catch (error) {
      this.logger.error('Optional authentication middleware error:', error as Record<string, any>);
      req.clientIP = this.getClientIP(req);
      next(); // Continue even if authentication fails
    }
  };

  /**
   * Middleware for limiting authentication attempts
   */
  rateLimit = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const clientIP = this.getClientIP(req);
      // This is a basic implementation placeholder
      // In a real system, implement rate limiting with Redis or similar
      
      // For now, just log and continue
      this.logger.debug('Auth rate limit check:', { clientIP });
      
      next();
    } catch (error) {
      this.logger.error('Auth rate limit middleware error:', error as Record<string, any>);
      next(); // Continue even if rate limiting fails
    }
  };

  /**
   * Helper to get client IP address
   */
  private getClientIP(req: Request): string {
    const xForwardedFor = req.headers['x-forwarded-for'];
    if (xForwardedFor) {
      if (typeof xForwardedFor === 'string' && xForwardedFor.length > 0) {
        const parts = xForwardedFor.split(',');
        if (parts.length > 0 && parts[0]) {
          return parts[0].trim();
        }
      }
      if (Array.isArray(xForwardedFor) && xForwardedFor.length > 0 && xForwardedFor[0]) {
        return xForwardedFor[0].trim();
      }
    }
    return req.socket?.remoteAddress || 'unknown';
  }
}