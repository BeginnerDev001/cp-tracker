"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSessionByIdService = exports.listSessionsService = exports.endSessionService = exports.updateSessionService = exports.startSessionService = void 0;
const session_repository_1 = require("../repositories/session.repository");
const problem_repository_1 = require("../repositories/problem.repository");
const errors_1 = require("../utils/errors");
const startSessionService = async (input) => {
    // Idempotency check: if a session was just started within 60 seconds, return it
    const existingSession = await (0, session_repository_1.findConflictingSession)(input.userId, input.platformProblemId, input.startTime);
    if (existingSession) {
        return { session: existingSession, problem: null }; // Omit problem details to save a query if possible
    }
    const problem = await (0, problem_repository_1.upsertProblem)({
        platform: input.platform,
        platformProblemId: input.platformProblemId,
        slug: input.slug,
        title: input.title,
        url: input.url,
        difficulty: input.difficulty,
        contestId: input.contestId,
        acceptanceRate: input.acceptanceRate,
    });
    const session = await (0, session_repository_1.createSession)({
        userId: input.userId,
        problemId: problem.id,
        platform: input.platform,
        startTime: input.startTime,
        contestId: input.contestId,
    });
    return { session, problem };
};
exports.startSessionService = startSessionService;
const updateSessionService = async (input) => {
    const session = await (0, session_repository_1.findSessionById)(input.sessionId);
    if (!session) {
        throw new errors_1.NotFoundError(`Session "${input.sessionId}" not found`);
    }
    if (session.userId !== input.userId) {
        throw new errors_1.ForbiddenError('You do not have permission to update this session');
    }
    const updated = await (0, session_repository_1.updateSession)(input.sessionId, {
        accepted: input.accepted,
        submissionCount: input.submissionCount,
        language: input.language,
    });
    return updated;
};
exports.updateSessionService = updateSessionService;
const endSessionService = async (input) => {
    const session = await (0, session_repository_1.findSessionById)(input.sessionId);
    if (!session) {
        throw new errors_1.NotFoundError(`Session "${input.sessionId}" not found`);
    }
    if (session.userId !== input.userId) {
        throw new errors_1.ForbiddenError('You do not have permission to end this session');
    }
    if (session.endTime !== null) {
        throw new errors_1.BadRequestError('This session has already been ended');
    }
    if (input.endTime <= session.startTime) {
        throw new errors_1.BadRequestError(`endTime must be after startTime (startTime was ${session.startTime.toISOString()})`);
    }
    const durationSeconds = Math.floor((input.endTime.getTime() - session.startTime.getTime()) / 1000);
    const updated = await (0, session_repository_1.updateSession)(input.sessionId, {
        endTime: input.endTime,
        durationSeconds,
    });
    return updated;
};
exports.endSessionService = endSessionService;
const listSessionsService = async (input) => {
    const options = {
        userId: input.userId,
        page: input.page,
        limit: input.limit,
        sortBy: input.sortBy,
        sortOrder: input.sortOrder,
        platform: input.platform,
        difficulty: input.difficulty,
        slug: input.slug,
        accepted: input.accepted,
    };
    const { total, sessions } = await (0, session_repository_1.findSessionsByUser)(options);
    const totalPages = Math.ceil(total / input.limit);
    const hasNextPage = input.page < totalPages;
    const hasPreviousPage = input.page > 1;
    return {
        sessions,
        pagination: {
            total,
            page: input.page,
            limit: input.limit,
            totalPages,
            hasNextPage,
            hasPreviousPage,
        },
    };
};
exports.listSessionsService = listSessionsService;
const getSessionByIdService = async (sessionId, userId) => {
    const session = await (0, session_repository_1.findSessionById)(sessionId);
    if (!session) {
        throw new errors_1.NotFoundError(`Session "${sessionId}" not found`);
    }
    if (session.userId !== userId) {
        throw new errors_1.ForbiddenError('You do not have access to this session');
    }
    return session;
};
exports.getSessionByIdService = getSessionByIdService;
