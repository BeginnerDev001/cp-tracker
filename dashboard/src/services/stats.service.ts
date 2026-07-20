// ============================================================
// WHY THIS FILE EXISTS — STATS API SERVICE
//
// Encapsulates data fetching operations for the three aggregate
// stats endpoints: summary, platform breakdown, and difficulty
// breakdown. Each method returns the full envelope so TanStack
// Query callers can destructure `data.data` as usual.
// ============================================================

import api from './api.service';
import { SummaryStats, PlatformStat, DifficultyStat } from '../types/session.types';

export const statsService = {
  /**
   * Fetches global aggregate statistics for the authenticated user.
   * Corresponds to GET /api/stats/summary
   */
  async getSummary(): Promise<{ status: string; data: SummaryStats }> {
    const response = await api.get<{ status: string; data: SummaryStats }>('/stats/summary');
    return response.data;
  },

  /**
   * Fetches session counts and total time grouped by platform.
   * Corresponds to GET /api/stats/by-platform
   */
  async getByPlatform(): Promise<{ status: string; data: PlatformStat[] }> {
    const response = await api.get<{ status: string; data: PlatformStat[] }>('/stats/by-platform');
    return response.data;
  },

  /**
   * Fetches session counts and total time grouped by difficulty.
   * Corresponds to GET /api/stats/by-difficulty
   */
  async getByDifficulty(): Promise<{ status: string; data: DifficultyStat[] }> {
    const response = await api.get<{ status: string; data: DifficultyStat[] }>('/stats/by-difficulty');
    return response.data;
  },
};
