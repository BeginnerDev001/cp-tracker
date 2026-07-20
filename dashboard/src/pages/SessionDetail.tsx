// ============================================================
// WHY THIS FILE EXISTS — SESSION DETAIL PAGE
//
// Fetches granular session details using URL ID parameters,
// mapping problem slugs, session durations, and user properties.
// ============================================================

import React from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { sessionService } from '../services/session.service';
import { ArrowLeft, Clock, ExternalLink, Activity } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';

// Helper to format duration in hours/minutes/seconds
const formatDuration = (totalSeconds: number): string => {
  if (totalSeconds <= 0) return '0s';
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  const parts = [];
  if (hrs > 0) parts.push(`${hrs}h`);
  if (mins > 0) parts.push(`${mins}m`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);
  return parts.join(' ');
};

export const SessionDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['sessionDetail', id],
    queryFn: () => sessionService.getSessionById(id || ''),
    enabled: !!id,
  });

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (error || !data) {
    return (
      <div className="space-y-6">
        <button
          onClick={() => navigate('/sessions')}
          className="flex items-center space-x-2 text-sm text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to list</span>
        </button>
        <ErrorAlert message={(error as any)?.message || 'Failed to load session details.'} onRetry={refetch} />
      </div>
    );
  }

  const session = data.data.session;
  const problem = session.problem;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Return Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/sessions"
          className="flex items-center space-x-2 text-sm text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Sessions</span>
        </Link>
      </div>

      {/* Main Title Banner */}
      <div className="glass-panel p-8 rounded-2xl border border-slate-800 shadow-xl space-y-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/5 rounded-full blur-3xl" />
        
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <span
              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                problem.difficulty === 'EASY'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : problem.difficulty === 'MEDIUM'
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
              }`}
            >
              {problem.difficulty}
            </span>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">{problem.title}</h1>
            <p className="text-slate-400 font-mono text-xs">Problem Slug: {problem.slug}</p>
          </div>
          
          <a
            href={problem.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-2 px-4 py-2.5 bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-200 text-xs font-semibold rounded-lg shadow-lg hover:text-indigo-400 transition-all"
          >
            <span>Solve on LeetCode</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Detail Modules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Session Log Info */}
        <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-6">
          <h3 className="text-lg font-bold text-white tracking-wide border-b border-slate-800/80 pb-3 flex items-center space-x-2">
            <Clock className="w-5 h-5 text-indigo-400" />
            <span>Tracking Log</span>
          </h3>

          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Duration Elapsed:</span>
              <span className="font-bold text-white text-base">
                {session.endTime ? formatDuration(session.durationSeconds) : 'In Progress'}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Start Time:</span>
              <span className="font-semibold text-slate-200">
                {new Date(session.startTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'medium' })}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">End Time:</span>
              <span className="font-semibold text-slate-200">
                {session.endTime
                  ? new Date(session.endTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'medium' })
                  : 'Active Now'}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Tracking Status:</span>
              <span
                className={`font-semibold ${
                  session.endTime ? 'text-emerald-400' : 'text-indigo-400 animate-pulse'
                }`}
              >
                {session.endTime ? 'Completed & Finalized' : 'Tracking Active'}
              </span>
            </div>
          </div>
        </div>

        {/* Diagnostic Metadata */}
        <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-6">
          <h3 className="text-lg font-bold text-white tracking-wide border-b border-slate-800/80 pb-3 flex items-center space-x-2">
            <Activity className="w-5 h-5 text-indigo-400" />
            <span>Session Metadata</span>
          </h3>

          <div className="space-y-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-400">Session ID:</span>
              <span className="font-mono text-xs text-slate-500">{session.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">User ID:</span>
              <span className="font-mono text-xs text-slate-500">{session.userId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Record Created:</span>
              <span className="text-slate-200">
                {new Date(session.createdAt).toLocaleDateString()} at {new Date(session.createdAt).toLocaleTimeString()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SessionDetail;
