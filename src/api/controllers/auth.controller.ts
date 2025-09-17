import { Request, Response } from 'express';
import { IAuthService } from '../../core/use-cases/auth/auth.service.interface';
import { Logger } from '../../infrastructure/services/logger.service';
import { CONSTANTS } from '../../infrastructure/config/constants';

/**
 * Controller for authentication endpoints
 */
export class AuthController {
  constructor(
    private readonly authService: IAuthService,
    private readonly logger: Logger
  ) {}

  /**
   * Register a new user
   */
  async register(req: Request, res: Response): Promise<void> {
    try {
      // Input validation should be handled by a middleware
      const { username, email, password, displayName, agreeToTerms } = req.body;

      if (!agreeToTerms) {
        res.status(400).json({
          success: false,
          error: {
            code: 'TERMS_NOT_ACCEPTED',
            message: 'You must agree to the terms and conditions',
          },
        });
        return;
      }

      // Call service to register user
      const result = await this.authService.register({
        username,
        email,
        password,
        displayName,
        agreeToTerms,
      });

      // Set cookies
      this.setCookies(res, result.tokens);

      // Return response
      res.status(201).json({
        success: true,
        data: {
          user: result.user,
          tokens: {
            accessToken: result.tokens.accessToken,
            refreshToken: result.tokens.refreshToken,
            expiresIn: result.tokens.expiresIn,
            refreshExpiresIn: result.tokens.refreshExpiresIn,
          },
          session: result.session,
        },
      });
    } catch (error) {
      this.handleError(res, error, 'Registration failed');
    }
  }

  /**
   * Login user with email and password
   */
  async login(req: Request, res: Response): Promise<void> {
    try {
      // Input validation should be handled by a middleware
      const { email, password, rememberMe } = req.body;

      // Call service to login user
      const result = await this.authService.login({
        email,
        password,
        rememberMe,
      });

      // Set cookies
      this.setCookies(res, result.tokens);

      // Return response
      res.status(200).json({
        success: true,
        data: {
          user: result.user,
          tokens: {
            accessToken: result.tokens.accessToken,
            refreshToken: result.tokens.refreshToken,
            expiresIn: result.tokens.expiresIn,
            refreshExpiresIn: result.tokens.refreshExpiresIn,
          },
          session: result.session,
        },
      });
    } catch (error) {
      this.handleError(res, error, 'Login failed');
    }
  }

  /**
   * Logout user by invalidating their session
   */
  async logout(req: Request, res: Response): Promise<void> {
    try {
      const sessionId = (req as any).sessionId || req.body.sessionId;
      if (sessionId) {
        await this.authService.logout(sessionId);
      }

      // Clear cookies
      this.clearCookies(res);

      // Return response
      res.status(200).json({
        success: true,
        data: { loggedOut: true },
      });
    } catch (error) {
      this.handleError(res, error, 'Logout failed');
    }
  }

  /**
   * Refresh access token using refresh token
   */
  async refresh(req: Request, res: Response): Promise<void> {
    try {
      const refreshToken = req.cookies?.[CONSTANTS.COOKIES.REFRESH_TOKEN] || req.body?.refreshToken;
      if (!refreshToken) {
        res.status(400).json({
          success: false,
          error: {
            code: 'REFRESH_TOKEN_REQUIRED',
            message: 'Refresh token is required',
          },
        });
        return;
      }

      // Call service to refresh token
      const result = await this.authService.refreshTokens(refreshToken);

      // Set new access token cookie
      res.cookie(CONSTANTS.COOKIES.ACCESS_TOKEN, result.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: result.expiresIn * 1000,
      });

      // Return response
      res.status(200).json({
        success: true,
        data: {
          accessToken: result.accessToken,
          expiresIn: result.expiresIn,
        },
      });
    } catch (error) {
      this.handleError(res, error, 'Token refresh failed');
    }
  }

  /**
   * Get user profile
   */
  async getProfile(req: Request, res: Response): Promise<void> {
    try {
      const user = (req as any).user;
      if (!user) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Unauthorized',
          },
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: { user },
      });
    } catch (error) {
      this.handleError(res, error, 'Profile fetch failed');
    }
  }

  /**
   * Change user password
   */
  async changePassword(req: Request, res: Response): Promise<void> {
    try {
      const user = (req as any).user;
      if (!user) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Unauthorized',
          },
        });
        return;
      }

      const { currentPassword, newPassword } = req.body;

      const success = await this.authService.changePassword({
        userId: user.id,
        currentPassword,
        newPassword,
      });

      if (!success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'CHANGE_PASSWORD_FAILED',
            message: 'Could not change password, check your current password',
          },
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: { changed: true },
      });
    } catch (error) {
      this.handleError(res, error, 'Change password failed');
    }
  }

  /**
   * Helper methods
   */
  private setCookies(res: Response, tokens: { accessToken: string; refreshToken: string; expiresIn: number; refreshExpiresIn: number }): void {
    res.cookie(CONSTANTS.COOKIES.ACCESS_TOKEN, tokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: tokens.expiresIn * 1000,
    });

    res.cookie(CONSTANTS.COOKIES.REFRESH_TOKEN, tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: tokens.refreshExpiresIn * 1000,
    });
  }

  private clearCookies(res: Response): void {
    res.clearCookie(CONSTANTS.COOKIES.ACCESS_TOKEN);
    res.clearCookie(CONSTANTS.COOKIES.REFRESH_TOKEN);
  }

  private handleError(res: Response, error: unknown, defaultMessage: string): void {
    const errorMessage = error instanceof Error ? error.message : defaultMessage;
    this.logger.error(defaultMessage, { error });
    
    if (errorMessage === 'Email already in use') {
      res.status(409).json({
        success: false,
        error: {
          code: 'EMAIL_EXISTS',
          message: 'Email already in use',
        },
      });
      return;
    }

    if (errorMessage === 'Username already in use') {
      res.status(409).json({
        success: false,
        error: {
          code: 'USERNAME_EXISTS',
          message: 'Username already in use',
        },
      });
      return;
    }

    if (errorMessage === 'Invalid email or password') {
      res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password',
        },
      });
      return;
    }

    if (errorMessage === 'Invalid or expired refresh token' || errorMessage === 'Session has expired') {
      res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_REFRESH_TOKEN',
          message: errorMessage,
        },
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: defaultMessage,
      },
    });
  }
}