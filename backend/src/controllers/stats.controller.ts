import { Request, Response, NextFunction } from 'express';
import {
  getSummaryStatsService,
  getPlatformStatsService,
  getDifficultyStatsService,
  getLanguageStatsService,
  getHeatmapService,
  getTrendsService,
} from '../services/stats.service';

export const getSummaryStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const stats = await getSummaryStatsService(req.user!.id);
    res.status(200).json({ status: 'success', data: stats });
  } catch (error) {
    next(error);
  }
};

export const getPlatformStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const stats = await getPlatformStatsService(req.user!.id);
    res.status(200).json({ status: 'success', data: stats });
  } catch (error) {
    next(error);
  }
};

export const getDifficultyStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const stats = await getDifficultyStatsService(req.user!.id);
    res.status(200).json({ status: 'success', data: stats });
  } catch (error) {
    next(error);
  }
};

export const getLanguageStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const stats = await getLanguageStatsService(req.user!.id);
    res.status(200).json({ status: 'success', data: stats });
  } catch (error) {
    next(error);
  }
};

export const getHeatmap = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const offset = req.query.timezoneOffset ? parseInt(req.query.timezoneOffset as string, 10) : 0;
    const stats = await getHeatmapService(req.user!.id, offset);
    res.status(200).json({ status: 'success', data: stats });
  } catch (error) {
    next(error);
  }
};

export const getTrends = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const offset = req.query.timezoneOffset ? parseInt(req.query.timezoneOffset as string, 10) : 0;
    const stats = await getTrendsService(req.user!.id, offset);
    res.status(200).json({ status: 'success', data: stats });
  } catch (error) {
    next(error);
  }
};
