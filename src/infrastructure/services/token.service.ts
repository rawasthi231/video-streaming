import jwt from 'jsonwebtoken';
import { JWTPayload, TokenType } from '../../core/domain/auth.entity';

/**
 * Token service for generating and verifying JWT tokens
 */
export class TokenService {
  private readonly accessTokenSecret: string;
  private readonly refreshTokenSecret: string;
  private readonly accessTokenExpiry: string | number;
  private readonly refreshTokenExpiry: string | number;
  private readonly issuer: string;
  private readonly audience: string;

  constructor(config: {
    accessTokenSecret: string;
    refreshTokenSecret: string;
    accessTokenExpiry: string | number;
    refreshTokenExpiry: string | number;
    issuer: string;
    audience: string;
  }) {
    this.accessTokenSecret = config.accessTokenSecret;
    this.refreshTokenSecret = config.refreshTokenSecret;
    this.accessTokenExpiry = config.accessTokenExpiry;
    this.refreshTokenExpiry = config.refreshTokenExpiry;
    this.issuer = config.issuer;
    this.audience = config.audience;
  }

  /**
   * Generate a JWT token
   */
  generateToken(userId: string, sessionId: string, type: TokenType): string {
    const secret = type === 'access' ? this.accessTokenSecret : this.refreshTokenSecret;
    const expiresIn = (type === 'access' ? this.accessTokenExpiry : this.refreshTokenExpiry);

    const payload = {
      userId,
      sessionId,
      type,
    };

    const options = {
      expiresIn: expiresIn as number,
      issuer: this.issuer,
      audience: this.audience,
    };

    return jwt.sign(payload, secret, options);
  }

  /**
   * Verify a JWT token
   */
  verifyToken(token: string, type: TokenType): JWTPayload | null {
    try {
      const secret = type === 'access' ? this.accessTokenSecret : this.refreshTokenSecret;
      
      const options = {
        issuer: this.issuer,
        audience: this.audience,
      };

      const decoded = jwt.verify(token, secret, options) as JWTPayload;

      if (decoded.type !== type) {
        return null;
      }

      return decoded;
    } catch (error) {
      return null;
    }
  }

  /**
   * Calculate expiry time in seconds from token
   */
  calculateExpirySeconds(token: string): number {
    try {
      const decoded = jwt.decode(token) as { exp?: number };
      if (!decoded || !decoded.exp) {
        return 0;
      }

      return decoded.exp - Math.floor(Date.now() / 1000);
    } catch (error) {
      return 0;
    }
  }
}