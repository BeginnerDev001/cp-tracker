// ============================================================
// WHY THIS FILE EXISTS — POPUP INTERACTIVE LAYER
//
// The popup script runs inside the extension's popup window whenever
// the user clicks the extension icon in the toolbar. It is responsible for:
//   1. Requesting the current state from the background service worker.
//   2. Dynamically toggling between the Unauthenticated View and the
//      Tracking Status View.
//   3. Wiring the "Open Dashboard" button so users know where to sign in.
//   4. Dispatching the logout action.
//   5. Rendering active session details, server health status, and counting
//      active session duration using a local ticking clock interval.
//
// AUTHENTICATION:
// The extension no longer has a login form. The dashboard is the sole source
// of authentication. When a user logs in via the dashboard, the JWT is synced
// into chrome.storage.local. This popup reads that state and either shows the
// redirect prompt (not signed in) or the tracking status view (signed in).
// ============================================================

import { ExtensionState } from './types';
import { config } from './config';

// The dashboard origin to open when the user is not authenticated.
// Strip the /api suffix so we point to the app root.
const DASHBOARD_URL = config.BACKEND_URL.replace('/api', '');

// DOM Elements cache
const backendStatusEl = document.getElementById('backend-status')!;
const loginView = document.getElementById('login-view')!;
const statusView = document.getElementById('status-view')!;
const openDashboardBtn = document.getElementById('open-dashboard-btn') as HTMLAnchorElement;

// Status View fields
const userEmailText = document.getElementById('user-email')!;
const trackingCard = document.getElementById('tracking-card')!;
const trackingPulse = document.getElementById('tracking-pulse')!;
const trackingStateTitle = document.getElementById('tracking-state-title')!;
const sessionInfoContainer = document.getElementById('session-info')!;
const emptyStateContainer = document.getElementById('empty-state')!;
const problemTitleText = document.getElementById('problem-title')!;
const difficultyBadge = document.getElementById('difficulty-badge')!;
const sessionTimerText = document.getElementById('session-timer')!;
const startTimeText = document.getElementById('start-time-text')!;
const logoutBtn = document.getElementById('logout-btn') as HTMLButtonElement;

// Local interval reference for updating the timer tick
let timerInterval: number | null = null;
let sessionStartTime: Date | null = null;

/**
 * Periodically updates the active timer counter.
 */
function updateActiveTimerClock() {
  if (!sessionStartTime) return;

  const diffMs = Date.now() - sessionStartTime.getTime();
  if (diffMs < 0) {
    sessionTimerText.textContent = '00:00:00';
    return;
  }

  const diffSecs = Math.floor(diffMs / 1000);
  const hrs = Math.floor(diffSecs / 3600);
  const mins = Math.floor((diffSecs % 3600) / 60);
  const secs = diffSecs % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  sessionTimerText.textContent = `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

/**
 * Initializes or stops the elapsed session timer.
 */
function startTimerCounter(startTimeStr: string) {
  stopTimerCounter();

  sessionStartTime = new Date(startTimeStr);
  updateActiveTimerClock(); // run immediately
  timerInterval = window.setInterval(updateActiveTimerClock, 1000);
}

function stopTimerCounter() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  sessionStartTime = null;
}

/**
 * Updates connection indicators based on server health check response.
 */
function updateConnectionStatus(isOnline: boolean) {
  backendStatusEl.classList.remove('online', 'offline');
  const dotText = backendStatusEl.querySelector('.status-text')!;

  if (isOnline) {
    backendStatusEl.classList.add('online');
    dotText.textContent = 'Online';
    backendStatusEl.setAttribute('title', 'Backend server is online and reachable.');
  } else {
    backendStatusEl.classList.add('offline');
    dotText.textContent = 'Offline';
    backendStatusEl.setAttribute('title', 'Backend server is unreachable. Please verify it is running.');
  }
}

/**
 * Renders popup view structures according to current state object.
 */
function renderPopupUI(state: ExtensionState) {
  // Update online/offline header connection indicator
  updateConnectionStatus(state.backendOnline);

  // Case A: User is unauthenticated — show redirect prompt, not a login form
  if (!state.isAuthenticated) {
    loginView.classList.remove('hidden');
    statusView.classList.add('hidden');
    stopTimerCounter();
    return;
  }

  // Case B: User is authenticated
  loginView.classList.add('hidden');
  statusView.classList.remove('hidden');
  userEmailText.textContent = state.userEmail;

  const session = state.activeSession;

  // Case B.1: Active tracking session in progress
  if (session) {
    trackingCard.classList.add('active');
    trackingPulse.classList.remove('hidden');
    trackingStateTitle.textContent = 'Active Session';

    emptyStateContainer.classList.add('hidden');
    sessionInfoContainer.classList.remove('hidden');

    problemTitleText.textContent = session.title;
    
    // Configure difficulty badge styles
    difficultyBadge.textContent = session.difficulty;
    difficultyBadge.className = 'badge'; // reset
    difficultyBadge.classList.add(session.difficulty.toLowerCase());

    // Format display start time (local string)
    const startDate = new Date(session.startTime);
    startTimeText.textContent = startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Boot up active session clock
    startTimerCounter(session.startTime);
  } 
  // Case B.2: User logged in, but not currently on a problem page
  else {
    trackingCard.classList.remove('active');
    trackingPulse.classList.add('hidden');
    trackingStateTitle.textContent = 'Not Tracking';

    emptyStateContainer.classList.remove('hidden');
    sessionInfoContainer.classList.add('hidden');
    
    stopTimerCounter();
  }
}

/**
 * Requests background state updates and triggers rendering updates.
 */
async function fetchCurrentStatus() {
  chrome.runtime.sendMessage({ type: 'GET_STATUS' }, (state: ExtensionState) => {
    if (chrome.runtime.lastError) {
      console.warn('[Popup] Failed to read state from worker:', chrome.runtime.lastError.message);
      // Fallback UI to show offline state
      updateConnectionStatus(false);
      loginView.classList.add('hidden');
      statusView.classList.add('hidden');
    } else if (state) {
      renderPopupUI(state);
    }
  });
}

// ──────────────────────────────────────────────────────────
// INTERACTION LISTENERS
// ──────────────────────────────────────────────────────────

// 1. "Open Dashboard" button — opens the dashboard in a new tab so the user
//    can sign in from there. The token will be synced automatically.
openDashboardBtn.addEventListener('click', (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: DASHBOARD_URL });
});

// 2. Click logout button
logoutBtn.addEventListener('click', () => {
  logoutBtn.disabled = true;
  chrome.runtime.sendMessage({ type: 'LOGOUT_REQUEST' }, () => {
    logoutBtn.disabled = false;
    fetchCurrentStatus();
  });
});

// 3. Document Loaded Initialization
document.addEventListener('DOMContentLoaded', () => {
  fetchCurrentStatus();
});
