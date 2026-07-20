"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = void 0;
const zod_1 = require("zod");
const errors_1 = require("../utils/errors");
const logger_1 = require("../utils/logger");
const env_1 = require("../config/env");
// Why this file exists:
// Express requires a specialized signature middleware (4 arguments: err, req, res, next)
// to catch thrown errors globally. Without this, errors will crash the Node server
// or be returned to the client as raw stack trace text dumps (massive security risk).
// This middleware sanitizes errors, handles Zod validation errors, and maps operational errors to JSON.
const errorHandler = (err, req, res, _next) => {
    // 1. Log the error stack trace using winston
    logger_1.logger.error(`${err.name}: ${err.message}`, {
        url: req.originalUrl,
        method: req.method,
        stack: err.stack,
    });
    // 2. Handle Zod schema validation errors
    if (err instanceof zod_1.ZodError) {
        res.status(400).json({
            status: 'error',
            message: 'Validation failed',
            errors: err.errors.map((issue) => ({
                field: issue.path.join('.'),
                message: issue.message,
            })),
        });
        return;
    }
    // 3. Handle custom AppError exceptions (operational errors)
    if (err instanceof errors_1.AppError) {
        res.status(err.statusCode).json({
            status: 'error',
            message: err.message,
        });
        return;
    }
    // 4. Handle generic unhandled errors (bugs, database drops, runtime errors)
    const isDev = env_1.env.NODE_ENV === 'development';
    res.status(500).json({
        status: 'error',
        message: isDev ? err.message : 'Internal Server Error',
        // Only expose stack traces during local development to assist debugging
        stack: isDev ? err.stack : undefined,
    });
};
exports.errorHandler = errorHandler;
