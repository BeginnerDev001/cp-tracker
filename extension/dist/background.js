"use strict";
(() => {
  // src/config.ts
  var config = {
    BACKEND_URL: "http://localhost:5000/api"
  };

  // src/background.ts
  var BACKEND_URL = config.BACKEND_URL;
  async function getStoredToken() {
    const result = await chrome.storage.local.get("token");
    return result.token || null;
  }
  async function setStoredToken(token) {
    if (token) {
      await chrome.storage.local.set({ token });
    } else {
      await chrome.storage.local.remove("token");
    }
  }
  async function getStoredEmail() {
    const result = await chrome.storage.local.get("userEmail");
    return result.userEmail || null;
  }
  async function setStoredEmail(email) {
    if (email) {
      await chrome.storage.local.set({ userEmail: email });
    } else {
      await chrome.storage.local.remove("userEmail");
    }
  }
  async function getStoredActiveSession() {
    const result = await chrome.storage.local.get("activeSession");
    return result.activeSession || null;
  }
  async function setStoredActiveSession(session) {
    if (session) {
      await chrome.storage.local.set({ activeSession: session });
    } else {
      await chrome.storage.local.remove("activeSession");
    }
  }
  async function checkBackendHealth() {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 1500);
      const res = await fetch(`${BACKEND_URL}/health`, {
        method: "GET",
        signal: controller.signal
      });
      clearTimeout(timeout);
      return res.status === 200;
    } catch (error) {
      console.warn("[Background] Backend healthcheck failed:", error);
      return false;
    }
  }
  async function authenticatedFetch(path, options = {}) {
    const token = await getStoredToken();
    if (!token) {
      throw new Error("Unauthenticated request attempted: JWT token is missing.");
    }
    const headers = new Headers(options.headers || {});
    headers.set("Authorization", `Bearer ${token}`);
    headers.set("Content-Type", "application/json");
    const response = await fetch(`${BACKEND_URL}${path}`, {
      ...options,
      headers
    });
    if (response.status === 401) {
      console.warn("[Background] Received 401 Unauthorized. Clearing auth state.");
      await setStoredToken(null);
      await setStoredEmail(null);
      await setStoredActiveSession(null);
    }
    return response;
  }
  async function startTrackingSession(problem) {
    const token = await getStoredToken();
    if (!token) {
      console.warn("[Background] User is not authenticated. Ignoring problem tracking.");
      return;
    }
    const existing = await getStoredActiveSession();
    if (existing) {
      if (existing.slug === problem.slug) {
        console.log(`[Background] Already tracking problem: ${problem.slug}. Skipping start.`);
        return;
      }
      console.log(`[Background] Closing lingering session for: ${existing.slug}`);
      await endTrackingSession();
    }
    const startTime = (/* @__PURE__ */ new Date()).toISOString();
    try {
      console.log(`[Background] Requesting session start for problem: ${problem.slug}`);
      const res = await authenticatedFetch("/sessions/start", {
        method: "POST",
        body: JSON.stringify({
          platform: problem.platform,
          platformProblemId: problem.platformProblemId,
          slug: problem.slug,
          title: problem.title,
          difficulty: problem.difficulty.toUpperCase(),
          url: problem.url,
          startTime
        })
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(`Start request rejected with status ${res.status}: ${JSON.stringify(errJson)}`);
      }
      const body = await res.json();
      const sessionId = body.data.sessionId;
      const sessionData = {
        sessionId,
        slug: problem.slug,
        title: problem.title,
        difficulty: problem.difficulty,
        startTime
      };
      await setStoredActiveSession(sessionData);
      console.log(`[Background] Session started and stored: ID=${sessionId}`);
    } catch (error) {
      console.error("[Background] Failed to start session:", error);
    }
  }
  async function endTrackingSession() {
    const session = await getStoredActiveSession();
    if (!session) {
      console.log("[Background] No active session found to end.");
      return;
    }
    const endTime = (/* @__PURE__ */ new Date()).toISOString();
    try {
      console.log(`[Background] Requesting session end for ID: ${session.sessionId}`);
      const res = await authenticatedFetch("/sessions/end", {
        method: "POST",
        body: JSON.stringify({
          sessionId: session.sessionId,
          endTime
        })
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(`End request rejected with status ${res.status}: ${JSON.stringify(errJson)}`);
      }
      console.log(`[Background] Session finalized successfully on backend.`);
    } catch (error) {
      console.error("[Background] Failed to end session on backend:", error);
    } finally {
      await setStoredActiveSession(null);
    }
  }
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    (async () => {
      try {
        console.log(`[Background] Message received: ${message.type}`);
        switch (message.type) {
          case "PROBLEM_DETECTED": {
            await startTrackingSession(message.payload);
            sendResponse({ success: true });
            break;
          }
          case "PROBLEM_UNLOADED": {
            const active = await getStoredActiveSession();
            if (active && active.slug === message.payload.slug) {
              await endTrackingSession();
            }
            sendResponse({ success: true });
            break;
          }
          case "SUBMISSION_DETECTED": {
            const active = await getStoredActiveSession();
            if (active && active.slug === message.payload.slug) {
              try {
                console.log(`[Background] Registering submission for session: ${active.sessionId}`);
                const res = await authenticatedFetch(`/sessions/${active.sessionId}`, {
                  method: "PATCH",
                  body: JSON.stringify({
                    accepted: message.payload.accepted,
                    language: message.payload.language,
                    submissionCount: 1
                    // Will be accumulated on the backend, or we just pass a signal. Actually the backend PATCH takes submissionCount. The service logic does: `updatedSession.submissionCount = session.submissionCount + (submissionCount || 0)`. So we send 1.
                  })
                });
                if (!res.ok) {
                  console.error("[Background] Failed to update session submission");
                }
              } catch (err) {
                console.error("[Background] Error updating submission:", err);
              }
            }
            sendResponse({ success: true });
            break;
          }
          case "GET_STATUS": {
            const token = await getStoredToken();
            const email = await getStoredEmail();
            const activeSession = await getStoredActiveSession();
            const backendOnline = await checkBackendHealth();
            const state = {
              isAuthenticated: !!token,
              userEmail: email,
              activeSession,
              backendOnline
            };
            sendResponse(state);
            break;
          }
          case "LOGOUT_REQUEST": {
            await endTrackingSession();
            await setStoredToken(null);
            await setStoredEmail(null);
            sendResponse({ success: true });
            break;
          }
          default:
            sendResponse({ error: `Unknown message type: ${message}` });
        }
      } catch (err) {
        console.error("[Background] Error handling runtime message:", err);
        sendResponse({ success: false, error: err.message || "Background worker runtime error." });
      }
    })();
    return true;
  });
})();
//# sourceMappingURL=background.js.map
