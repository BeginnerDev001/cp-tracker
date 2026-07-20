// ============================================================
// WHY THIS FILE EXISTS — AUTHENTICATION TYPES
//
// Defines strict typescript interfaces for auth payload operations,
// login/register request bodies, and backend user shapes.
// ============================================================

export interface User {
  id: string;
  username: string;
  email: string;
  createdAt: string;
}

export interface AuthResponse {
  status: string;
  message?: string;
  data: {
    token: string;
    user: User;
  };
}
