// ============================================================
// WHY THIS FILE EXISTS — SESSIONS API SERVICE
//
// Encapsulates data fetching operations for problem session lists
// and detail queries. Provides parameter mapping for filters/pagination.
// ============================================================

import api from './api.service';
import { SessionsListResponse, SessionDetailResponse } from '../types/session.types';

export interface SessionsQueryParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  difficulty?: string;
  slug?: string;
  platform?: string;
}

export const sessionService = {
  /**
   * Retrieves a paginated list of sessions for the authenticated user,
   * matching any optional sorting/filtering search parameters.
   */
  async getSessions(params: SessionsQueryParams = {}): Promise<SessionsListResponse> {
    // Map empty string filters to undefined so they are excluded from the request URL
    const cleanedParams = Object.entries(params).reduce((acc, [key, val]) => {
      if (val !== undefined && val !== '') {
        acc[key] = val;
      }
      return acc;
    }, {} as Record<string, any>);

    const response = await api.get<SessionsListResponse>('/sessions', {
      params: cleanedParams,
    });
    return response.data;
  },

  /**
   * Fetches full structural details for a single problem-solving session.
   */
  async getSessionById(id: string): Promise<SessionDetailResponse> {
    const response = await api.get<SessionDetailResponse>(`/sessions/${id}`);
    return response.data;
  },
};
