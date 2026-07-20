import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UnauthorizedError } from './errors';

// Why this file exists:
// This module encapsulates all operations related to JSON Web Tokens (signing and verifying).
// Keeping token signing and parsing logic centralized makes it easy to update security algorithms,
// key rotations, or token payload shapes in one single location.

/**
 * Interface defining the payload stored within signed JWT tokens.
 * Currently, we only store the user's unique database ID.
 */
export interface TokenPayload {
  id: string;
}

/**
 * Generates a signed JWT access token for a given user ID.
 * 
 * @param payload - The payload data containing user ID to sign
 * @returns A cryptographically signed token string
 */
export const signToken = (payload: TokenPayload): string => {
  // We use the validated JWT_SECRET and JWT_EXPIRES_IN values from our environment variables
  // We cast to any to resolve compatibility between raw environment strings and branded ms.StringValue types.
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as any,
  });
};


/**
 * Decrypts and verifies a JWT token's signature and expiration status.
 * If the token is invalid or has expired, it throws an UnauthorizedError.
 * 
 * @param token - The raw JWT token string to verify
 * @returns The decoded TokenPayload object if signature is valid
 * @throws UnauthorizedError if signature is invalid or expired
 */
export const verifyToken = (token: string): TokenPayload => {
  try {
    // jwt.verify cryptographically checks the token signature using the secret key
    const decoded = jwt.verify(token, env.JWT_SECRET);
    
    // Validate that the decoded structure matches our expected TokenPayload shape
    if (typeof decoded === 'object' && decoded !== null && 'id' in decoded) {
      return decoded as TokenPayload;
    }
    
    throw new UnauthorizedError('Invalid token structure');
  } catch (error) {
    // Handle specific JWT expiration error
    if (error instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError('Authentication token has expired. Please login again.');
    }
    // Handle signature invalidation errors
    if (error instanceof jwt.JsonWebTokenError) {
      throw new UnauthorizedError('Invalid authentication token');
    }
    // Forward any other unexpected token failures
    throw new UnauthorizedError('Token verification failed');
  }
};
