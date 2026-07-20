"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTagBySlug = exports.getTags = exports.getTagSchema = void 0;
const zod_1 = require("zod");
const tag_service_1 = require("../services/tag.service");
exports.getTagSchema = zod_1.z.object({
    params: zod_1.z.object({
        slug: zod_1.z.string().min(1),
    }),
});
const getTags = async (_req, res, next) => {
    try {
        const tags = await (0, tag_service_1.listTagsService)();
        res.status(200).json({
            status: 'success',
            data: { tags },
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getTags = getTags;
const getTagBySlug = async (req, res, next) => {
    try {
        const tag = await (0, tag_service_1.getTagBySlugService)(req.params.slug);
        res.status(200).json({
            status: 'success',
            data: { tag },
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getTagBySlug = getTagBySlug;
