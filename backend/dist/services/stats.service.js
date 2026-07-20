"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTrendsService = exports.getHeatmapService = exports.getLanguageStatsService = exports.getDifficultyStatsService = exports.getPlatformStatsService = exports.getSummaryStatsService = void 0;
const stats_repository_1 = require("../repositories/stats.repository");
const getSummaryStatsService = async (userId) => {
    return (0, stats_repository_1.aggregateSummary)(userId);
};
exports.getSummaryStatsService = getSummaryStatsService;
const getPlatformStatsService = async (userId) => {
    return (0, stats_repository_1.aggregateByPlatform)(userId);
};
exports.getPlatformStatsService = getPlatformStatsService;
const getDifficultyStatsService = async (userId) => {
    return (0, stats_repository_1.aggregateByDifficulty)(userId);
};
exports.getDifficultyStatsService = getDifficultyStatsService;
const getLanguageStatsService = async (userId) => {
    return (0, stats_repository_1.aggregateByLanguage)(userId);
};
exports.getLanguageStatsService = getLanguageStatsService;
const getHeatmapService = async (userId, timezoneOffsetMinutes) => {
    return (0, stats_repository_1.getDailyActivity)(userId, timezoneOffsetMinutes);
};
exports.getHeatmapService = getHeatmapService;
const getTrendsService = async (userId, timezoneOffsetMinutes) => {
    return (0, stats_repository_1.getSolveTimeTrends)(userId, timezoneOffsetMinutes);
};
exports.getTrendsService = getTrendsService;
