"use strict";
// Why this file exists:
// This module provides custom error classes extending the native Error class.
// Defining custom error types allows our controllers and services to throw specific,
// predictable exceptions with customized HTTP status codes and payloads.
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConflictError = exports.NotFoundError = exports.ForbiddenError = exports.UnauthorizedError = exports.BadRequestError = exports.AppError = void 0;
class AppError extends Error {
    statusCode;
    isOperational;
    /**
     * Constructs a custom AppError
     * @param statusCode - HTTP Status Code (e.g., 400, 404, 401)
     * @param message - Descriptive error message
     * @param isOperational - True if the error is a predictable runtime exception (validation, not found)
     *                        vs. a system bug (database crash, syntax error)
     */
    constructor(statusCode, message, isOperational = true) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        // Restore the prototype chain to ensure type checks work correctly (instanceof AppError)
        Object.setPrototypeOf(this, new.target.prototype);
        // Capture the stack trace, omitting this constructor call from the trace
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
// Below are specific helper classes for common HTTP status responses:
/**
 * 400 Bad Request: Client sent invalid input or missing required fields
 */
class BadRequestError extends AppError {
    constructor(message = 'Bad Request') {
        super(400, message);
    }
}
exports.BadRequestError = BadRequestError;
/**
 * 401 Unauthorized: Authentication credentials missing or invalid
 */
class UnauthorizedError extends AppError {
    constructor(message = 'Unauthorized') {
        super(401, message);
    }
}
exports.UnauthorizedError = UnauthorizedError;
/**
 * 403 Forbidden: Client is authenticated but lacks access rights to the resource
 */
class ForbiddenError extends AppError {
    constructor(message = 'Forbidden') {
        super(403, message);
    }
}
exports.ForbiddenError = ForbiddenError;
/**
 * 404 Not Found: Requested database row or API endpoint does not exist
 */
class NotFoundError extends AppError {
    constructor(message = 'Resource not found') {
        super(404, message);
    }
}
exports.NotFoundError = NotFoundError;
/**
 * 409 Conflict: Request conflicts with current database state (e.g. duplicate email)
 */
class ConflictError extends AppError {
    constructor(message = 'Resource conflict') {
        super(409, message);
    }
}
exports.ConflictError = ConflictError;
