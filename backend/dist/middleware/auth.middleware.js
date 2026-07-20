"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = void 0;
const jwt_1 = require("../utils/jwt");
const errors_1 = require("../utils/errors");
// Why this file exists:
// This middleware is used to lock down specific Express routes (making them private/protected).
// It acts as a guard that intercepts requests, extracts the JWT from HTTP headers,
// verifies it, and grants or rejects access. If granted, it populates 'req.user' for the controller.
/**
 * Express middleware to authenticate requests using standard JWT Bearer tokens.
 * Secure routes by placing this middleware before your route controllers.
 *
 * @param req - Express request object
 * @param _res - Express response object
 * @param next - Express next middleware function
 */
const requireAuth = (req, _res, next) => {
    try {
        const authHeader = req.headers.authorization;
        // 1. Verify that the Authorization header is present and starts with 'Bearer '
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new errors_1.UnauthorizedError('Access denied. No authentication token provided.');
        }
        // 2. Extract the token string (splitting 'Bearer <token>')
        const token = authHeader.split(' ')[1];
        if (!token) {
            throw new errors_1.UnauthorizedError('Access denied. Token is missing.');
        }
        // 3. Verify the token using our jwt utility helper.
        // If verification fails, verifyToken throws an UnauthorizedError, sending control to the catch block.
        const decoded = (0, jwt_1.verifyToken)(token);
        // 4. Attach the decoded user ID payload to the request object.
        // This makes 'req.user.id' available to all downstream middlewares and controllers.
        req.user = {
            id: decoded.id,
        };
        // 5. Proceed to the next middleware or route handler in the pipeline.
        return next();
    }
    catch (error) {
        // Forward any authentication errors directly to the global Express error handler
        return next(error);
    }
};
exports.requireAuth = requireAuth;
