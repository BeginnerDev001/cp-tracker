// ============================================================
// WHY THIS FILE EXISTS — AUTHENTICATION SERVICE
//
// Separates auth API operations (login, register) from UI view elements.
// ============================================================

import api from './api.service';
import { AuthResponse } from '../types/auth.types';

export const authService = {
  /**
   * Dispatches login parameters and returns JWT credentials.
   */
  async login(payload: Record<string, string>): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/login', payload);
    return response.data;
  },

  /**
   * Dispatches user registration details and returns JWT credentials.
   */
  async register(payload: Record<string, string>): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/auth/register', payload);
    return response.data;
  },
};
