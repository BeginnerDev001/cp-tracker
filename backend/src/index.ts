  import app from './app';
  import { env } from './config/env';
  import { logger } from './utils/logger';
  import { prisma } from './utils/db';

  // Why this file exists:
  // This is the entrypoint file of our Node backend. It imports the configured Express app,
  // starts listening on the validated PORT, and registers process event hooks to support
  // graceful shutdowns when Docker or the OS terminates the container.

  const server = app.listen(env.PORT, () => {
    logger.info(`🚀 LeetCode Analytics Backend listening on http://localhost:${env.PORT} in ${env.NODE_ENV} mode`);
  });

  /**
   * Clean up open resources (DB pools, port listeners) when the server shuts down.
   * Prevents hanging connections and memory leaks.
   */
  const gracefulShutdown = async (signal: string) => {
    logger.warn(`Received ${signal}. Starting graceful shutdown procedure...`);

    // 1. Stop accepting new HTTP requests and close the server port
    server.close(() => {
      logger.info('HTTP server closed.');

      // 2. Disconnect the Prisma client safely to free DB connections
      prisma.$disconnect()
        .then(() => {
          logger.info('Database connection closed cleanly.');
          process.exit(0); // Exit process successfully
        })
        .catch((error) => {
          logger.error('Error closing database connection during shutdown:', { error });
          process.exit(1); // Exit with error code
        });
    });

    // Force shutdown after 10 seconds if connections are taking too long to close
    setTimeout(() => {
      logger.error('Forcing abrupt shutdown after timeout.');
      process.exit(1);
    }, 10000);
  };

  // Listen for process events (e.g. Docker container stop commands)
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  // Catch unhandled exceptions that occurred outside route scopes
  process.on('uncaughtException', (error) => {
    logger.error('CRITICAL: Uncaught Exception thrown!', { error });
    // Graceful shutdown isn't safe here because the app state may be corrupted. Exit immediately.
    process.exit(1);
  });

  // Catch unhandled Promise rejections (e.g. unhandled async await errors)
  process.on('unhandledRejection', (reason) => {
    logger.error('CRITICAL: Unhandled Promise Rejection!', { reason });
    // Exiting is recommended in production for unhandled rejections to prevent memory corruption.
    process.exit(1);
  });
