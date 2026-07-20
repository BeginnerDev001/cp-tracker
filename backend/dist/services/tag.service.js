"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTagBySlugService = exports.listTagsService = void 0;
const tag_repository_1 = require("../repositories/tag.repository");
const errors_1 = require("../utils/errors");
const listTagsService = async () => {
    return (0, tag_repository_1.findAllTags)();
};
exports.listTagsService = listTagsService;
const getTagBySlugService = async (slug) => {
    const tag = await (0, tag_repository_1.findTagBySlug)(slug);
    if (!tag) {
        throw new errors_1.NotFoundError(`Tag not found with slug ${slug}`);
    }
    return tag;
};
exports.getTagBySlugService = getTagBySlugService;
