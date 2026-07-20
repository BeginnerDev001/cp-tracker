// ============================================================
// WHY THIS FILE EXISTS — SESSIONS TABLE VIEWS WITH FILTERS
//
// Shows a paginated list of sessions. Integrates drop-down difficulty
// and platform selectors, partial slug text search, and header sorting
// hooks linked to React Query. New columns: Platform, Accepted,
// Submissions.
// ============================================================

import React, { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { sessionService } from '../services/session.service';
import type { SessionsListResponse, ProblemSession } from '../types/session.types';
import { Link } from 'react-router-dom';
import { Search, ChevronLeft, ChevronRight, ArrowUpDown, History, ShieldAlert, CheckCircle, XCircle } from 'lucide-react';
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

// Platform badge color map
const platformBadgeClass: Record<string, string> = {
  LEETCODE: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20',
  CODEFORCES: 'bg-red-500/10 text-red-400 border border-red-500/20',
  CODECHEF: 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20',
  ATCODER: 'bg-purple-500/10 text-purple-400 border border-purple-500/20',
};

export const Sessions: React.FC = () => {
  const [page, setPage] = useState(1);
  const [difficulty, setDifficulty] = useState<string>('');
  const [platform, setPlatform] = useState<string>('');
  const [slugSearch, setSlugSearch] = useState('');
  const [sortBy, setSortBy] = useState<string>('startTime');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const limit = 10;

  const { data, isLoading, error, refetch } = useQuery<SessionsListResponse>({
    queryKey: ['sessionsList', page, difficulty, platform, slugSearch, sortBy, sortOrder],
    queryFn: () =>
      sessionService.getSessions({
        page,
        limit,
        difficulty: difficulty || undefined,
        platform: platform || undefined,
        slug: slugSearch || undefined,
        sortBy,
        sortOrder,
      }),
    placeholderData: keepPreviousData,
  });

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
    setPage(1);
  };

  const handleDifficultyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setDifficulty(e.target.value);
    setPage(1);
  };

  const handlePlatformChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPlatform(e.target.value);
    setPage(1);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSlugSearch(e.target.value);
    setPage(1);
  };

  if (isLoading) return <LoadingSpinner />;

  if (error) {
    return <ErrorAlert message={(error as any).message || 'Failed to fetch problem sessions.'} onRetry={refetch} />;
  }

  const sessions = data?.data?.sessions || [];
  const pagination = data?.data?.pagination;
  const totalPages = pagination?.totalPages || 1;

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center space-x-3">
          <History className="w-8 h-8 text-indigo-400" />
          <span>Solving Sessions</span>
        </h1>
        <p className="text-slate-400 text-sm mt-1">Review, filter, and drill down into all problem attempts logged by the tracker.</p>
      </div>

      {/* Filter and Search Actions panel */}
      <div className="glass-panel p-4 rounded-xl flex flex-col md:flex-row gap-4 justify-between items-center shadow-lg">
        {/* Search Field */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={slugSearch}
            onChange={handleSearchChange}
            placeholder="Search by problem slug..."
            className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm transition-colors"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          {/* Platform Dropdown */}
          <div className="w-full sm:w-48 shrink-0">
            <select
              value={platform}
              onChange={handlePlatformChange}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500 text-sm transition-colors"
            >
              <option value="">All Platforms</option>
              <option value="LEETCODE">LeetCode</option>
              <option value="CODEFORCES">Codeforces</option>
              <option value="CODECHEF">CodeChef</option>
              <option value="ATCODER">AtCoder</option>
            </select>
          </div>

          {/* Difficulty Dropdown */}
          <div className="w-full sm:w-48 shrink-0">
            <select
              value={difficulty}
              onChange={handleDifficultyChange}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500 text-sm transition-colors"
            >
              <option value="">All Difficulties</option>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>
          </div>
        </div>
      </div>

      {/* Sessions Table block */}
      <div className="glass-panel rounded-xl overflow-hidden border border-slate-800 shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900/60 border-b border-slate-800 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                <th className="py-4 px-6">Problem Title</th>
                <th className="py-4 px-6">Platform</th>
                <th className="py-4 px-6">
                  <button onClick={() => handleSort('difficulty')} className="flex items-center space-x-1 hover:text-white transition-colors">
                    <span>Difficulty</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="py-4 px-6">
                  <button onClick={() => handleSort('startTime')} className="flex items-center space-x-1 hover:text-white transition-colors">
                    <span>Start Time</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="py-4 px-6">End Time</th>
                <th className="py-4 px-6">
                  <button onClick={() => handleSort('durationSeconds')} className="flex items-center space-x-1 hover:text-white transition-colors">
                    <span>Duration</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="py-4 px-6">Accepted</th>
                <th className="py-4 px-6">Submissions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-sm">
              {sessions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center space-y-3">
                      <ShieldAlert className="w-12 h-12 text-slate-700" />
                      <p className="text-base font-semibold">No Sessions Found</p>
                      <p className="text-xs text-slate-600 max-w-sm">
                        No records match the active search/filter parameters. Reset filters or begin tracking.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                sessions.map((session: ProblemSession) => {
                  const badgeClass =
                    platformBadgeClass[session.platform] ??
                    'bg-gray-500/10 text-gray-400 border border-gray-500/20';
                  return (
                    <tr key={session.id} className="hover:bg-slate-900/30 transition-colors">
                      {/* Problem Title */}
                      <td className="py-4 px-6 font-medium text-slate-200">
                        <Link to={`/sessions/${session.id}`} className="hover:text-indigo-400 hover:underline transition-colors">
                          {session.problem.title}
                        </Link>
                      </td>

                      {/* Platform */}
                      <td className="py-4 px-6">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${badgeClass}`}>
                          {session.platform}
                        </span>
                      </td>

                      {/* Difficulty */}
                      <td className="py-4 px-6">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            session.problem.difficulty === 'EASY'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : session.problem.difficulty === 'MEDIUM'
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}
                        >
                          {session.problem.difficulty}
                        </span>
                      </td>

                      {/* Start Time */}
                      <td className="py-4 px-6 text-slate-400">
                        {new Date(session.startTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                      </td>

                      {/* End Time */}
                      <td className="py-4 px-6 text-slate-400">
                        {session.endTime
                          ? new Date(session.endTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
                          : 'In Progress'}
                      </td>

                      {/* Duration */}
                      <td className="py-4 px-6 font-semibold text-slate-300">
                        {session.endTime ? formatDuration(session.durationSeconds) : 'Active'}
                      </td>

                      {/* Accepted */}
                      <td className="py-4 px-6">
                        {session.accepted === true ? (
                          <CheckCircle className="w-4 h-4 text-emerald-400" />
                        ) : session.accepted === false ? (
                          <XCircle className="w-4 h-4 text-rose-400" />
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>

                      {/* Submissions */}
                      <td className="py-4 px-6 text-slate-400">
                        {session.submissionCount > 0 ? session.submissionCount : <span className="text-slate-600">—</span>}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Actions Bar */}
        {totalPages > 1 && (
          <div className="bg-slate-900/40 border-t border-slate-800 px-6 py-4 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Page <span className="font-semibold text-slate-300">{page}</span> of{' '}
              <span className="font-semibold text-slate-300">{totalPages}</span> (Total{' '}
              <span className="font-semibold text-slate-300">{pagination?.total || 0}</span> sessions)
            </span>

            <div className="flex space-x-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:bg-slate-900/50 disabled:opacity-50 text-slate-300 disabled:text-slate-600 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:bg-slate-900/50 disabled:opacity-50 text-slate-300 disabled:text-slate-600 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Sessions;
