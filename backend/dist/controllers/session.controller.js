"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSessionById = exports.getSessions = exports.endSession = exports.updateSession = exports.startSession = exports.listSessionsSchema = exports.updateSessionSchema = exports.endSessionSchema = exports.startSessionSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
const session_service_1 = require("../services/session.service");
exports.startSessionSchema = zod_1.z.object({
    body: zod_1.z.object({
        platform: zod_1.z.nativeEnum(client_1.Platform),
        platformProblemId: zod_1.z.string().min(1),
        slug: zod_1.z.string().min(1),
        title: zod_1.z.string().min(1),
        difficulty: zod_1.z.string().min(1),
        url: zod_1.z.string().url(),
        startTime: zod_1.z.coerce.date(),
        contestId: zod_1.z.string().uuid().optional(),
        acceptanceRate: zod_1.z.number().min(0).max(100).optional(),
    }),
});
exports.endSessionSchema = zod_1.z.object({
    body: zod_1.z.object({
        sessionId: zod_1.z.string().uuid(),
        endTime: zod_1.z.coerce.date(),
    }),
});
exports.updateSessionSchema = zod_1.z.object({
    params: zod_1.z.object({ id: zod_1.z.string().uuid() }),
    body: zod_1.z.object({
        accepted: zod_1.z.boolean().optional(),
        submissionCount: zod_1.z.number().int().min(1).optional(),
        language: zod_1.z.string().optional(),
    }).refine(body => Object.keys(body).length > 0, {
        message: 'At least one field must be provided for update',
    }),
});
exports.listSessionsSchema = zod_1.z.object({
    query: zod_1.z.object({
        page: zod_1.z.coerce.number().int().min(1).default(1),
        limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
        sortBy: zod_1.z.enum(['startTime', 'durationSeconds']).default('startTime'),
        sortOrder: zod_1.z.enum(['asc', 'desc']).default('desc'),
        platform: zod_1.z.nativeEnum(client_1.Platform).optional(),
        difficulty: zod_1.z.string().optional(),
        slug: zod_1.z.string().optional(),
        accepted: zod_1.z.coerce.boolean().optional(),
    }),
});
const startSession = async (req, res, next) => {
    try {
        const { platform, platformProblemId, slug, title, difficulty, url, startTime, contestId, acceptanceRate } = req.body;
        const { session, problem } = await (0, session_service_1.startSessionService)({
            userId: req.user.id,
            platform,
            platformProblemId,
            slug,
            title,
            difficulty,
            url,
            startTime,
            contestId,
            acceptanceRate,
        });
        res.status(201).json({
            status: 'success',
            message: 'Session started',
            data: {
                sessionId: session.id,
                startTime: session.startTime,
                problem: problem ? {
                    id: problem.id,
                    slug: problem.slug,
                    title: problem.title,
                    platform: problem.platform,
                } : null,
            },
        });
    }
    catch (error) {
        next(error);
    }
};
exports.startSession = startSession;
const updateSession = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { accepted, submissionCount, language } = req.body;
        const updated = await (0, session_service_1.updateSessionService)({
            userId: req.user.id,
            sessionId: id,
            accepted,
            submissionCount,
            language,
        });
        res.status(200).json({
            status: 'success',
            message: 'Session updated',
            data: updated,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.updateSession = updateSession;
const endSession = async (req, res, next) => {
    try {
        const { sessionId, endTime } = req.body;
        const updated = await (0, session_service_1.endSessionService)({
            userId: req.user.id,
            sessionId,
            endTime,
        });
        res.status(200).json({
            status: 'success',
            message: 'Session ended',
            data: {
                sessionId: updated.id,
                startTime: updated.startTime,
                endTime: updated.endTime,
                durationSeconds: updated.durationSeconds,
            },
        });
    }
    catch (error) {
        next(error);
    }
};
exports.endSession = endSession;
const getSessions = async (req, res, next) => {
    try {
        const query = req.query;
        const result = await (0, session_service_1.listSessionsService)({
            userId: req.user.id,
            page: query.page,
            limit: query.limit,
            sortBy: query.sortBy,
            sortOrder: query.sortOrder,
            platform: query.platform,
            difficulty: query.difficulty,
            slug: query.slug,
            accepted: query.accepted,
        });
        res.status(200).json({
            status: 'success',
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getSessions = getSessions;
const getSessionById = async (req, res, next) => {
    try {
        const session = await (0, session_service_1.getSessionByIdService)(req.params.id, req.user.id);
        res.status(200).json({
            status: 'success',
            data: { session },
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getSessionById = getSessionById;
