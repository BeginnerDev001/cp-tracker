import { prisma } from '../utils/db';

export const upsertTags = async (tagNames: string[]) => {
  // Prisma doesn't have createMany returning IDs or a simple upsertMany.
  // Since tag list is usually small per problem, we can do them sequentially or in a transaction.
  const tags = await Promise.all(
    tagNames.map(async (name) => {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      return prisma.tag.upsert({
        where: { name },
        create: { name, slug },
        update: {},
      });
    })
  );
  return tags;
};

export const linkTagsToProblem = async (problemId: string, tagIds: string[]) => {
  // First clear existing tags for the problem
  await prisma.problemTag.deleteMany({
    where: { problemId },
  });
  
  // Create new links
  if (tagIds.length > 0) {
    await prisma.problemTag.createMany({
      data: tagIds.map(tagId => ({
        problemId,
        tagId,
      })),
      skipDuplicates: true,
    });
  }
};

export const findAllTags = async () => {
  return prisma.tag.findMany({
    orderBy: { name: 'asc' },
  });
};

export const findTagBySlug = async (slug: string) => {
  return prisma.tag.findUnique({
    where: { slug },
  });
};
