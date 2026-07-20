"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const error_middleware_1 = require("./middleware/error.middleware");
const db_1 = require("./utils/db");
const logger_1 = require("./utils/logger");
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const user_routes_1 = __importDefault(require("./routes/user.routes"));
const session_routes_1 = __importDefault(require("./routes/session.routes"));
const problem_routes_1 = __importDefault(require("./routes/problem.routes"));
const tag_routes_1 = __importDefault(require("./routes/tag.routes"));
const contest_routes_1 = __importDefault(require("./routes/contest.routes"));
const stats_routes_1 = __importDefault(require("./routes/stats.routes"));
// Why this file exists:
// This file initializes the Express app, attaches security and utility middlewares,
// and mounts the router endpoints. It decouples app configuration from server port listeners,
// which is useful for testing (we can run tests against the app without opening ports).
const app = (0, express_1.default)();
// ==========================================
// 1. Mount Security & Utility Middlewares
// ==========================================
// Helmet sets HTTP response headers to protect against common web vulnerabilities (XSS, Clickjacking)
app.use((0, helmet_1.default)());
// CORS enables cross-origin resource sharing so our Vite dashboard (localhost:5173) can talk to the API
app.use((0, cors_1.default)({
    origin: '*', // We can restrict this in production to specific dashboard domains
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));
// Express built-in parser maps raw JSON request bodies into JS objects under req.body
app.use(express_1.default.json());
// Morgan listens to HTTP traffic and prints logs. We hook it into our winston logStream.
// We use the standard 'dev' format locally and a combined style if running in production.
const morganFormat = app.get('env') === 'production' ? 'combined' : 'dev';
app.use((0, morgan_1.default)(morganFormat, { stream: logger_1.logStream }));
// ==========================================
// 2. Define Routes
// ==========================================
// Mount authentication, user, and tracking routes
app.use('/api/auth', auth_routes_1.default);
app.use('/api/users', user_routes_1.default);
app.use('/api/sessions', session_routes_1.default);
app.use('/api/problems', problem_routes_1.default);
app.use('/api/tags', tag_routes_1.default);
app.use('/api/contests', contest_routes_1.default);
app.use('/api/stats', stats_routes_1.default);
/**
 * @route   GET /api/health
 * @desc    API and Database connectivity audit checks
 * @access  Public
 */
app.get('/api/health', async (_req, res, next) => {
    try {
        // Audit check: Verify database connection is alive by running a trivial SQL query
        await db_1.prisma.$queryRaw `SELECT 1`;
        res.status(200).json({
            status: 'UP',
            timestamp: new Date().toISOString(),
            services: {
                api: 'UP',
                database: 'UP',
            },
        });
    }
    catch (error) {
        logger_1.logger.error('Health check failed', { error });
        // Pass the error to the global handler, which sends an appropriate HTTP response
        next(error);
    }
});
// Fallback matching for unknown route requests (404 handler)
app.use((req, res) => {
    res.status(404).json({
        status: 'error',
        message: `Cannot ${req.method} ${req.originalUrl} - Endpoint not found`,
    });
});
// ==========================================
// 3. Centralized Error Handler Middleware
// ==========================================
// IMPORTANT: errorHandler MUST be defined last in the middleware stack to catch all errors
app.use(error_middleware_1.errorHandler);
exports.default = app;
