"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSolveTimeTrends = exports.getDailyActivity = exports.aggregateByLanguage = exports.aggregateByDifficulty = exports.aggregateByPlatform = exports.aggregateSummary = void 0;
const db_1 = require("../utils/db");
const aggregateSummary = async (userId) => {
    // Aggregate using Prisma grouping and sum
    const result = await db_1.prisma.solveSession.aggregate({
        where: { userId },
        _count: { id: true },
        _sum: { durationSeconds: true },
    });
    const uniqueProblems = await db_1.prisma.solveSession.groupBy({
        by: ['problemId'],
        where: { userId },
        _count: { problemId: true },
    });
    return {
        totalSessions: result._count.id || 0,
        totalTimeSpentSeconds: result._sum.durationSeconds || 0,
        uniqueProblemsCount: uniqueProblems.length,
        averageSessionDuration: result._count.id ? Math.round((result._sum.durationSeconds || 0) / result._count.id) : 0,
    };
};
exports.aggregateSummary = aggregateSummary;
const aggregateByPlatform = async (userId) => {
    return db_1.prisma.solveSession.groupBy({
        by: ['platform'],
        where: { userId },
        _count: { id: true },
        _sum: { durationSeconds: true },
    });
};
exports.aggregateByPlatform = aggregateByPlatform;
const aggregateByDifficulty = async (userId) => {
    // To group by difficulty, we need to join the Problem table, which Prisma groupBy doesn't fully support
    // easily. We can fetch and aggregate manually or use raw query.
    // A raw query is more efficient here.
    const result = await db_1.prisma.$queryRaw `
    SELECT p.difficulty, COUNT(s.id) as _count, SUM(s."durationSeconds") as _sum
    FROM solve_sessions s
    JOIN problems p ON s."problemId" = p.id
    WHERE s."userId" = ${userId}
    GROUP BY p.difficulty
  `;
    return result.map((r) => ({
        difficulty: r.difficulty,
        _count: Number(r._count),
        _sum: Number(r._sum),
    }));
};
exports.aggregateByDifficulty = aggregateByDifficulty;
const aggregateByLanguage = async (userId) => {
    return db_1.prisma.solveSession.groupBy({
        by: ['language'],
        where: { userId, language: { not: null } },
        _count: { id: true },
        _sum: { durationSeconds: true },
    });
};
exports.aggregateByLanguage = aggregateByLanguage;
const getDailyActivity = async (userId, timezoneOffsetMinutes = 0) => {
    const result = await db_1.prisma.$queryRaw `
    SELECT 
      DATE(s."createdAt" - (${timezoneOffsetMinutes} * INTERVAL '1 minute')) as date,
      COUNT(s.id) as _count,
      SUM(s."durationSeconds") as _sum
    FROM solve_sessions s
    WHERE s."userId" = ${userId}
    GROUP BY date
    ORDER BY date ASC
  `;
    const heatmapData = result.map((r) => {
        // Format date as YYYY-MM-DD
        const dateStr = new Date(r.date.getTime() - (r.date.getTimezoneOffset() * 60000))
            .toISOString()
            .split('T')[0];
        return {
            date: dateStr,
            count: Number(r._count),
            totalDurationSeconds: Number(r._sum),
        };
    });
    // Calculate Streak
    let currentStreak = 0;
    let longestStreak = 0;
    if (heatmapData.length > 0) {
        let currentRun = 1;
        longestStreak = 1;
        for (let i = 1; i < heatmapData.length; i++) {
            const prevDate = new Date(heatmapData[i - 1].date);
            const currDate = new Date(heatmapData[i].date);
            const diffTime = Math.abs(currDate.getTime() - prevDate.getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            if (diffDays === 1) {
                currentRun++;
                longestStreak = Math.max(longestStreak, currentRun);
            }
            else if (diffDays > 1) {
                currentRun = 1;
            }
        }
        // Check if current streak is active (meaning today or yesterday has activity)
        const today = new Date();
        today.setMinutes(today.getMinutes() - timezoneOffsetMinutes);
        const todayStr = today.toISOString().split('T')[0];
        today.setDate(today.getDate() - 1);
        const yesterdayStr = today.toISOString().split('T')[0];
        if (heatmapData[heatmapData.length - 1].date === todayStr || heatmapData[heatmapData.length - 1].date === yesterdayStr) {
            currentStreak = currentRun;
        }
    }
    return {
        heatmap: heatmapData,
        currentStreak,
        longestStreak,
    };
};
exports.getDailyActivity = getDailyActivity;
const getSolveTimeTrends = async (userId, timezoneOffsetMinutes = 0) => {
    const result = await db_1.prisma.$queryRaw `
    SELECT 
      DATE(s."createdAt" - (${timezoneOffsetMinutes} * INTERVAL '1 minute')) as date,
      p.difficulty,
      AVG(s."durationSeconds")::float as avg_duration
    FROM solve_sessions s
    JOIN problems p ON s."problemId" = p.id
    WHERE s."userId" = ${userId}
      AND s."createdAt" >= NOW() - INTERVAL '90 days'
    GROUP BY date, p.difficulty
    ORDER BY date ASC
  `;
    return result.map((r) => {
        const dateStr = new Date(r.date.getTime() - (r.date.getTimezoneOffset() * 60000))
            .toISOString()
            .split('T')[0];
        return {
            date: dateStr,
            difficulty: r.difficulty,
            averageDurationSeconds: Math.round(r.avg_duration),
        };
    });
};
exports.getSolveTimeTrends = getSolveTimeTrends;
