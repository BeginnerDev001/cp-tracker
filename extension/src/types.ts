export interface ProblemMetadata {
  platform: string; // e.g. "LEETCODE"
  platformProblemId: string;
  slug: string;
  title: string;
  difficulty: string; // 'EASY', 'MEDIUM', 'HARD', etc.
  url: string;
}

export interface SubmissionData {
  slug: string;
  accepted: boolean;
  language?: string;
  runtime?: number;
  memory?: number;
}

export type ExtensionMessage =
  | { type: 'PROBLEM_DETECTED'; payload: ProblemMetadata }
  | { type: 'PROBLEM_UNLOADED'; payload: { slug: string } }
  | { type: 'SUBMISSION_DETECTED'; payload: SubmissionData }
  | { type: 'GET_STATUS' }
  | { type: 'LOGIN_REQUEST'; payload: { email: string; password: string } }
  | { type: 'LOGOUT_REQUEST' };

export interface ActiveSession {
  sessionId: string;
  slug: string;
  title: string;
  difficulty: string;
  startTime: string;
}

export interface ExtensionState {
  isAuthenticated: boolean;
  userEmail: string | null;
  activeSession: ActiveSession | null;
  backendOnline: boolean;
}
