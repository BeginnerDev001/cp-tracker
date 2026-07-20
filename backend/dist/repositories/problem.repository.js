"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findProblems = exports.findProblemById = exports.findProblemByPlatformAndSlug = exports.upsertProblem = void 0;
const db_1 = require("../utils/db");
const upsertProblem = async (data) => {
    return db_1.prisma.problem.upsert({
        where: {
            platform_platformProblemId: {
                platform: data.platform,
                platformProblemId: data.platformProblemId,
            },
        },
        create: data,
        update: {
            title: data.title,
            url: data.url,
            difficulty: data.difficulty,
            acceptanceRate: data.acceptanceRate,
            totalSolves: data.totalSolves,
            contestId: data.contestId,
        },
    });
};
exports.upsertProblem = upsertProblem;
const findProblemByPlatformAndSlug = async (platform, slug) => {
    return db_1.prisma.problem.findUnique({
        where: {
            platform_slug: {
                platform,
                slug,
            },
        },
        include: {
            tags: {
                include: {
                    tag: true,
                },
            },
        },
    });
};
exports.findProblemByPlatformAndSlug = findProblemByPlatformAndSlug;
const findProblemById = async (id) => {
    return db_1.prisma.problem.findUnique({
        where: { id },
    });
};
exports.findProblemById = findProblemById;
const findProblems = async (options) => {
    const { page = 1, limit = 20, platform, difficulty, tag, slug } = options;
    const skip = (page - 1) * limit;
    const where = {};
    if (platform)
        where.platform = platform;
    if (difficulty)
        where.difficulty = difficulty;
    if (slug) {
        where.slug = {
            contains: slug,
            mode: 'insensitive',
        };
    }
    if (tag) {
        where.tags = {
            some: {
                tag: {
                    slug: tag,
                },
            },
        };
    }
    const [total, problems] = await Promise.all([
        db_1.prisma.problem.count({ where }),
        db_1.prisma.problem.findMany({
            where,
            include: {
                tags: {
                    include: {
                        tag: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
            skip,
            take: limit,
        }),
    ]);
    return { total, problems };
};
exports.findProblems = findProblems;
