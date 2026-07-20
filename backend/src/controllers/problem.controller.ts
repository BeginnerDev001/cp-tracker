import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Platform } from '@prisma/client';
import { getProblemBySlugService, listProblemsService } from '../services/problem.service';

export const listProblemsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    platform: z.nativeEnum(Platform).optional(),
    difficulty: z.string().optional(),
    tag: z.string().optional(),
    slug: z.string().optional(),
  }),
});

export const getProblemSchema = z.object({
  params: z.object({
    platform: z.nativeEnum(Platform),
    slug: z.string().min(1),
  }),
});

export const getProblems = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const query = req.query as any;
    const result = await listProblemsService({
      page: query.page,
      limit: query.limit,
      platform: query.platform,
      difficulty: query.difficulty,
      tag: query.tag,
      slug: query.slug,
    });

    res.status(200).json({
      status: 'success',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getProblemByPlatformAndSlug = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { platform, slug } = req.params;
    const problem = await getProblemBySlugService(platform as Platform, slug);

    res.status(200).json({
      status: 'success',
      data: { problem },
    });
  } catch (error) {
    next(error);
  }
};
