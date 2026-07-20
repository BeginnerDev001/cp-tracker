import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Platform } from '@prisma/client';
import { getContestByPlatformIdService, listContestsService } from '../services/contest.service';

export const listContestsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    platform: z.nativeEnum(Platform).optional(),
  }),
});

export const getContestSchema = z.object({
  params: z.object({
    platform: z.nativeEnum(Platform),
    platformContestId: z.string().min(1),
  }),
});

export const getContests = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const query = req.query as any;
    const result = await listContestsService({
      page: query.page,
      limit: query.limit,
      platform: query.platform,
    });

    res.status(200).json({
      status: 'success',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getContestByPlatformAndId = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { platform, platformContestId } = req.params;
    const contest = await getContestByPlatformIdService(platform as Platform, platformContestId);

    res.status(200).json({
      status: 'success',
      data: { contest },
    });
  } catch (error) {
    next(error);
  }
};
