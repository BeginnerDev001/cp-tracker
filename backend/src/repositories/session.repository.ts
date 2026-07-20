import { prisma } from '../utils/db';
import { Platform, Prisma } from '@prisma/client';

export interface CreateSessionInput {
  userId: string;
  problemId: string;
  platform: Platform;
  startTime: Date;
  contestId?: string;
}

export interface UpdateSessionInput {
  endTime?: Date;
  durationSeconds?: number;
  accepted?: boolean;
  submissionCount?: number;
  language?: string;
}

export interface FindSessionsOptions {
  userId: string;
  page: number;
  limit: number;
  sortBy: 'startTime' | 'durationSeconds';
  sortOrder: 'asc' | 'desc';
  platform?: Platform;
  difficulty?: string;
  slug?: string;
  accepted?: boolean;
}

export const createSession = async (data: CreateSessionInput) => {
  return prisma.solveSession.create({
    data: {
      userId: data.userId,
      problemId: data.problemId,
      platform: data.platform,
      startTime: data.startTime,
      contestId: data.contestId,
    },
  });
};

export const findSessionById = async (id: string) => {
  return prisma.solveSession.findUnique({
    where: { id },
    include: {
      problem: true,
    },
  });
};

export const findConflictingSession = async (userId: string, problemId: string, startTime: Date) => {
  // Check for a session within 60 seconds of the incoming start time
  const timeWindow = new Date(startTime.getTime() - 60000);
  const timeWindowEnd = new Date(startTime.getTime() + 60000);

  return prisma.solveSession.findFirst({
    where: {
      userId,
      problemId,
      startTime: {
        gte: timeWindow,
        lte: timeWindowEnd,
      },
    },
  });
};

export const updateSession = async (id: string, data: UpdateSessionInput) => {
  return prisma.solveSession.update({
    where: { id },
    data,
  });
};

export const findSessionsByUser = async (options: FindSessionsOptions) => {
  const { userId, page, limit, sortBy, sortOrder, platform, difficulty, slug, accepted } = options;

  const skip = (page - 1) * limit;

  const where: Prisma.SolveSessionWhereInput = {
    userId,
  };

  if (platform) where.platform = platform;
  if (accepted !== undefined) where.accepted = accepted;

  if (difficulty || slug) {
    where.problem = {};
    if (difficulty) {
      where.problem.difficulty = difficulty;
    }
    if (slug) {
      where.problem.slug = {
        contains: slug,
        mode: 'insensitive',
      };
    }
  }

  const [total, sessions] = await Promise.all([
    prisma.solveSession.count({ where }),
    prisma.solveSession.findMany({
      where,
      include: {
        problem: {
          select: {
            id: true,
            slug: true,
            title: true,
            difficulty: true,
            url: true,
            platform: true,
          },
        },
      },
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit,
    }),
  ]);

  return { total, sessions };
};
