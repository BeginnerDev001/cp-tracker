import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getTagBySlugService, listTagsService } from '../services/tag.service';

export const getTagSchema = z.object({
  params: z.object({
    slug: z.string().min(1),
  }),
});

export const getTags = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const tags = await listTagsService();
    res.status(200).json({
      status: 'success',
      data: { tags },
    });
  } catch (error) {
    next(error);
  }
};

export const getTagBySlug = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const tag = await getTagBySlugService(req.params.slug);
    res.status(200).json({
      status: 'success',
      data: { tag },
    });
  } catch (error) {
    next(error);
  }
};
