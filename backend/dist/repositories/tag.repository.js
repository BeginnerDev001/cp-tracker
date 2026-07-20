"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findTagBySlug = exports.findAllTags = exports.linkTagsToProblem = exports.upsertTags = void 0;
const db_1 = require("../utils/db");
const upsertTags = async (tagNames) => {
    // Prisma doesn't have createMany returning IDs or a simple upsertMany.
    // Since tag list is usually small per problem, we can do them sequentially or in a transaction.
    const tags = await Promise.all(tagNames.map(async (name) => {
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        return db_1.prisma.tag.upsert({
            where: { name },
            create: { name, slug },
            update: {},
        });
    }));
    return tags;
};
exports.upsertTags = upsertTags;
const linkTagsToProblem = async (problemId, tagIds) => {
    // First clear existing tags for the problem
    await db_1.prisma.problemTag.deleteMany({
        where: { problemId },
    });
    // Create new links
    if (tagIds.length > 0) {
        await db_1.prisma.problemTag.createMany({
            data: tagIds.map(tagId => ({
                problemId,
                tagId,
            })),
            skipDuplicates: true,
        });
    }
};
exports.linkTagsToProblem = linkTagsToProblem;
const findAllTags = async () => {
    return db_1.prisma.tag.findMany({
        orderBy: { name: 'asc' },
    });
};
exports.findAllTags = findAllTags;
const findTagBySlug = async (slug) => {
    return db_1.prisma.tag.findUnique({
        where: { slug },
    });
};
exports.findTagBySlug = findTagBySlug;
