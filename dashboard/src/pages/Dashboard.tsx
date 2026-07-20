// ============================================================
// WHY THIS FILE EXISTS — DASHBOARD HOME PAGE
//
// Fetches aggregate stats from three dedicated backend endpoints
// (summary, by-platform, by-difficulty) instead of computing them
// client-side. Renders stat cards, platform/difficulty breakdown
// panels, and a recent-activity list sourced from its own query.
// ============================================================

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { statsService } from '../services/stats.service';
import { sessionService } from '../services/session.service';
import { useAuth } from '../hooks/useAuth';
import { BookOpen, Clock, BarChart3, HelpCircle, ArrowRight, History } from 'lucide-react';
import { Link } from 'react-router-dom';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';

// Helper to format duration in hours/minutes/seconds
const formatDuration = (totalSeconds: number): string => {
  if (totalSeconds <= 0) return '0s';
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  const parts: string[] = [];
  if (hrs > 0) parts.push(`${hrs}h`);
  if (mins > 0) parts.push(`${mins}m`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);
  return parts.join(' ');
};

// Map a platform name to a Tailwind color set
const platformColors: Record<string, string> = {
  LEETCODE: 'bg-indigo-500',
  CODEFORCES: 'bg-red-500',
  CODECHEF: 'bg-yellow-500',
  ATCODER: 'bg-purple-500',
};

const platformBadgeColors: Record<string, string> = {
  LEETCODE: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20',
  CODEFORCES: 'bg-red-500/10 text-red-400 border border-red-500/20',
  CODECHEF: 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20',
  ATCODER: 'bg-purple-500/10 text-purple-400 border border-purple-500/20',
};

export const Dashboard: React.FC = () => {
  const { user } = useAuth();

  // ── Query 1: Summary stats
  const {
    data: summaryData,
    isLoading: summaryLoading,
    error: summaryError,
    refetch: refetchSummary,
  } = useQuery({
    queryKey: ['stats-summary'],
    queryFn: statsService.getSummary,
    refetchInterval: 15000,
  });

  // ── Query 2: Platform breakdown
  const {
    data: platformData,
    isLoading: platformLoading,
    error: platformError,
    refetch: refetchPlatform,
  } = useQuery({
    queryKey: ['stats-platform'],
    queryFn: statsService.getByPlatform,
    refetchInterval: 15000,
  });

  // ── Query 3: Difficulty breakdown
  const {
    data: difficultyData,
    isLoading: difficultyLoading,
    error: difficultyError,
    refetch: refetchDifficulty,
  } = useQuery({
    queryKey: ['stats-difficulty'],
    queryFn: statsService.getByDifficulty,
    refetchInterval: 15000,
  });

  // ── Query 4: Recent sessions (last 5)
  const {
    data: recentData,
    isLoading: recentLoading,
    error: recentError,
    refetch: refetchRecent,
  } = useQuery({
    queryKey: ['recent-sessions'],
    queryFn: () => sessionService.getSessions({ limit: 5 }),
    refetchInterval: 15000,
  });

  const isLoading = summaryLoading || platformLoading || difficultyLoading || recentLoading;
  const anyError = summaryError || platformError || difficultyError || recentError;

  if (isLoading) return <LoadingSpinner />;

  if (anyError) {
    const errMsg =
      ((summaryError || platformError || difficultyError || recentError) as any)?.message ||
      'Failed to load dashboard statistics.';
    return (
      <ErrorAlert
        message={errMsg}
        onRetry={() => {
          void refetchSummary();
          void refetchPlatform();
          void refetchDifficulty();
          void refetchRecent();
        }}
      />
    );
  }

  const summary = summaryData?.data;
  const platformStats = platformData?.data || [];
  const difficultyStats = difficultyData?.data || [];
  const recentSessions = recentData?.data?.sessions || [];

  // Find the max session count across platforms (for proportional bar widths)
  const maxPlatformCount = Math.max(
    1,
    ...platformStats.map((p) => p._count.id),
  );

  const statsCards = [
    {
      name: 'Total Sessions',
      value: summary?.totalSessions ?? 0,
      icon: History,
      description: 'Total problem-solving attempts',
      color: 'from-blue-500/20 to-indigo-500/20 border-blue-500/30 text-blue-400',
    },
    {
      name: 'Time Spent',
      value: formatDuration(summary?.totalTimeSpentSeconds ?? 0),
      icon: Clock,
      description: 'Cumulative active solving duration',
      color: 'from-emerald-500/20 to-teal-500/20 border-emerald-500/30 text-emerald-400',
    },
    {
      name: 'Average Session',
      value: formatDuration(Math.round(summary?.averageSessionDuration ?? 0)),
      icon: BarChart3,
      description: 'Average duration per completed task',
      color: 'from-amber-500/20 to-orange-500/20 border-amber-500/30 text-amber-400',
    },
    {
      name: 'Unique Problems',
      value: summary?.uniqueProblemsCount ?? 0,
      icon: BookOpen,
      description: 'Unique problems visited across platforms',
      color: 'from-pink-500/20 to-rose-500/20 border-pink-500/30 text-pink-400',
    },
  ];

  return (
    <div className="space-y-10">
      {/* Welcome Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">
          Welcome back, <span className="text-indigo-400">{user?.username}</span> 👋
        </h1>
        <p className="text-slate-400 text-sm mt-1">Here is a summary of your coding activity and solving history.</p>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.name}
              className={`p-6 rounded-2xl border bg-gradient-to-br ${card.color} backdrop-blur-sm shadow-xl flex items-start justify-between`}
            >
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  {card.name}
                </span>
                <span className="text-2xl font-bold text-white block">{card.value}</span>
                <span className="text-[11px] text-slate-500 block">{card.description}</span>
              </div>
              <div className="p-2.5 bg-slate-900/50 rounded-xl border border-slate-800">
                <Icon className="w-6 h-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Platform & Difficulty Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Platform Breakdown */}
        <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-5">
          <h3 className="text-lg font-bold text-white tracking-wide">Platform Breakdown</h3>
          {platformStats.length === 0 ? (
            <p className="text-sm text-slate-500">No platform data yet.</p>
          ) : (
            <div className="space-y-4">
              {platformStats.map((stat) => {
                const barColor = platformColors[stat.platform] ?? 'bg-gray-500';
                const widthPct = Math.round((stat._count.id / maxPlatformCount) * 100);
                return (
                  <div key={stat.platform} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200">{stat.platform}</span>
                      <span className="text-slate-400">
                        {stat._count.id} sessions · {formatDuration(stat._sum.durationSeconds ?? 0)}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-2 rounded-full ${barColor} transition-all duration-500`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Difficulty Breakdown */}
        <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-5">
          <h3 className="text-lg font-bold text-white tracking-wide">Difficulty Breakdown</h3>
          {difficultyStats.length === 0 ? (
            <p className="text-sm text-slate-500">No difficulty data yet.</p>
          ) : (
            <div className="space-y-3">
              {difficultyStats.map((stat) => {
                const pillClass =
                  stat.difficulty === 'EASY'
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : stat.difficulty === 'MEDIUM'
                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    : 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
                return (
                  <div
                    key={stat.difficulty}
                    className="flex items-center justify-between py-3 px-4 bg-slate-900/50 rounded-xl border border-slate-800"
                  >
                    <span className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${pillClass}`}>
                      {stat.difficulty}
                    </span>
                    <div className="text-right">
                      <span className="text-sm font-semibold text-slate-200 block">{stat._count} sessions</span>
                      <span className="text-[11px] text-slate-500">{formatDuration(stat._sum ?? 0)} total</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Sessions List */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl shadow-xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white tracking-wide">Recent Activity</h3>
              <p className="text-xs text-slate-400">Your latest problems solved or opened across all platforms</p>
            </div>
            <Link
              to="/sessions"
              className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center space-x-1 transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 border border-dashed border-slate-800 rounded-xl text-slate-500 space-y-3">
              <HelpCircle className="w-10 h-10 text-slate-600" />
              <p className="text-sm">No recorded problem sessions found yet.</p>
              <p className="text-xs text-slate-600 max-w-xs text-center leading-relaxed">
                Install the tracker extension and solve a problem to start capturing sessions!
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {recentSessions.map((session) => {
                const platformBadge = platformBadgeColors[session.platform] ?? 'bg-gray-500/10 text-gray-400 border border-gray-500/20';
                return (
                  <div key={session.id} className="flex items-center justify-between py-4 first:pt-0 last:pb-0">
                    <div className="space-y-1.5 min-w-0 pr-4">
                      <Link
                        to={`/sessions/${session.id}`}
                        className="text-sm font-semibold text-slate-200 hover:text-indigo-400 transition-colors truncate block"
                      >
                        {session.problem.title}
                      </Link>
                      <div className="flex items-center space-x-2 text-xs text-slate-500 flex-wrap gap-y-1">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            session.problem.difficulty === 'EASY'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : session.problem.difficulty === 'MEDIUM'
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}
                        >
                          {session.problem.difficulty}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${platformBadge}`}>
                          {session.platform}
                        </span>
                        <span>•</span>
                        <span>Started: {new Date(session.startTime).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-semibold text-slate-300 block">
                        {session.endTime ? formatDuration(session.durationSeconds) : 'In Progress'}
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        {session.endTime ? 'Completed' : 'Tracking active'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Developer Guidelines Panel */}
        <div className="glass-panel p-6 rounded-2xl shadow-xl flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white tracking-wide">Developer Guidelines</h3>
            <div className="space-y-4 text-sm text-slate-400 leading-relaxed">
              <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800">
                <h4 className="font-semibold text-slate-200 mb-1">Platform Syncing</h4>
                <p className="text-xs">
                  Whenever you navigate to a problem on a supported platform, the browser extension detects the slug and registers the session with the backend automatically.
                </p>
              </div>
              <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800">
                <h4 className="font-semibold text-slate-200 mb-1">Session Duration</h4>
                <p className="text-xs">
                  Closing the problem tab, navigating to another, or shutting down the browser terminates the timer and persists your solving logs.
                </p>
              </div>
            </div>
          </div>
          <div className="pt-6 border-t border-slate-800/80">
            <p className="text-[10px] text-slate-500 text-center font-mono">
              Database instance: PostgreSQL v16
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
