"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logStream = exports.logger = void 0;
const winston_1 = __importDefault(require("winston"));
const env_1 = require("../config/env");
// Why this file exists:
// Structured logging is critical for production visibility. Standard console.log statements
// lack severity levels (e.g., info vs. error) and timestamps.
// This utility leverages Winston to configure structured logs that output in:
// - Colored, readable formats to the console for developers.
// - Structured JSON formats to flat files for production log parsers and diagnostics.
// 1. Define custom log formats
const customFormat = winston_1.default.format.combine(winston_1.default.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), winston_1.default.format.errors({ stack: true }), // Automatically append error stack traces
winston_1.default.format.splat(), // Support string interpolation (e.g. %s, %d)
winston_1.default.format.json() // Default output structure is JSON for stability
);
// 2. Initialize the Winston logger instance
exports.logger = winston_1.default.createLogger({
    level: env_1.env.NODE_ENV === 'production' ? 'info' : 'debug',
    format: customFormat,
    defaultMeta: { service: 'leetcode-analytics-backend' }, // Metadata appended to every log
    transports: [
        // Write all logs with level 'error' and below to error.log
        new winston_1.default.transports.File({
            filename: 'logs/error.log',
            level: 'error',
            maxsize: 5242880, // 5MB limit per file
            maxFiles: 5, // Retain up to 5 rotated files
        }),
        // Write all logs (info, warn, error) to combined.log
        new winston_1.default.transports.File({
            filename: 'logs/combined.log',
            maxsize: 5242880, // 5MB limit
            maxFiles: 5,
        }),
    ],
});
// 3. If we are NOT in production, also log to the console with custom formatting
if (env_1.env.NODE_ENV !== 'production') {
    exports.logger.add(new winston_1.default.transports.Console({
        format: winston_1.default.format.combine(winston_1.default.format.colorize(), // Add color matching severity level
        winston_1.default.format.printf(({ timestamp, level, message, service, ...meta }) => {
            // Destructure metadata to display clean messages
            const metaString = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
            return `[${timestamp}] [${level}] [${service}]: ${message} ${metaString}`;
        })),
    }));
}
// 4. Create a stream helper specifically for Morgan HTTP request logging middleware
exports.logStream = {
    write: (message) => {
        // Morgan output terminates with a newline, which we trim before logging via winston
        exports.logger.info(message.trim());
    },
};
