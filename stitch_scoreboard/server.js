/**
 * ARENA TELEMETRY OS — STANDALONE SCOREBOARD SERVER
 * Express + WebSocket Real-Time Broadcast Control Engine
 * Serves Score Board Menu Hub at "/" and handles multi-room live telemetry.
 */

const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const { WebSocketServer } = require('ws');
const engine = require('../server/scoreboard_engine');

const app = express();
app.set('trust proxy', true);
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve static files for all 87 stitch_scoreboard screens and assets
app.use(express.static(__dirname));

// Route /scoreboard to / as well for compatibility
app.use('/scoreboard', express.static(__dirname));

// REST GET /api/match/:id/state (PRD Section 9 & Task 2)
app.get('/api/match/:id/state', (req, res) => {
  const roomId = req.params.id || 'arena-01';
  const state = engine.getRoomState(roomId);
  res.json({
    ok: true,
    roomId,
    state
  });
});

// REST GET /api/scoreboard/screens (Catalog of all 87 screens)
app.get('/api/scoreboard/screens', (req, res) => {
  try {
    const catalogPath = path.join(__dirname, 'screens_catalog.json');
    if (require('fs').existsSync(catalogPath)) {
      const data = JSON.parse(require('fs').readFileSync(catalogPath, 'utf8'));
      return res.json({ ok: true, count: data.length, screens: data });
    }
  } catch (e) {
    console.error(e);
  }
  res.json({ ok: true, count: 0, screens: [] });
});

// Fallback to index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// WebSocket Handler
wss.on('connection', (ws, req) => {
  const clientData = engine.registerClient(ws, req);

  ws.on('message', (message) => {
    try {
      engine.handleMessage(clientData, message.toString());
    } catch(err) {
      console.error('WS Message Error:', err);
    }
  });
});

server.listen(PORT, () => {
  console.log(`================================================================`);
  console.log(`  ARENA TELEMETRY OS // MULTI-SPORT WEB SCOREBOARD ENGINE`);
  console.log(`  Server running on http://localhost:${PORT}`);
  console.log(`  Menu Score Board Hub: http://localhost:${PORT}/`);
  console.log(`  PRD v1.1 Compliant • 87 Live Screens Ready`);
  console.log(`================================================================`);
});

module.exports = { app, server, wss, engine };
