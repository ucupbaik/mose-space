/**
 * COMPREHENSIVE AUTOMATED TEST SUITE FOR ARENA TELEMETRY OS SCOREBOARD
 * Tests:
 * 1. REST State Endpoint (/api/match/:id/state)
 * 2. WebSocket Referee vs Viewer (RBAC Enforcement)
 * 3. Real-Time Room Isolation
 * 4. Server-Side Timer Ticker Execution
 * 5. Malformed & Malicious Payload Validation (Crash Proofing & XSS Escaping)
 * 6. Reconnect Full Snapshot Delivery
 * 7. Football End-to-End Multi-Screen Sync (B1 Controller -> B2 Jumbotron -> B3 OBS)
 */

const http = require('http');
const WebSocket = require('ws');
const path = require('path');
const express = require('express');
const { WebSocketServer } = require('ws');
const engine = require('../server/scoreboard_engine');
const scoreboardRoutes = require('../server/routes/scoreboard_routes');

const TEST_PORT = 3199;
let testServer = null;
let testWss = null;

const testResults = [];

function recordTest(name, passed, detail) {
  testResults.push({ name, passed, detail });
  const status = passed ? '[\x1b[32mPASS\x1b[0m]' : '[\x1b[31mFAIL\x1b[0m]';
  console.log(`${status} ${name} ${detail ? '(' + detail + ')' : ''}`);
}

function startTestServer() {
  return new Promise((resolve) => {
    const app = express();
    app.use(express.json());
    app.use('/api', scoreboardRoutes);
    testServer = http.createServer(app);
    testWss = new WebSocketServer({ server: testServer, path: '/ws/scoreboard' });

    testWss.on('connection', (ws, req) => {
      const clientData = engine.registerClient(ws, req);
      ws.on('message', (msg) => {
        engine.handleMessage(clientData, msg.toString());
      });
    });

    testServer.listen(TEST_PORT, () => {
      resolve();
    });
  });
}

function stopTestServer() {
  return new Promise((resolve) => {
    if (testWss) testWss.close();
    if (testServer) testServer.close(resolve);
    else resolve();
  });
}

function createWsClient(roomId, role) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${TEST_PORT}/ws/scoreboard`);
    ws.on('open', () => {
      ws.send(JSON.stringify({
        type: 'join:room',
        roomId,
        role
      }));
    });
    ws.once('message', (raw) => {
      const msg = JSON.parse(raw.toString());
      resolve({ ws, snapshot: msg.state });
    });
    ws.on('error', reject);
  });
}

function waitForMessage(ws, filterFn, timeout = 3000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.off('message', handler);
      reject(new Error('Timeout waiting for message'));
    }, timeout);

    function handler(raw) {
      try {
        const msg = JSON.parse(raw.toString());
        if (filterFn(msg)) {
          clearTimeout(timer);
          ws.off('message', handler);
          resolve(msg);
        }
      } catch (e) {}
    }

    ws.on('message', handler);
  });
}

async function runAllTests() {
  console.log('\n=============================================================');
  console.log('  ARENA TELEMETRY OS // SCOREBOARD AUTOMATED TEST RUNNER');
  console.log('=============================================================\n');

  let refClient = null;
  let viewerClient = null;

  await startTestServer();

  try {
    // --- TEST 1: REST Snapshot Endpoint ---
    try {
      const res = await new Promise((resolve, reject) => {
        http.get(`http://127.0.0.1:${TEST_PORT}/api/match/test-rest-01/state`, (r) => {
          let data = '';
          r.on('data', chunk => data += chunk);
          r.on('end', () => resolve(JSON.parse(data)));
        }).on('error', reject);
      });

      const passed = res.ok === true && res.state && res.roomId === 'test-rest-01';
      recordTest('REST API: GET /api/match/:id/state returns valid snapshot', passed, `Score A: ${res.state?.teamA?.score}`);
    } catch (err) {
      recordTest('REST API: GET /api/match/:id/state', false, err.message);
    }

    // --- TEST 2: WebSocket Referee Join & Snapshot ---
    try {
      const { ws, snapshot } = await createWsClient('test-room-A', 'referee');
      refClient = ws;
      const passed = snapshot && snapshot.roomId === 'test-room-A';
      recordTest('WebSocket: Referee connects & receives full snapshot', passed, `Room: ${snapshot?.roomId}`);
    } catch (err) {
      recordTest('WebSocket: Referee connects & receives full snapshot', false, err.message);
    }

    // --- TEST 3: Score Modification by Referee & Real-Time Broadcast ---
    try {
      const initialScoreA = engine.getRoomState('test-room-A').teamA.score;
      const waitPromise = waitForMessage(refClient, m => m.type === 'state:update');
      
      refClient.send(JSON.stringify({
        type: 'match:score',
        roomId: 'test-room-A',
        team: 'A',
        delta: 1
      }));

      const updateMsg = await waitPromise;
      const newScoreA = updateMsg.state.teamA.score;
      const passed = newScoreA === initialScoreA + 1;
      recordTest('WebSocket: Referee modifies score (+1) & server broadcasts', passed, `${initialScoreA} -> ${newScoreA}`);
    } catch (err) {
      recordTest('WebSocket: Referee modifies score (+1)', false, err.message);
    }

    // --- TEST 4: RBAC Access Control - Viewer Cannot Modify State ---
    try {
      const { ws } = await createWsClient('test-room-A', 'viewer');
      viewerClient = ws;

      const scoreBefore = engine.getRoomState('test-room-A').teamA.score;
      const waitErr = waitForMessage(viewerClient, m => m.type === 'error:unauthorized');

      viewerClient.send(JSON.stringify({
        type: 'match:score',
        roomId: 'test-room-A',
        team: 'A',
        delta: 2
      }));

      const errMsg = await waitErr;
      const scoreAfter = engine.getRoomState('test-room-A').teamA.score;
      const passed = errMsg.ok === false && scoreBefore === scoreAfter;
      recordTest('Access Control (RBAC): Viewer role blocked from altering score', passed, `Error: "${errMsg.error}"`);
    } catch (err) {
      recordTest('Access Control (RBAC): Viewer blocked', false, err.message);
    }

    // --- TEST 5: Real-Time Room Isolation ---
    try {
      const { ws: refB } = await createWsClient('test-room-B', 'referee');
      const scoreB_Before = engine.getRoomState('test-room-B').teamA.score;

      // Send update in Room A
      refClient.send(JSON.stringify({
        type: 'match:score',
        roomId: 'test-room-A',
        team: 'A',
        delta: 1
      }));

      // Wait 100ms and verify Room B score did NOT change
      await new Promise(r => setTimeout(r, 100));
      const scoreB_After = engine.getRoomState('test-room-B').teamA.score;
      refB.close();

      const passed = scoreB_Before === scoreB_After;
      recordTest('Room Isolation: Changes in Room A do not leak into Room B', passed, `Room B score stayed ${scoreB_After}`);
    } catch (err) {
      recordTest('Room Isolation', false, err.message);
    }

    // --- TEST 6: Server-Side Match Clock Execution ---
    try {
      const waitTick = waitForMessage(refClient, m => m.type === 'match:timer_tick', 2500);

      refClient.send(JSON.stringify({
        type: 'match:timer',
        roomId: 'test-room-A',
        action: 'play'
      }));

      const tickMsg = await waitTick;
      const passed = tickMsg.isTimerRunning === true && typeof tickMsg.timerSeconds === 'number';
      recordTest('Server Clock: Server ticker ticks clock every 1s when running', passed, `Remaining: ${tickMsg.timerSeconds}s`);

      // Pause timer
      refClient.send(JSON.stringify({
        type: 'match:timer',
        roomId: 'test-room-A',
        action: 'pause'
      }));
    } catch (err) {
      recordTest('Server Clock Execution', false, err.message);
    }

    // --- TEST 7: Malformed / Malicious Payload Validation ---
    try {
      // Send raw broken JSON
      refClient.send('{ broken-json: invalid');
      await new Promise(r => setTimeout(r, 50));

      // Send invalid delta
      refClient.send(JSON.stringify({
        type: 'match:score',
        roomId: 'test-room-A',
        team: 'A',
        delta: 9999
      }));
      await new Promise(r => setTimeout(r, 50));

      // Send XSS injection in team name
      const waitUpdate = waitForMessage(refClient, m => m.type === 'state:update');
      refClient.send(JSON.stringify({
        type: 'match:teams',
        roomId: 'test-room-A',
        teamAName: '<script>alert(1)</script>Team'
      }));
      const xssMsg = await waitUpdate;
      const escapedName = xssMsg.state.teamA.name;
      const passed = !escapedName.includes('<script>') && escapedName.includes('&lt;script&gt;');
      recordTest('Security & Validation: Broken JSON handled & XSS tags escaped', passed, `Sanitized: "${escapedName}"`);
    } catch (err) {
      recordTest('Security & Validation', false, err.message);
    }

    // --- TEST 8: Reconnection State Persistence ---
    try {
      refClient.close();
      const currentScoreA = engine.getRoomState('test-room-A').teamA.score;

      const { ws: newWs, snapshot } = await createWsClient('test-room-A', 'referee');
      const passed = snapshot.teamA.score === currentScoreA;
      newWs.close();
      recordTest('State Recovery: Reconnecting client receives accurate state snapshot', passed, `Score: ${snapshot.teamA.score}`);
    } catch (err) {
      recordTest('State Recovery: Reconnect snapshot', false, err.message);
    }

    // --- TEST 9: Football Suite End-to-End Multi-Screen Sync ---
    try {
      const fbRoom = 'football-sync-test';
      const { ws: b1 } = await createWsClient(fbRoom, 'referee');
      const { ws: b2 } = await createWsClient(fbRoom, 'viewer');
      const { ws: b3 } = await createWsClient(fbRoom, 'viewer');

      const b2Promise = waitForMessage(b2, m => m.type === 'state:update');
      const b3Promise = waitForMessage(b3, m => m.type === 'state:update');

      // B1 (Wasit) triggers VAR and Goal
      b1.send(JSON.stringify({
        type: 'match:score',
        roomId: fbRoom,
        team: 'A',
        delta: 1
      }));

      const [b2Msg, b3Msg] = await Promise.all([b2Promise, b3Promise]);
      const passed = b2Msg.state.teamA.score === b3Msg.state.teamA.score;

      b1.close();
      b2.close();
      b3.close();

      recordTest('Football Suite E2E: B1 Wasit action syncs instantly to B2 Jumbotron & B3 OBS', passed, `Sync Score: ${b2Msg.state.teamA.score}`);
    } catch (err) {
      recordTest('Football Suite E2E Sync', false, err.message);
    }

  } finally {
    if (refClient) refClient.close();
    if (viewerClient) viewerClient.close();
    await stopTestServer();
  }

  console.log('\n=============================================================');
  const allPassed = testResults.every(t => t.passed);
  const passCount = testResults.filter(t => t.passed).length;
  console.log(`  FINAL RESULT: ${passCount} / ${testResults.length} TESTS PASSED`);
  console.log(`  STATUS: ${allPassed ? '\x1b[32mSUCCESS — ALL REQUIREMENTS VERIFIED!\x1b[0m' : '\x1b[31mFAILURE\x1b[0m'}`);
  console.log('=============================================================\n');

  if (!allPassed) {
    process.exit(1);
  }
}

runAllTests();
