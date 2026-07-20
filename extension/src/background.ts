// ============================================================
// WHY THIS FILE EXISTS — THE SERVICE WORKER (BACKGROUND)
//
// The Manifest V3 service worker handles all background operations:
//   1. Authentication (storing and using JWTs in chrome.storage.local).
//   2. API communication (sending starts, ends, and logins to the backend).
//   3. Session state management (guarding against state loss when worker sleeps).
//
// LIFECYCLE:
// Chrome service workers are EPHEMERAL. They terminate after a few seconds of
// inactivity. To prevent data loss, we NEVER store active session state or
// authentication tokens in global variables. Instead, we read/write them
// to chrome.storage on every event.
// ============================================================

import { ExtensionState, ProblemMetadata, ActiveSession, SubmissionData } from './types';
import { config } from './config';

const BACKEND_URL = config.BACKEND_URL;

// ──────────────────────────────────────────────────────────
// STORAGE STORAGE HELPERS
// ──────────────────────────────────────────────────────────

async function getStoredToken(): Promise<string | null> {
  const result = await chrome.storage.local.get('token');
  return result.token || null;
}

async function setStoredToken(token: string | null): Promise<void> {
  if (token) {
    await chrome.storage.local.set({ token });
  } else {
    await chrome.storage.local.remove('token');
  }
}

async function getStoredEmail(): Promise<string | null> {
  const result = await chrome.storage.local.get('userEmail');
  return result.userEmail || null;
}

async function setStoredEmail(email: string | null): Promise<void> {
  if (email) {
    await chrome.storage.local.set({ userEmail: email });
  } else {
    await chrome.storage.local.remove('userEmail');
  }
}

async function getStoredActiveSession(): Promise<ActiveSession | null> {
  const result = await chrome.storage.local.get('activeSession');
  return result.activeSession || null;
}

async function setStoredActiveSession(session: ActiveSession | null): Promise<void> {
  if (session) {
    await chrome.storage.local.set({ activeSession: session });
  } else {
    await chrome.storage.local.remove('activeSession');
  }
}

// ──────────────────────────────────────────────────────────
// API CLIENT LAYER
// ──────────────────────────────────────────────────────────

/**
 * Checks if the backend server is reachable.
 */
async function checkBackendHealth(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1500); // 1.5s timeout

    const res = await fetch(`${BACKEND_URL}/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    
    clearTimeout(timeout);
    return res.status === 200;
  } catch (error) {
    console.warn('[Background] Backend healthcheck failed:', error);
    return false;
  }
}

/**
 * Executes an authenticated fetch call, automatically adding the Bearer token.
 * If the token has expired (401 response), it triggers auth cleanup.
 */
async function authenticatedFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const token = await getStoredToken();
  if (!token) {
    throw new Error('Unauthenticated request attempted: JWT token is missing.');
  }

  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${token}`);
  headers.set('Content-Type', 'application/json');

  const response = await fetch(`${BACKEND_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    console.warn('[Background] Received 401 Unauthorized. Clearing auth state.');
    await setStoredToken(null);
    await setStoredEmail(null);
    await setStoredActiveSession(null);
  }

  return response;
}

// ──────────────────────────────────────────────────────────
// SESSION TRACKING BUSINESS LOGIC
// ──────────────────────────────────────────────────────────

/**
 * Communicates with backend to register and start a new problem session.
 */
async function startTrackingSession(problem: ProblemMetadata): Promise<void> {
  const token = await getStoredToken();
  if (!token) {
    console.warn('[Background] User is not authenticated. Ignoring problem tracking.');
    return;
  }

  // Idempotency Safeguard:
  // If we are already tracking a session, end it first before booting the new one
  const existing = await getStoredActiveSession();
  if (existing) {
    if (existing.slug === problem.slug) {
      console.log(`[Background] Already tracking problem: ${problem.slug}. Skipping start.`);
      return;
    }
    console.log(`[Background] Closing lingering session for: ${existing.slug}`);
    await endTrackingSession();
  }

  const startTime = new Date().toISOString();

  try {
    console.log(`[Background] Requesting session start for problem: ${problem.slug}`);
    const res = await authenticatedFetch('/sessions/start', {
      method: 'POST',
      body: JSON.stringify({
        platform: problem.platform,
        platformProblemId: problem.platformProblemId,
        slug: problem.slug,
        title: problem.title,
        difficulty: problem.difficulty.toUpperCase(),
        url: problem.url,
        startTime,
      }),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(`Start request rejected with status ${res.status}: ${JSON.stringify(errJson)}`);
    }

    const body = await res.json();
    const sessionId = body.data.sessionId;

    const sessionData: ActiveSession = {
      sessionId,
      slug: problem.slug,
      title: problem.title,
      difficulty: problem.difficulty,
      startTime,
    };

    await setStoredActiveSession(sessionData);
    console.log(`[Background] Session started and stored: ID=${sessionId}`);
  } catch (error) {
    console.error('[Background] Failed to start session:', error);
  }
}

/**
 * Communicates with backend to finalize the active problem session.
 */
async function endTrackingSession(): Promise<void> {
  const session = await getStoredActiveSession();
  if (!session) {
    console.log('[Background] No active session found to end.');
    return;
  }

  const endTime = new Date().toISOString();

  try {
    console.log(`[Background] Requesting session end for ID: ${session.sessionId}`);
    const res = await authenticatedFetch('/sessions/end', {
      method: 'POST',
      body: JSON.stringify({
        sessionId: session.sessionId,
        endTime,
      }),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(`End request rejected with status ${res.status}: ${JSON.stringify(errJson)}`);
    }

    console.log(`[Background] Session finalized successfully on backend.`);
  } catch (error) {
    console.error('[Background] Failed to end session on backend:', error);
  } finally {
    // Crucial: Clear storage state even if the network call failed,
    // so we don't block subsequent session starts or duplicate efforts.
    await setStoredActiveSession(null);
  }
}

// ──────────────────────────────────────────────────────────
// RUNTIME MESSAGE PORT ROUTER
// ──────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  // Wrap execution inside an immediately-invoked async function
  // to avoid blocking the main service worker thread.
  (async () => {
    try {
      console.log(`[Background] Message received: ${message.type}`);

      switch (message.type) {
        case 'PROBLEM_DETECTED': {
          await startTrackingSession(message.payload);
          sendResponse({ success: true });
          break;
        }

        case 'PROBLEM_UNLOADED': {
          const active = await getStoredActiveSession();
          if (active && active.slug === message.payload.slug) {
            await endTrackingSession();
          }
          sendResponse({ success: true });
          break;
        }

        case 'SUBMISSION_DETECTED': {
          const active = await getStoredActiveSession();
          if (active && active.slug === message.payload.slug) {
            try {
              console.log(`[Background] Registering submission for session: ${active.sessionId}`);
              const res = await authenticatedFetch(`/sessions/${active.sessionId}`, {
                method: 'PATCH',
                body: JSON.stringify({
                  accepted: message.payload.accepted,
                  language: message.payload.language,
                  submissionCount: 1, // Will be accumulated on the backend, or we just pass a signal. Actually the backend PATCH takes submissionCount. The service logic does: `updatedSession.submissionCount = session.submissionCount + (submissionCount || 0)`. So we send 1.
                }),
              });
              if (!res.ok) {
                console.error('[Background] Failed to update session submission');
              }
            } catch (err) {
              console.error('[Background] Error updating submission:', err);
            }
          }
          sendResponse({ success: true });
          break;
        }

        case 'GET_STATUS': {
          const token = await getStoredToken();
          const email = await getStoredEmail();
          const activeSession = await getStoredActiveSession();
          const backendOnline = await checkBackendHealth();

          const state: ExtensionState = {
            isAuthenticated: !!token,
            userEmail: email,
            activeSession,
            backendOnline,
          };
          sendResponse(state);
          break;
        }

        case 'LOGOUT_REQUEST': {
          // If logged out, finalize any open session first
          await endTrackingSession();
          await setStoredToken(null);
          await setStoredEmail(null);
          sendResponse({ success: true });
          break;
        }


        default:
          sendResponse({ error: `Unknown message type: ${message}` });
      }
    } catch (err: any) {
      console.error('[Background] Error handling runtime message:', err);
      sendResponse({ success: false, error: err.message || 'Background worker runtime error.' });
    }
  })();

  return true; // CRITICAL: Kept true to inform Chrome that sendResponse will resolve asynchronously
});
