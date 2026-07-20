// ============================================================
// WHY THIS FILE EXISTS — SESSION TYPES
//
// Defines typescript contracts representing Problems, ProblemSessions,
// list responses with pagination, and statistics aggregate details.
// ============================================================

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export interface Problem {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  url: string;
  platform: string;
  createdAt: string;
}

export interface ProblemSession {
  id: string;
  userId: string;
  problemId: string;
  startTime: string;
  endTime: string | null;
  durationSeconds: number;
  createdAt: string;
  problem: Problem;
  platform: string;
  accepted: boolean | null;
  submissionCount: number;
  language: string | null;
}

export interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface SessionsListResponse {
  status: string;
  data: {
    sessions: ProblemSession[];
    pagination: PaginationInfo;
  };
}

export interface SessionDetailResponse {
  status: string;
  data: {
    session: ProblemSession;
  };
}

export interface DashboardStats {
  totalSessions: number;
  totalTimeSpent: number;
  averageDuration: number;
  uniqueProblemsCount: number;
}

export interface SummaryStats {
  totalSessions: number;
  totalTimeSpentSeconds: number;
  uniqueProblemsCount: number;
  averageSessionDuration: number;
}

export type PlatformStat = {
  platform: string;
  _count: { id: number };
  _sum: { durationSeconds: number };
};

export type DifficultyStat = {
  difficulty: string;
  _count: number;
  _sum: number;
};
