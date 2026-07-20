import { prisma } from '../utils/db';

export const aggregateSummary = async (userId: string) => {
  // Aggregate using Prisma grouping and sum
  const result = await prisma.solveSession.aggregate({
    where: { userId },
    _count: { id: true },
    _sum: { durationSeconds: true },
  });

  const uniqueProblems = await prisma.solveSession.groupBy({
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

export const aggregateByPlatform = async (userId: string) => {
  return prisma.solveSession.groupBy({
    by: ['platform'],
    where: { userId },
    _count: { id: true },
    _sum: { durationSeconds: true },
  });
};

export const aggregateByDifficulty = async (userId: string) => {
  // To group by difficulty, we need to join the Problem table, which Prisma groupBy doesn't fully support
  // easily. We can fetch and aggregate manually or use raw query.
  // A raw query is more efficient here.
  const result = await prisma.$queryRaw<
    { difficulty: string; _count: bigint; _sum: bigint }[]
  >`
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

export const aggregateByLanguage = async (userId: string) => {
  return prisma.solveSession.groupBy({
    by: ['language'],
    where: { userId, language: { not: null } },
    _count: { id: true },
    _sum: { durationSeconds: true },
  });
};

export const getDailyActivity = async (userId: string, timezoneOffsetMinutes: number = 0) => {
  const result = await prisma.$queryRaw<
    { date: Date; _count: bigint; _sum: bigint }[]
  >`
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
      } else if (diffDays > 1) {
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

export const getSolveTimeTrends = async (userId: string, timezoneOffsetMinutes: number = 0) => {
  const result = await prisma.$queryRaw<
    { date: Date; difficulty: string; avg_duration: number }[]
  >`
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

