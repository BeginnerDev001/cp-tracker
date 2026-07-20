"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getContestByPlatformAndId = exports.getContests = exports.getContestSchema = exports.listContestsSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
const contest_service_1 = require("../services/contest.service");
exports.listContestsSchema = zod_1.z.object({
    query: zod_1.z.object({
        page: zod_1.z.coerce.number().int().min(1).default(1),
        limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
        platform: zod_1.z.nativeEnum(client_1.Platform).optional(),
    }),
});
exports.getContestSchema = zod_1.z.object({
    params: zod_1.z.object({
        platform: zod_1.z.nativeEnum(client_1.Platform),
        platformContestId: zod_1.z.string().min(1),
    }),
});
const getContests = async (req, res, next) => {
    try {
        const query = req.query;
        const result = await (0, contest_service_1.listContestsService)({
            page: query.page,
            limit: query.limit,
            platform: query.platform,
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
exports.getContests = getContests;
const getContestByPlatformAndId = async (req, res, next) => {
    try {
        const { platform, platformContestId } = req.params;
        const contest = await (0, contest_service_1.getContestByPlatformIdService)(platform, platformContestId);
        res.status(200).json({
            status: 'success',
            data: { contest },
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getContestByPlatformAndId = getContestByPlatformAndId;
