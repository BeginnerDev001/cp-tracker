"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listContestsService = exports.getContestByPlatformIdService = void 0;
const contest_repository_1 = require("../repositories/contest.repository");
const errors_1 = require("../utils/errors");
const getContestByPlatformIdService = async (platform, platformContestId) => {
    const contest = await (0, contest_repository_1.findContestByPlatformId)(platform, platformContestId);
    if (!contest) {
        throw new errors_1.NotFoundError(`Contest not found for platform ${platform} with id ${platformContestId}`);
    }
    return contest;
};
exports.getContestByPlatformIdService = getContestByPlatformIdService;
const listContestsService = async (input) => {
    const options = {
        page: input.page,
        limit: input.limit,
        platform: input.platform,
    };
    const { total, contests } = await (0, contest_repository_1.findContests)(options);
    const totalPages = Math.ceil(total / input.limit);
    return {
        contests,
        pagination: {
            total,
            page: input.page,
            limit: input.limit,
            totalPages,
            hasNextPage: input.page < totalPages,
            hasPreviousPage: input.page > 1,
        },
    };
};
exports.listContestsService = listContestsService;
