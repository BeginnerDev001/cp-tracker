"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findSessionsByUser = exports.updateSession = exports.findConflictingSession = exports.findSessionById = exports.createSession = void 0;
const db_1 = require("../utils/db");
const createSession = async (data) => {
    return db_1.prisma.solveSession.create({
        data: {
            userId: data.userId,
            problemId: data.problemId,
            platform: data.platform,
            startTime: data.startTime,
            contestId: data.contestId,
        },
    });
};
exports.createSession = createSession;
const findSessionById = async (id) => {
    return db_1.prisma.solveSession.findUnique({
        where: { id },
        include: {
            problem: true,
        },
    });
};
exports.findSessionById = findSessionById;
const findConflictingSession = async (userId, problemId, startTime) => {
    // Check for a session within 60 seconds of the incoming start time
    const timeWindow = new Date(startTime.getTime() - 60000);
    const timeWindowEnd = new Date(startTime.getTime() + 60000);
    return db_1.prisma.solveSession.findFirst({
        where: {
            userId,
            problemId,
            startTime: {
                gte: timeWindow,
                lte: timeWindowEnd,
            },
        },
    });
};
exports.findConflictingSession = findConflictingSession;
const updateSession = async (id, data) => {
    return db_1.prisma.solveSession.update({
        where: { id },
        data,
    });
};
exports.updateSession = updateSession;
const findSessionsByUser = async (options) => {
    const { userId, page, limit, sortBy, sortOrder, platform, difficulty, slug, accepted } = options;
    const skip = (page - 1) * limit;
    const where = {
        userId,
    };
    if (platform)
        where.platform = platform;
    if (accepted !== undefined)
        where.accepted = accepted;
    if (difficulty || slug) {
        where.problem = {};
        if (difficulty) {
            where.problem.difficulty = difficulty;
        }
        if (slug) {
            where.problem.slug = {
                contains: slug,
                mode: 'insensitive',
            };
        }
    }
    const [total, sessions] = await Promise.all([
        db_1.prisma.solveSession.count({ where }),
        db_1.prisma.solveSession.findMany({
            where,
            include: {
                problem: {
                    select: {
                        id: true,
                        slug: true,
                        title: true,
                        difficulty: true,
                        url: true,
                        platform: true,
                    },
                },
            },
            orderBy: { [sortBy]: sortOrder },
            skip,
            take: limit,
        }),
    ]);
    return { total, sessions };
};
exports.findSessionsByUser = findSessionsByUser;
