"use strict";
// ============================================================
// WHY THIS FILE EXISTS — INTEGRATION TEST SUITE
//
// This script performs end-to-end integration tests on the
// Phase 4 LeetCode Session Tracking endpoints. It uses the
// native Node.js fetch API (available in Node 18+) to run requests
// against the locally running server and validates responses,
// status codes, database integrity, pagination, sorting,
// filtering, and security ownership guards.
// ============================================================
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("../utils/db");
const BASE_URL = 'http://localhost:5000/api';
async function runTests() {
    console.log('🧪 Starting Phase 4 Integration Tests...');
    // Clean database before starting
    await db_1.prisma.solveSession.deleteMany({});
    await db_1.prisma.problem.deleteMany({});
    await db_1.prisma.user.deleteMany({});
    let user1Token = '';
    let user2Token = '';
    let user1Id = '';
    let user2Id = '';
    // ──────────────────────────────────────────────────────────
    // 1. REGISTER USER 1
    // ──────────────────────────────────────────────────────────
    console.log('\n[1] Registering User 1...');
    const reg1Res = await fetch(`${BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            username: 'user_one',
            email: 'user1@example.com',
            password: 'password123',
        }),
    });
    const reg1Json = await reg1Res.json();
    if (reg1Res.status !== 201) {
        throw new Error(`Failed to register User 1: ${JSON.stringify(reg1Json)}`);
    }
    user1Token = reg1Json.data.token;
    user1Id = reg1Json.data.user.id;
    console.log(`✅ User 1 registered: ID=${user1Id}`);
    // ──────────────────────────────────────────────────────────
    // 2. REGISTER USER 2 (For ownership/security checks)
    // ──────────────────────────────────────────────────────────
    console.log('\n[2] Registering User 2...');
    const reg2Res = await fetch(`${BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            username: 'user_two',
            email: 'user2@example.com',
            password: 'password123',
        }),
    });
    const reg2Json = await reg2Res.json();
    if (reg2Res.status !== 201) {
        throw new Error(`Failed to register User 2: ${JSON.stringify(reg2Json)}`);
    }
    user2Token = reg2Json.data.token;
    user2Id = reg2Json.data.user.id;
    console.log(`✅ User 2 registered: ID=${user2Id}`);
    // ──────────────────────────────────────────────────────────
    // 3. START PROBLEM SESSION 1 (Two Sum - Easy) FOR USER 1
    // ──────────────────────────────────────────────────────────
    console.log('\n[3] User 1 starts session for "two-sum" (EASY)...');
    const start1Res = await fetch(`${BASE_URL}/sessions/start`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user1Token}`,
        },
        body: JSON.stringify({
            platform: 'LEETCODE',
            platformProblemId: 'two-sum',
            slug: 'two-sum',
            title: 'Two Sum',
            difficulty: 'EASY',
            url: 'https://leetcode.com/problems/two-sum/',
            startTime: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 mins ago
        }),
    });
    const start1Json = await start1Res.json();
    if (start1Res.status !== 201) {
        throw new Error(`Failed to start session 1: ${JSON.stringify(start1Json)}`);
    }
    const session1Id = start1Json.data.sessionId;
    console.log(`✅ Session 1 started: ID=${session1Id}`);
    // ──────────────────────────────────────────────────────────
    // 4. START PROBLEM SESSION 2 (Add Two Numbers - Medium) FOR USER 1
    // ──────────────────────────────────────────────────────────
    console.log('\n[4] User 1 starts session for "add-two-numbers" (MEDIUM)...');
    const start2Res = await fetch(`${BASE_URL}/sessions/start`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user1Token}`,
        },
        body: JSON.stringify({
            platform: 'LEETCODE',
            platformProblemId: 'add-two-numbers',
            slug: 'add-two-numbers',
            title: 'Add Two Numbers',
            difficulty: 'MEDIUM',
            url: 'https://leetcode.com/problems/add-two-numbers/',
            startTime: new Date(Date.now() - 10 * 60 * 1000).toISOString(), // 10 mins ago
        }),
    });
    const start2Json = await start2Res.json();
    if (start2Res.status !== 201) {
        throw new Error(`Failed to start session 2: ${JSON.stringify(start2Json)}`);
    }
    const session2Id = start2Json.data.sessionId;
    console.log(`✅ Session 2 started: ID=${session2Id}`);
    // ──────────────────────────────────────────────────────────
    // 5. SECURITY GUARD: User 2 tries to end User 1's session
    // ──────────────────────────────────────────────────────────
    console.log('\n[5] Security Check: User 2 tries to end User 1\'s session...');
    const endBadRes = await fetch(`${BASE_URL}/sessions/end`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user2Token}`,
        },
        body: JSON.stringify({
            sessionId: session1Id,
            endTime: new Date().toISOString(),
        }),
    });
    const endBadJson = await endBadRes.json();
    if (endBadRes.status === 403) {
        console.log('✅ Correctly blocked! User 2 received 403 Forbidden.');
    }
    else {
        throw new Error(`Security vulnerability: User 2 ended User 1's session with status ${endBadRes.status}: ${JSON.stringify(endBadJson)}`);
    }
    // ──────────────────────────────────────────────────────────
    // 6. END PROBLEM SESSION 1 FOR USER 1
    // ──────────────────────────────────────────────────────────
    console.log('\n[6] User 1 ends session 1 ("two-sum")...');
    const endTime1 = new Date();
    const end1Res = await fetch(`${BASE_URL}/sessions/end`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user1Token}`,
        },
        body: JSON.stringify({
            sessionId: session1Id,
            endTime: endTime1.toISOString(),
        }),
    });
    const end1Json = await end1Res.json();
    if (end1Res.status !== 200) {
        throw new Error(`Failed to end session 1: ${JSON.stringify(end1Json)}`);
    }
    console.log(`✅ Session 1 ended. Duration: ${end1Json.data.durationSeconds} seconds.`);
    // Validate duration calculation
    if (end1Json.data.durationSeconds < 1790 || end1Json.data.durationSeconds > 1810) {
        throw new Error(`Duration calculation is incorrect: expected ~1800s, got ${end1Json.data.durationSeconds}`);
    }
    console.log('   (Duration validation passed)');
    // ──────────────────────────────────────────────────────────
    // 7. GET SESSION DETAILS (User 1 views session 1)
    // ──────────────────────────────────────────────────────────
    console.log('\n[7] User 1 fetches session details...');
    const detailRes = await fetch(`${BASE_URL}/sessions/${session1Id}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${user1Token}` },
    });
    const detailJson = await detailRes.json();
    if (detailRes.status !== 200) {
        throw new Error(`Failed to fetch session detail: ${JSON.stringify(detailJson)}`);
    }
    console.log(`✅ Details fetched: Title="${detailJson.data.session.problem.title}", DurationSeconds=${detailJson.data.session.durationSeconds}`);
    // ──────────────────────────────────────────────────────────
    // 8. SECURITY GUARD: User 2 tries to view User 1's session
    // ──────────────────────────────────────────────────────────
    console.log('\n[8] Security Check: User 2 tries to fetch User 1\'s session details...');
    const detailBadRes = await fetch(`${BASE_URL}/sessions/${session1Id}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${user2Token}` },
    });
    const detailBadJson = await detailBadRes.json();
    if (detailBadRes.status === 403) {
        console.log('✅ Correctly blocked! User 2 received 403 Forbidden.');
    }
    else {
        throw new Error(`Security vulnerability: User 2 viewed User 1's session details with status ${detailBadRes.status}: ${JSON.stringify(detailBadJson)}`);
    }
    // ──────────────────────────────────────────────────────────
    // 9. GET USER SESSIONS: LIST, PAGINATION, SORTING, FILTERING
    // ──────────────────────────────────────────────────────────
    console.log('\n[9] Listing User 1 sessions (GET /api/sessions)...');
    // Test pagination default
    const listAllRes = await fetch(`${BASE_URL}/sessions`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${user1Token}` },
    });
    const listAllJson = await listAllRes.json();
    if (listAllRes.status !== 200 || listAllJson.data.sessions.length !== 2) {
        throw new Error(`Failed basic listing. Expected 2 sessions, got ${listAllJson.data?.sessions?.length}`);
    }
    console.log('✅ Default listing returns both sessions.');
    // Test difficulty filter: MEDIUM
    const listMediumRes = await fetch(`${BASE_URL}/sessions?difficulty=MEDIUM`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${user1Token}` },
    });
    const listMediumJson = await listMediumRes.json();
    if (listMediumJson.data.sessions.length !== 1 || listMediumJson.data.sessions[0].problem.difficulty !== 'MEDIUM') {
        throw new Error(`Failed difficulty filter: ${JSON.stringify(listMediumJson)}`);
    }
    console.log('✅ Difficulty filter successfully returns only MEDIUM problem.');
    // Test slug filter: "two-sum"
    const listSlugRes = await fetch(`${BASE_URL}/sessions?slug=two-sum`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${user1Token}` },
    });
    const listSlugJson = await listSlugRes.json();
    if (listSlugJson.data.sessions.length !== 1 || listSlugJson.data.sessions[0].problem.slug !== 'two-sum') {
        throw new Error(`Failed slug filter: ${JSON.stringify(listSlugJson)}`);
    }
    console.log('✅ Slug filter successfully returns only "two-sum" session.');
    // Test sorting by durationSeconds asc
    const listSortRes = await fetch(`${BASE_URL}/sessions?sortBy=durationSeconds&sortOrder=asc`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${user1Token}` },
    });
    const listSortJson = await listSortRes.json();
    // session 2 has durationSeconds = 0 (still active), session 1 has 1800.
    // With sorting asc: session 2 (0) should come first, then session 1 (1800).
    if (listSortJson.data.sessions[0].id !== session2Id) {
        throw new Error(`Failed sorting: expected active session (duration 0) first, got ${listSortJson.data.sessions[0].id}`);
    }
    console.log('✅ Sorting by durationSeconds asc behaves correctly.');
    // ──────────────────────────────────────────────────────────
    // 10. TEST HEATMAP AND TRENDS (Visual Analytics)
    // ──────────────────────────────────────────────────────────
    console.log('\n[10] Fetching heatmap and trends (GET /api/stats/heatmap)...');
    const heatmapRes = await fetch(`${BASE_URL}/stats/heatmap?timezoneOffset=0`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${user1Token}` },
    });
    const heatmapJson = await heatmapRes.json();
    if (heatmapRes.status !== 200 || !heatmapJson.data.heatmap) {
        throw new Error(`Failed heatmap fetch: ${JSON.stringify(heatmapJson)}`);
    }
    console.log(`✅ Heatmap fetched correctly. Current streak: ${heatmapJson.data.currentStreak}`);
    const trendsRes = await fetch(`${BASE_URL}/stats/trends?timezoneOffset=0`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${user1Token}` },
    });
    const trendsJson = await trendsRes.json();
    if (trendsRes.status !== 200 || !Array.isArray(trendsJson.data)) {
        throw new Error(`Failed trends fetch: ${JSON.stringify(trendsJson)}`);
    }
    console.log(`✅ Trends fetched correctly. Found ${trendsJson.data.length} trend data points.`);
    console.log('\n🎉 ALL INTEGRATION TESTS PASSED SUCCESSFULLY! 🎉\n');
}
runTests()
    .then(() => {
    db_1.prisma.$disconnect();
    process.exit(0);
})
    .catch((err) => {
    console.error('❌ Tests failed with error:', err);
    db_1.prisma.$disconnect();
    process.exit(1);
});
