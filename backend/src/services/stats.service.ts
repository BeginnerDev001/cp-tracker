import {
  aggregateSummary,
  aggregateByPlatform,
  aggregateByDifficulty,
  aggregateByLanguage,
  getDailyActivity,
  getSolveTimeTrends,
} from '../repositories/stats.repository';

export const getSummaryStatsService = async (userId: string) => {
  return aggregateSummary(userId);
};

export const getPlatformStatsService = async (userId: string) => {
  return aggregateByPlatform(userId);
};

export const getDifficultyStatsService = async (userId: string) => {
  return aggregateByDifficulty(userId);
};

export const getLanguageStatsService = async (userId: string) => {
  return aggregateByLanguage(userId);
};

export const getHeatmapService = async (userId: string, timezoneOffsetMinutes?: number) => {
  return getDailyActivity(userId, timezoneOffsetMinutes);
};

export const getTrendsService = async (userId: string, timezoneOffsetMinutes?: number) => {
  return getSolveTimeTrends(userId, timezoneOffsetMinutes);
};
