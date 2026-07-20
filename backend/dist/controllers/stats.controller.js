"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTrends = exports.getHeatmap = exports.getLanguageStats = exports.getDifficultyStats = exports.getPlatformStats = exports.getSummaryStats = void 0;
const stats_service_1 = require("../services/stats.service");
const getSummaryStats = async (req, res, next) => {
    try {
        const stats = await (0, stats_service_1.getSummaryStatsService)(req.user.id);
        res.status(200).json({ status: 'success', data: stats });
    }
    catch (error) {
        next(error);
    }
};
exports.getSummaryStats = getSummaryStats;
const getPlatformStats = async (req, res, next) => {
    try {
        const stats = await (0, stats_service_1.getPlatformStatsService)(req.user.id);
        res.status(200).json({ status: 'success', data: stats });
    }
    catch (error) {
        next(error);
    }
};
exports.getPlatformStats = getPlatformStats;
const getDifficultyStats = async (req, res, next) => {
    try {
        const stats = await (0, stats_service_1.getDifficultyStatsService)(req.user.id);
        res.status(200).json({ status: 'success', data: stats });
    }
    catch (error) {
        next(error);
    }
};
exports.getDifficultyStats = getDifficultyStats;
const getLanguageStats = async (req, res, next) => {
    try {
        const stats = await (0, stats_service_1.getLanguageStatsService)(req.user.id);
        res.status(200).json({ status: 'success', data: stats });
    }
    catch (error) {
        next(error);
    }
};
exports.getLanguageStats = getLanguageStats;
const getHeatmap = async (req, res, next) => {
    try {
        const offset = req.query.timezoneOffset ? parseInt(req.query.timezoneOffset, 10) : 0;
        const stats = await (0, stats_service_1.getHeatmapService)(req.user.id, offset);
        res.status(200).json({ status: 'success', data: stats });
    }
    catch (error) {
        next(error);
    }
};
exports.getHeatmap = getHeatmap;
const getTrends = async (req, res, next) => {
    try {
        const offset = req.query.timezoneOffset ? parseInt(req.query.timezoneOffset, 10) : 0;
        const stats = await (0, stats_service_1.getTrendsService)(req.user.id, offset);
        res.status(200).json({ status: 'success', data: stats });
    }
    catch (error) {
        next(error);
    }
};
exports.getTrends = getTrends;
