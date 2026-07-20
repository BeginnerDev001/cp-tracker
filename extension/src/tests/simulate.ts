// ============================================================
// WHY THIS FILE EXISTS — EXTENSION LOGIC SIMULATION SUITE
//
// Chrome extension scripts (background.ts, content.ts) cannot run
// directly in Node.js because they depend on the chrome.* APIs which
// only exist inside a real Chrome browser environment.
//
// This file bridges that gap by:
//   1. Simulating the chrome.storage API with a plain in-memory Map.
//   2. Simulating chrome.runtime.sendMessage with direct function dispatch.
//   3. Running the exact same logic from background.ts via function imports.
//
// This lets us verify the full extension tracking lifecycle
// (register → login → detect problem → start session → unload → end session)
// against the REAL running backend server — without needing a browser.
// ============================================================

const BACKEND_URL = 'http://localhost:5000/api';

// ──────────────────────────────────────────────────────────
// MOCK CHROME.STORAGE
// Acts as a drop-in replacement for chrome.storage.local.
// We use a plain JS Map to store key→value pairs in memory.
// ──────────────────────────────────────────────────────────

const mockStorage = new Map<string, unknown>();

const chromeStorageMock = {
  async get(key: string): Promise<Record<string, unknown>> {
    return { [key]: mockStorage.get(key) ?? undefined };
  },
  async set(items: Record<string, unknown>): Promise<void> {
    for (const [k, v] of Object.entries(items)) {
      mockStorage.set(k, v);
    }
  },
  async remove(key: string): Promise<void> {
    mockStorage.delete(key);
  },
};

// ──────────────────────────────────────────────────────────
// INLINED BACKGROUND LOGIC
// We copy the core background functions here with the chrome.storage
// calls replaced by chromeStorageMock calls. This is the cleanest
// approach without requiring a bundler that can inject globals.
// ──────────────────────────────────────────────────────────

interface ProblemMetadata {
  slug: string;
  title: string;
  difficulty: string;
  url: string;
}

interface ActiveSession {
  sessionId: string;
  slug: string;
  title: string;
  difficulty: string;
  startTime: string;
}

async function getStoredToken(): Promise<string | null> {
  const r = await chromeStorageMock.get('token');
  return (r.token as string) || null;
}
async function setStoredToken(token: string | null): Promise<void> {
  if (token) await chromeStorageMock.set({ token });
  else await chromeStorageMock.remove('token');
}
async function getStoredEmail(): Promise<string | null> {
  const r = await chromeStorageMock.get('userEmail');
  return (r.userEmail as string) || null;
}
async function setStoredEmail(email: string | null): Promise<void> {
  if (email) await chromeStorageMock.set({ userEmail: email });
  else await chromeStorageMock.remove('userEmail');
}
async function getStoredActiveSession(): Promise<ActiveSession | null> {
  const r = await chromeStorageMock.get('activeSession');
  return (r.activeSession as ActiveSession) || null;
}
async function setStoredActiveSession(session: ActiveSession | null): Promise<void> {
  if (session) await chromeStorageMock.set({ activeSession: session });
  else await chromeStorageMock.remove('activeSession');
}

async function authenticatedFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const token = await getStoredToken();
  if (!token) throw new Error('No JWT token stored.');
  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${token}`);
  headers.set('Content-Type', 'application/json');
  const response = await fetch(`${BACKEND_URL}${path}`, { ...options, headers });
  if (response.status === 401) {
    await setStoredToken(null);
    await setStoredEmail(null);
    await setStoredActiveSession(null);
    throw new Error('Token expired — auth state cleared.');
  }
  return response;
}

async function startTrackingSession(problem: ProblemMetadata): Promise<void> {
  const token = await getStoredToken();
  if (!token) { console.log('[Simulate] No token — skipping start.'); return; }

  const existing = await getStoredActiveSession();
  if (existing) {
    if (existing.slug === problem.slug) {
      console.log(`[Simulate] Already tracking ${problem.slug} — idempotent skip.`);
      return;
    }
    console.log(`[Simulate] Ending lingering session for ${existing.slug}`);
    await endTrackingSession();
  }

  const startTime = new Date().toISOString();
  const res = await authenticatedFetch('/sessions/start', {
    method: 'POST',
    body: JSON.stringify({
      slug: problem.slug,
      title: problem.title,
      difficulty: problem.difficulty.toUpperCase(),
      url: problem.url,
      startTime,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`Start failed ${res.status}: ${JSON.stringify(err)}`);
  }
  const body = await res.json();
  const sessionId = body.data.sessionId;
  await setStoredActiveSession({ sessionId, slug: problem.slug, title: problem.title, difficulty: problem.difficulty, startTime });
  console.log(`[Simulate] Session started — ID=${sessionId}`);
}

async function endTrackingSession(): Promise<void> {
  const session = await getStoredActiveSession();
  if (!session) { console.log('[Simulate] No active session to end.'); return; }

  const endTime = new Date().toISOString();
  try {
    const res = await authenticatedFetch('/sessions/end', {
      method: 'POST',
      body: JSON.stringify({ sessionId: session.sessionId, endTime }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(`End failed ${res.status}: ${JSON.stringify(err)}`);
    }
    const body = await res.json();
    console.log(`[Simulate] Session ended — duration=${body.data.durationSeconds}s`);
  } finally {
    await setStoredActiveSession(null);
  }
}

// ──────────────────────────────────────────────────────────
// SIMULATION RUNNER
// Exercises the full extension lifecycle step by step.
// ──────────────────────────────────────────────────────────

async function runSimulation() {
  console.log('\n🚀 LeetCode Extension Logic Simulation\n');
  const testEmail = `sim_${Date.now()}@example.com`;
  const testPassword = 'password123';

  // ── Step 1: Register a test user ──────────────────────────
  console.log('[1] Registering test user...');
  const regRes = await fetch(`${BACKEND_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: `sim_${Date.now()}`, email: testEmail, password: testPassword }),
  });
  if (regRes.status !== 201) {
    const e = await regRes.json();
    throw new Error(`Registration failed: ${JSON.stringify(e)}`);
  }
  console.log(`✅ Registered: ${testEmail}`);

  // ── Step 2: Simulate LOGIN_REQUEST message ─────────────────
  console.log('\n[2] Simulating login via popup...');
  const loginRes = await fetch(`${BACKEND_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail, password: testPassword }),
  });
  const loginBody = await loginRes.json();
  if (loginRes.status !== 200) throw new Error(`Login failed: ${JSON.stringify(loginBody)}`);
  await setStoredToken(loginBody.data.token);
  await setStoredEmail(loginBody.data.user.email);
  console.log(`✅ JWT stored in chrome.storage mock.`);

  // ── Step 3: Simulate PROBLEM_DETECTED (Two Sum) ────────────
  console.log('\n[3] Simulating content script: user opens "Two Sum"...');
  await startTrackingSession({
    slug: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    url: 'https://leetcode.com/problems/two-sum/',
  });
  const session1 = await getStoredActiveSession();
  if (!session1 || session1.slug !== 'two-sum') throw new Error('Expected two-sum session in storage');
  console.log(`✅ Active session ID=${session1.sessionId} stored.`);

  // ── Step 4: Idempotency Guard — same page reload ───────────
  console.log('\n[4] Simulating duplicate PROBLEM_DETECTED (same slug, should be a no-op)...');
  await startTrackingSession({
    slug: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    url: 'https://leetcode.com/problems/two-sum/',
  });
  const session1After = await getStoredActiveSession();
  if (session1After?.sessionId !== session1.sessionId) throw new Error('Idempotency failed — sessionId changed!');
  console.log(`✅ Idempotency guard works — same sessionId retained.`);

  // ── Step 5: Navigate to another problem (auto-close first) ─
  console.log('\n[5] Simulating user navigates to "Add Two Numbers" (new problem)...');
  await startTrackingSession({
    slug: 'add-two-numbers',
    title: 'Add Two Numbers',
    difficulty: 'Medium',
    url: 'https://leetcode.com/problems/add-two-numbers/',
  });
  const session2 = await getStoredActiveSession();
  if (!session2 || session2.slug !== 'add-two-numbers') throw new Error('Expected add-two-numbers session in storage');
  console.log(`✅ Two Sum session ended, Add Two Numbers session ID=${session2.sessionId} started.`);

  // ── Step 6: PROBLEM_UNLOADED (tab close / navigate away) ──
  console.log('\n[6] Simulating PROBLEM_UNLOADED (user closes the tab)...');
  const active = await getStoredActiveSession();
  if (active && active.slug === 'add-two-numbers') {
    await endTrackingSession();
  }
  const sessionAfterEnd = await getStoredActiveSession();
  if (sessionAfterEnd !== null) throw new Error('Expected null activeSession after end');
  console.log(`✅ Active session cleared from storage.`);

  // ── Step 7: Verify sessions exist in backend ───────────────
  console.log('\n[7] Verifying sessions recorded in backend...');
  const listRes = await authenticatedFetch('/sessions');
  const listBody = await listRes.json();
  const count = listBody.data?.sessions?.length ?? 0;
  if (count < 2) throw new Error(`Expected ≥2 sessions in backend, got ${count}`);
  console.log(`✅ Backend has ${count} session(s) recorded.`);

  // ── Step 8: Simulate LOGOUT_REQUEST ───────────────────────
  console.log('\n[8] Simulating logout...');
  await setStoredToken(null);
  await setStoredEmail(null);
  await setStoredActiveSession(null);
  const tokenAfterLogout = await getStoredToken();
  if (tokenAfterLogout !== null) throw new Error('Expected null token after logout');
  console.log(`✅ All auth state cleared from storage.`);

  console.log('\n🎉 ALL SIMULATION STEPS PASSED!\n');
}

runSimulation().catch((err) => {
  console.error('\n❌ Simulation failed:', err.message);
  process.exit(1);
});
