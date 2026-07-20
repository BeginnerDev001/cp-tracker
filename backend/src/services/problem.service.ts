import { Platform } from '@prisma/client';
import {
  findProblemByPlatformAndSlug,
  findProblems,
  FindProblemsOptions,
} from '../repositories/problem.repository';
import { NotFoundError } from '../utils/errors';

export interface ListProblemsInput {
  page: number;
  limit: number;
  platform?: Platform;
  difficulty?: string;
  tag?: string;
  slug?: string;
}

export const getProblemBySlugService = async (platform: Platform, slug: string) => {
  const problem = await findProblemByPlatformAndSlug(platform, slug);
  if (!problem) {
    throw new NotFoundError(`Problem not found for platform ${platform} with slug ${slug}`);
  }
  return problem;
};

export const listProblemsService = async (input: ListProblemsInput) => {
  const options: FindProblemsOptions = {
    page: input.page,
    limit: input.limit,
    platform: input.platform,
    difficulty: input.difficulty,
    tag: input.tag,
    slug: input.slug,
  };

  const { total, problems } = await findProblems(options);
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
