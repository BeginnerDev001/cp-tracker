import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { errorHandler } from './middleware/error.middleware';
import { prisma } from './utils/db';
import { logger, logStream } from './utils/logger';
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import sessionRoutes from './routes/session.routes';
import problemRoutes from './routes/problem.routes';
import tagRoutes from './routes/tag.routes';
import contestRoutes from './routes/contest.routes';
import statsRoutes from './routes/stats.routes';

// Why this file exists:
// This file initializes the Express app, attaches security and utility middlewares,
// and mounts the router endpoints. It decouples app configuration from server port listeners,
// which is useful for testing (we can run tests against the app without opening ports).

const app = express();

// ==========================================
// 1. Mount Security & Utility Middlewares
// ==========================================

// Helmet sets HTTP response headers to protect against common web vulnerabilities (XSS, Clickjacking)
app.use(helmet());

// CORS enables cross-origin resource sharing so our Vite dashboard (localhost:5173) can talk to the API
app.use(cors({
  origin: '*', // We can restrict this in production to specific dashboard domains
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Express built-in parser maps raw JSON request bodies into JS objects under req.body
app.use(express.json());

// Morgan listens to HTTP traffic and prints logs. We hook it into our winston logStream.
// We use the standard 'dev' format locally and a combined style if running in production.
const morganFormat = app.get('env') === 'production' ? 'combined' : 'dev';
app.use(morgan(morganFormat, { stream: logStream }));

// ==========================================
// 2. Define Routes
// ==========================================

// Mount authentication, user, and tracking routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/problems', problemRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/contests', contestRoutes);
app.use('/api/stats', statsRoutes);

/**
 * @route   GET /api/health
 * @desc    API and Database connectivity audit checks
 * @access  Public
 */
app.get('/api/health', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    // Audit check: Verify database connection is alive by running a trivial SQL query
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: 'UP',
      timestamp: new Date().toISOString(),
      services: {
        api: 'UP',
        database: 'UP',
      },
    });
  } catch (error) {
    logger.error('Health check failed', { error });
    // Pass the error to the global handler, which sends an appropriate HTTP response
    next(error);
  }
});

// Fallback matching for unknown route requests (404 handler)
app.use((req: Request, res: Response): void => {
  res.status(404).json({
    status: 'error',
    message: `Cannot ${req.method} ${req.originalUrl} - Endpoint not found`,
  });
});

// ==========================================
// 3. Centralized Error Handler Middleware
// ==========================================
// IMPORTANT: errorHandler MUST be defined last in the middleware stack to catch all errors
app.use(errorHandler);

export default app;
