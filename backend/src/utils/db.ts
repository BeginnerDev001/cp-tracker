import { PrismaClient } from '@prisma/client';
import { logger } from './logger';
import { env } from '../config/env';

// Why this file exists:
// Creating multiple instances of PrismaClient will exhaust the PostgreSQL connection pool
// and crash the app under load. We instantiate a single connection client as a singleton,
// export it, and reuse it across all route services.

// 1. Initialize PrismaClient with logging details tailored to the environment.
// In development, we stream SQL queries through our Winston logger to assist query auditing.
// In production, we omit query streams to protect PII and optimize database performance.
const prismaOptions = env.NODE_ENV === 'development'
  ? {
      log: [
        { emit: 'event' as const, level: 'query' as const },
        { emit: 'stdout' as const, level: 'error' as const },
        { emit: 'stdout' as const, level: 'warn' as const },
      ],
    }
  : {
      log: [
        { emit: 'stdout' as const, level: 'error' as const },
      ],
    };

export const prisma = new PrismaClient(prismaOptions);

// 2. Register Winston query listeners during development
if (env.NODE_ENV === 'development') {
  // We cast to any here to access the 'on' events dynamically supported by prisma instances
  (prisma as any).$on('query', (e: { query: string; params: string; duration: number }) => {
    logger.debug(`Prisma SQL: ${e.query} | Params: ${e.params} | Duration: ${e.duration}ms`);
  });
}
