import { Platform } from '@prisma/client';
import { findContestByPlatformId, findContests, FindContestsOptions } from '../repositories/contest.repository';
import { NotFoundError } from '../utils/errors';

export interface ListContestsInput {
  page: number;
  limit: number;
  platform?: Platform;
}

export const getContestByPlatformIdService = async (platform: Platform, platformContestId: string) => {
  const contest = await findContestByPlatformId(platform, platformContestId);
  if (!contest) {
    throw new NotFoundError(`Contest not found for platform ${platform} with id ${platformContestId}`);
  }
  return contest;
};

export const listContestsService = async (input: ListContestsInput) => {
  const options: FindContestsOptions = {
    page: input.page,
    limit: input.limit,
    platform: input.platform,
  };

  const { total, contests } = await findContests(options);
  const totalPages = Math.ceil(total / input.limit);

  return {
    contests,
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
