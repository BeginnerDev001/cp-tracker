"use strict";
(() => {
  // src/config.ts
  var config = {
    BACKEND_URL: "http://localhost:5000/api"
  };

  // src/popup.ts
  var DASHBOARD_URL = config.BACKEND_URL.replace("/api", "");
  var backendStatusEl = document.getElementById("backend-status");
  var loginView = document.getElementById("login-view");
  var statusView = document.getElementById("status-view");
  var openDashboardBtn = document.getElementById("open-dashboard-btn");
  var userEmailText = document.getElementById("user-email");
  var trackingCard = document.getElementById("tracking-card");
  var trackingPulse = document.getElementById("tracking-pulse");
  var trackingStateTitle = document.getElementById("tracking-state-title");
  var sessionInfoContainer = document.getElementById("session-info");
  var emptyStateContainer = document.getElementById("empty-state");
  var problemTitleText = document.getElementById("problem-title");
  var difficultyBadge = document.getElementById("difficulty-badge");
  var sessionTimerText = document.getElementById("session-timer");
  var startTimeText = document.getElementById("start-time-text");
  var logoutBtn = document.getElementById("logout-btn");
  var timerInterval = null;
  var sessionStartTime = null;
  function updateActiveTimerClock() {
    if (!sessionStartTime) return;
    const diffMs = Date.now() - sessionStartTime.getTime();
    if (diffMs < 0) {
      sessionTimerText.textContent = "00:00:00";
      return;
    }
    const diffSecs = Math.floor(diffMs / 1e3);
    const hrs = Math.floor(diffSecs / 3600);
    const mins = Math.floor(diffSecs % 3600 / 60);
    const secs = diffSecs % 60;
    const pad = (n) => String(n).padStart(2, "0");
    sessionTimerText.textContent = `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  function startTimerCounter(startTimeStr) {
    stopTimerCounter();
    sessionStartTime = new Date(startTimeStr);
    updateActiveTimerClock();
    timerInterval = window.setInterval(updateActiveTimerClock, 1e3);
  }
  function stopTimerCounter() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    sessionStartTime = null;
  }
  function updateConnectionStatus(isOnline) {
    backendStatusEl.classList.remove("online", "offline");
    const dotText = backendStatusEl.querySelector(".status-text");
    if (isOnline) {
      backendStatusEl.classList.add("online");
      dotText.textContent = "Online";
      backendStatusEl.setAttribute("title", "Backend server is online and reachable.");
    } else {
      backendStatusEl.classList.add("offline");
      dotText.textContent = "Offline";
      backendStatusEl.setAttribute("title", "Backend server is unreachable. Please verify it is running.");
    }
  }
  function renderPopupUI(state) {
    updateConnectionStatus(state.backendOnline);
    if (!state.isAuthenticated) {
      loginView.classList.remove("hidden");
      statusView.classList.add("hidden");
      stopTimerCounter();
      return;
    }
    loginView.classList.add("hidden");
    statusView.classList.remove("hidden");
    userEmailText.textContent = state.userEmail;
    const session = state.activeSession;
    if (session) {
      trackingCard.classList.add("active");
      trackingPulse.classList.remove("hidden");
      trackingStateTitle.textContent = "Active Session";
      emptyStateContainer.classList.add("hidden");
      sessionInfoContainer.classList.remove("hidden");
      problemTitleText.textContent = session.title;
      difficultyBadge.textContent = session.difficulty;
      difficultyBadge.className = "badge";
      difficultyBadge.classList.add(session.difficulty.toLowerCase());
      const startDate = new Date(session.startTime);
      startTimeText.textContent = startDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      startTimerCounter(session.startTime);
    } else {
      trackingCard.classList.remove("active");
      trackingPulse.classList.add("hidden");
      trackingStateTitle.textContent = "Not Tracking";
      emptyStateContainer.classList.remove("hidden");
      sessionInfoContainer.classList.add("hidden");
      stopTimerCounter();
    }
  }
  async function fetchCurrentStatus() {
    chrome.runtime.sendMessage({ type: "GET_STATUS" }, (state) => {
      if (chrome.runtime.lastError) {
        console.warn("[Popup] Failed to read state from worker:", chrome.runtime.lastError.message);
        updateConnectionStatus(false);
        loginView.classList.add("hidden");
        statusView.classList.add("hidden");
      } else if (state) {
        renderPopupUI(state);
      }
    });
  }
  openDashboardBtn.addEventListener("click", (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: DASHBOARD_URL });
  });
  logoutBtn.addEventListener("click", () => {
    logoutBtn.disabled = true;
    chrome.runtime.sendMessage({ type: "LOGOUT_REQUEST" }, () => {
      logoutBtn.disabled = false;
      fetchCurrentStatus();
    });
  });
  document.addEventListener("DOMContentLoaded", () => {
    fetchCurrentStatus();
  });
})();
//# sourceMappingURL=popup.js.map
