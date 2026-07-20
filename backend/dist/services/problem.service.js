"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listProblemsService = exports.getProblemBySlugService = void 0;
const problem_repository_1 = require("../repositories/problem.repository");
const errors_1 = require("../utils/errors");
const getProblemBySlugService = async (platform, slug) => {
    const problem = await (0, problem_repository_1.findProblemByPlatformAndSlug)(platform, slug);
    if (!problem) {
        throw new errors_1.NotFoundError(`Problem not found for platform ${platform} with slug ${slug}`);
    }
    return problem;
};
exports.getProblemBySlugService = getProblemBySlugService;
const listProblemsService = async (input) => {
    const options = {
        page: input.page,
        limit: input.limit,
        platform: input.platform,
        difficulty: input.difficulty,
        tag: input.tag,
        slug: input.slug,
    };
    const { total, problems } = await (0, problem_repository_1.findProblems)(options);
    const totalPages = Math.ceil(total / input.limit);
    return {
        problems,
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
exports.listProblemsService = listProblemsService;
