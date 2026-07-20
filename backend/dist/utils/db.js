"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
const client_1 = require("@prisma/client");
const logger_1 = require("./logger");
const env_1 = require("../config/env");
// Why this file exists:
// Creating multiple instances of PrismaClient will exhaust the PostgreSQL connection pool
// and crash the app under load. We instantiate a single connection client as a singleton,
// export it, and reuse it across all route services.
// 1. Initialize PrismaClient with logging details tailored to the environment.
// In development, we stream SQL queries through our Winston logger to assist query auditing.
// In production, we omit query streams to protect PII and optimize database performance.
const prismaOptions = env_1.env.NODE_ENV === 'development'
    ? {
        log: [
            { emit: 'event', level: 'query' },
            { emit: 'stdout', level: 'error' },
            { emit: 'stdout', level: 'warn' },
        ],
    }
    : {
        log: [
            { emit: 'stdout', level: 'error' },
        ],
    };
exports.prisma = new client_1.PrismaClient(prismaOptions);
// 2. Register Winston query listeners during development
if (env_1.env.NODE_ENV === 'development') {
    // We cast to any here to access the 'on' events dynamically supported by prisma instances
    exports.prisma.$on('query', (e) => {
        logger_1.logger.debug(`Prisma SQL: ${e.query} | Params: ${e.params} | Duration: ${e.duration}ms`);
    });
}
