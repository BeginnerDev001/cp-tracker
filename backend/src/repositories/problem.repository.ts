import { prisma } from '../utils/db';
import { Platform, Prisma } from '@prisma/client';

export interface UpsertProblemInput {
  platform: Platform;
  platformProblemId: string;
  slug: string;
  title: string;
  url: string;
  difficulty: string;
  acceptanceRate?: number;
  totalSolves?: number;
  contestId?: string;
}

export interface FindProblemsOptions {
  platform?: Platform;
  difficulty?: string;
  tag?: string;
  slug?: string;
  page?: number;
  limit?: number;
}

export const upsertProblem = async (data: UpsertProblemInput) => {
  return prisma.problem.upsert({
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

export const findProblemByPlatformAndSlug = async (platform: Platform, slug: string) => {
  return prisma.problem.findUnique({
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

export const findProblemById = async (id: string) => {
  return prisma.problem.findUnique({
    where: { id },
  });
};

export const findProblems = async (options: FindProblemsOptions) => {
  const { page = 1, limit = 20, platform, difficulty, tag, slug } = options;
  const skip = (page - 1) * limit;

  const where: Prisma.ProblemWhereInput = {};

  if (platform) where.platform = platform;
  if (difficulty) where.difficulty = difficulty;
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
    prisma.problem.count({ where }),
    prisma.problem.findMany({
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
