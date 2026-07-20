"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProblemByPlatformAndSlug = exports.getProblems = exports.getProblemSchema = exports.listProblemsSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
const problem_service_1 = require("../services/problem.service");
exports.listProblemsSchema = zod_1.z.object({
    query: zod_1.z.object({
        page: zod_1.z.coerce.number().int().min(1).default(1),
        limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
        platform: zod_1.z.nativeEnum(client_1.Platform).optional(),
        difficulty: zod_1.z.string().optional(),
        tag: zod_1.z.string().optional(),
        slug: zod_1.z.string().optional(),
    }),
});
exports.getProblemSchema = zod_1.z.object({
    params: zod_1.z.object({
        platform: zod_1.z.nativeEnum(client_1.Platform),
        slug: zod_1.z.string().min(1),
    }),
});
const getProblems = async (req, res, next) => {
    try {
        const query = req.query;
        const result = await (0, problem_service_1.listProblemsService)({
            page: query.page,
            limit: query.limit,
            platform: query.platform,
            difficulty: query.difficulty,
            tag: query.tag,
            slug: query.slug,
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
exports.getProblems = getProblems;
const getProblemByPlatformAndSlug = async (req, res, next) => {
    try {
        const { platform, slug } = req.params;
        const problem = await (0, problem_service_1.getProblemBySlugService)(platform, slug);
        res.status(200).json({
            status: 'success',
            data: { problem },
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getProblemByPlatformAndSlug = getProblemByPlatformAndSlug;
