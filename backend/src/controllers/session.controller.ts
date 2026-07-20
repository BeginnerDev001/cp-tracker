import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Platform } from '@prisma/client';
import {
  startSessionService,
  endSessionService,
  listSessionsService,
  getSessionByIdService,
  updateSessionService,
} from '../services/session.service';

export const startSessionSchema = z.object({
  body: z.object({
    platform: z.nativeEnum(Platform),
    platformProblemId: z.string().min(1),
    slug: z.string().min(1),
    title: z.string().min(1),
    difficulty: z.string().min(1),
    url: z.string().url(),
    startTime: z.coerce.date(),
    contestId: z.string().uuid().optional(),
    acceptanceRate: z.number().min(0).max(100).optional(),
  }),
});

export const endSessionSchema = z.object({
  body: z.object({
    sessionId: z.string().uuid(),
    endTime: z.coerce.date(),
  }),
});

export const updateSessionSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    accepted: z.boolean().optional(),
    submissionCount: z.number().int().min(1).optional(),
    language: z.string().optional(),
  }).refine(body => Object.keys(body).length > 0, {
    message: 'At least one field must be provided for update',
  }),
});

export const listSessionsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sortBy: z.enum(['startTime', 'durationSeconds']).default('startTime'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
    platform: z.nativeEnum(Platform).optional(),
    difficulty: z.string().optional(),
    slug: z.string().optional(),
    accepted: z.coerce.boolean().optional(),
  }),
});

export const startSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { platform, platformProblemId, slug, title, difficulty, url, startTime, contestId, acceptanceRate } = req.body;

    const { session, problem } = await startSessionService({
      userId: req.user!.id,
      platform,
      platformProblemId,
      slug,
      title,
      difficulty,
      url,
      startTime,
      contestId,
      acceptanceRate,
    });

    res.status(201).json({
      status: 'success',
      message: 'Session started',
      data: {
        sessionId: session.id,
        startTime: session.startTime,
        problem: problem ? {
          id: problem.id,
          slug: problem.slug,
          title: problem.title,
          platform: problem.platform,
        } : null,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { accepted, submissionCount, language } = req.body;

    const updated = await updateSessionService({
      userId: req.user!.id,
      sessionId: id,
      accepted,
      submissionCount,
      language,
    });

    res.status(200).json({
      status: 'success',
      message: 'Session updated',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const endSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { sessionId, endTime } = req.body;

    const updated = await endSessionService({
      userId: req.user!.id,
      sessionId,
      endTime,
    });

    res.status(200).json({
      status: 'success',
      message: 'Session ended',
      data: {
        sessionId: updated.id,
        startTime: updated.startTime,
        endTime: updated.endTime,
        durationSeconds: updated.durationSeconds,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getSessions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const query = req.query as any;
    const result = await listSessionsService({
      userId: req.user!.id,
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      platform: query.platform,
      difficulty: query.difficulty,
      slug: query.slug,
      accepted: query.accepted,
    });

    res.status(200).json({
      status: 'success',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getSessionById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const session = await getSessionByIdService(req.params.id, req.user!.id);
    res.status(200).json({
      status: 'success',
      data: { session },
    });
  } catch (error) {
    next(error);
  }
};
