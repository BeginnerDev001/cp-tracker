import { prisma } from '../utils/db';
import { Platform, Prisma } from '@prisma/client';

export interface UpsertContestInput {
  platform: Platform;
  platformContestId: string;
  name: string;
  url: string;
  startTime: Date;
  endTime?: Date;
}

export interface FindContestsOptions {
  platform?: Platform;
  page?: number;
  limit?: number;
}

export const upsertContest = async (data: UpsertContestInput) => {
  return prisma.contest.upsert({
    where: {
      platform_platformContestId: {
        platform: data.platform,
        platformContestId: data.platformContestId,
      },
    },
    create: data,
    update: {
      name: data.name,
      url: data.url,
      startTime: data.startTime,
      endTime: data.endTime,
    },
  });
};

export const findContestByPlatformId = async (platform: Platform, platformContestId: string) => {
  return prisma.contest.findUnique({
    where: {
      platform_platformContestId: {
        platform,
        platformContestId,
      },
    },
  });
};

export const findContests = async (options: FindContestsOptions) => {
  const { page = 1, limit = 20, platform } = options;
  const skip = (page - 1) * limit;

  const where: Prisma.ContestWhereInput = {};
  if (platform) where.platform = platform;

  const [total, contests] = await Promise.all([
    prisma.contest.count({ where }),
    prisma.contest.findMany({
      where,
      orderBy: { startTime: 'desc' },
      skip,
      take: limit,
    }),
  ]);

  return { total, contests };
};
