"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findContests = exports.findContestByPlatformId = exports.upsertContest = void 0;
const db_1 = require("../utils/db");
const upsertContest = async (data) => {
    return db_1.prisma.contest.upsert({
        where: {
            platform_platformContestId: {
                platform: data.platform,
                platformContestId: data.platformContestId,
            },
        },
        create: data,
        update: {
            name: data.name,
            url: data.url,
            startTime: data.startTime,
            endTime: data.endTime,
        },
    });
};
exports.upsertContest = upsertContest;
const findContestByPlatformId = async (platform, platformContestId) => {
    return db_1.prisma.contest.findUnique({
        where: {
            platform_platformContestId: {
                platform,
                platformContestId,
            },
        },
    });
};
exports.findContestByPlatformId = findContestByPlatformId;
const findContests = async (options) => {
    const { page = 1, limit = 20, platform } = options;
    const skip = (page - 1) * limit;
    const where = {};
    if (platform)
        where.platform = platform;
    const [total, contests] = await Promise.all([
        db_1.prisma.contest.count({ where }),
        db_1.prisma.contest.findMany({
            where,
            orderBy: { startTime: 'desc' },
            skip,
            take: limit,
        }),
    ]);
    return { total, contests };
};
exports.findContests = findContests;
