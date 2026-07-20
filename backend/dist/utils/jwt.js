"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyToken = exports.signToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const errors_1 = require("./errors");
/**
 * Generates a signed JWT access token for a given user ID.
 *
 * @param payload - The payload data containing user ID to sign
 * @returns A cryptographically signed token string
 */
const signToken = (payload) => {
    // We use the validated JWT_SECRET and JWT_EXPIRES_IN values from our environment variables
    // We cast to any to resolve compatibility between raw environment strings and branded ms.StringValue types.
    return jsonwebtoken_1.default.sign(payload, env_1.env.JWT_SECRET, {
        expiresIn: env_1.env.JWT_EXPIRES_IN,
    });
};
exports.signToken = signToken;
/**
 * Decrypts and verifies a JWT token's signature and expiration status.
 * If the token is invalid or has expired, it throws an UnauthorizedError.
 *
 * @param token - The raw JWT token string to verify
 * @returns The decoded TokenPayload object if signature is valid
 * @throws UnauthorizedError if signature is invalid or expired
 */
const verifyToken = (token) => {
    try {
        // jwt.verify cryptographically checks the token signature using the secret key
        const decoded = jsonwebtoken_1.default.verify(token, env_1.env.JWT_SECRET);
        // Validate that the decoded structure matches our expected TokenPayload shape
        if (typeof decoded === 'object' && decoded !== null && 'id' in decoded) {
            return decoded;
        }
        throw new errors_1.UnauthorizedError('Invalid token structure');
    }
    catch (error) {
        // Handle specific JWT expiration error
        if (error instanceof jsonwebtoken_1.default.TokenExpiredError) {
            throw new errors_1.UnauthorizedError('Authentication token has expired. Please login again.');
        }
        // Handle signature invalidation errors
        if (error instanceof jsonwebtoken_1.default.JsonWebTokenError) {
            throw new errors_1.UnauthorizedError('Invalid authentication token');
        }
        // Forward any other unexpected token failures
        throw new errors_1.UnauthorizedError('Token verification failed');
    }
};
exports.verifyToken = verifyToken;
