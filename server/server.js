const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const { WebSocketServer } = require('ws');
const { db, logAudit } = require('./db');
const scoreboardEngine = require('./scoreboard_engine');

const app = express();
app.set('trust proxy', true);
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Port configuration (Default 3000 or process.env.PORT)
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static files from public directory
// index.html is served with no-cache so users always get latest JS/CSS references
app.use(express.static(path.join(__dirname, '..', 'public'), {
  setHeaders(res, filePath) {
    if (filePath.endsWith('index.html') || filePath.endsWith('/')) {
      res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.set('Pragma', 'no-cache');
      res.set('Expires', '0');
    }
  }
}));

// Static files for CAMPLOT Studio v2 (CAMPLOT NEW scenarios)
// Served at /camplot-studio/<scenario-folder>/code.html
app.use('/camplot-studio', express.static(path.join(__dirname, '..', 'CAMPLOT', 'CAMPLOT NEW'), {
  setHeaders(res) {
    res.set('X-Frame-Options', 'SAMEORIGIN');
  }
}));

// Static files for SCORE BOARD Hub & Arena Telemetry OS (stitch_scoreboard)
app.use('/scoreboard', express.static(path.join(__dirname, '..', 'stitch_scoreboard'), {
  setHeaders(res) {
    res.set('X-Frame-Options', 'SAMEORIGIN');
  }
}));

// Static files for CMS Suite (stitch_cms) — served at /cms/
app.use('/cms', express.static(path.join(__dirname, '..', 'stitch_cms'), {
  setHeaders(res) {
    res.set('X-Frame-Options', 'SAMEORIGIN');
    res.set('X-Content-Type-Options', 'nosniff');
  }
}));


// Mount API Routes
app.use('/api', require('./routes/scoreboard_routes'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/equipment', require('./routes/equipment'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/payment', require('./routes/payments'));
app.use('/api/admin/payments', require('./routes/payments'));
app.use('/api/admin/tokens', (req, res, next) => {
  req.url = '/tokens' + (req.url === '/' ? '' : req.url);
  require('./routes/payments')(req, res, next);
});
app.use('/api/admin/promos', (req, res, next) => {
  req.url = '/promos' + (req.url === '/' ? '' : req.url);
  require('./routes/payments')(req, res, next);
});
app.post('/api/user/redeem', (req, res, next) => {
  req.url = '/redeem';
  require('./routes/payments')(req, res, next);
});
app.use('/api/logs', require('./routes/logs'));
app.use('/api/system', require('./routes/system_modules'));

// Middleware: Check module maintenance status
function checkModuleMaintenance(moduleId) {
  return (req, res, next) => {
    try {
      const row = db.prepare('SELECT is_active, status_type, message FROM module_status WHERE id = ?').get(moduleId);
      if (row && row.is_active === 0) {
        const user = require('./db').getUserFromToken(req);
        if (user && user.role === 'admin') {
          return next();
        }
        return res.status(503).json({
          ok: false,
          maintenance: true,
          statusType: row.status_type,
          message: row.message || 'Layanan ini sedang dalam pemeliharaan oleh Administrator.'
        });
      }
    } catch(e) {}
    next();
  };
}

// Mount Rundown & EventFlow routes
const rundownRouter = require('./routes/rundown');
app.use('/api/rundown', checkModuleMaintenance('rundown'), rundownRouter);
app.use('/api/cross-module', require('./routes/cross_module'));

// Lightweight ping endpoint for NetworkGuard client connectivity checks
app.get('/api/ping', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ pong: true, ts: Date.now() });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  const equipCount = db.prepare('SELECT count(*) as count FROM master_equipment').get().count;
  const usersCount = db.prepare('SELECT count(*) as count FROM users').get().count;
  res.json({
    status: 'healthy',
    system: 'CamPlot & Live Production Unified OS',
    uptime: process.uptime(),
    database: {
      master_equipment_items: equipCount,
      registered_users: usersCount
    }
  });
});

// Broadcast helper to all connected WebSocket clients
function broadcast(data) {
  const payload = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === 1) { // OPEN
      client.send(payload);
    }
  });
}

// Inject broadcast into rundown router so it can push realtime updates
rundownRouter.setBroadcast(broadcast);

// Live StageTimer connected clients registry (max 10)
const stageClients = new Map();

function broadcastStageClients() {
  broadcast({
    type: 'STAGE_CLIENTS_UPDATE',
    clients: Array.from(stageClients.values())
  });
}

// Master StageTimer Live State
const globalTimerState = {
  roomId: '4RXTFZRH',
  roomTitle: 'PRA TODAYS',
  remainingSeconds: 2700,
  totalSeconds: 2700,
  isRunning: false,
  activeAgendaIndex: 0,
  agendaList: [
    { id: 'AG-1', title: 'PROFILING & SOSIALISASI TAK', speaker: 'Tim PPKPT', durationSec: 2700, cueTime: '45:00' },
    { id: 'AG-2', title: 'SOSIALISASI PPKPT', speaker: 'Pembicara 1', durationSec: 1800, cueTime: '30:00' },
    { id: 'AG-3', title: 'SOSIALISASI PPKPT', speaker: 'Narasumber Utama', durationSec: 600, cueTime: '10:00' }
  ],
  messagesList: [
    { text: 'WAKTU HABIS', style: 'danger', visible: true, bold: true, size: 'uppercase', color: 'red' },
    { text: 'WAKTU TERSISA 5 MENIT', style: 'amber', visible: false, bold: false, size: 'normal', color: 'amber' },
    { text: 'SESI TANYA JAWAB', style: 'info', visible: false, bold: false, size: 'normal', color: 'cyan' }
  ],
  flashMessage: { text: 'WAKTU HABIS', visible: false, style: 'danger' },
  isFlashing: false,
  isBlackout: false,
  isFullMessageOnViewer: false,
  fullMessageText: '',
  fullMessageStyle: 'info',
  fullMessageActiveIndex: null
};

// Continuous Master Ticker on Server: ticks every 1000ms if isRunning
setInterval(() => {
  if (globalTimerState.isRunning) {
    globalTimerState.remainingSeconds--;
    broadcast({
      type: 'TIMER_TICK',
      remainingSeconds: globalTimerState.remainingSeconds,
      totalSeconds: globalTimerState.totalSeconds,
      isRunning: globalTimerState.isRunning,
      activeAgendaIndex: globalTimerState.activeAgendaIndex
    });
  }
}, 1000);

// REST endpoint for immediate HTTP fetch of master timer state
app.get('/api/stagetimer/state', checkModuleMaintenance('stagetimer'), (req, res) => {
  res.json({ ok: true, state: globalTimerState });
});

// Stagetimer API v1 REST RPC endpoints (Companion, vMix, scripts, curl)
app.use('/api/v1', checkModuleMaintenance('stagetimer'), require('./routes/stagetimer_api')(broadcast, stageClients));

// WebSocket connection handling for Real-Time Production Sync
wss.on('connection', (ws, req) => {
  const sbClient = scoreboardEngine.registerClient(ws, req);

  ws.send(JSON.stringify({
    type: 'CONNECTION_ESTABLISHED',
    message: 'Terhubung ke Real-Time Broadcast Control Engine',
    timestamp: new Date().toISOString()
  }));

  // Send current stage clients upon connect
  ws.send(JSON.stringify({
    type: 'STAGE_CLIENTS_UPDATE',
    clients: Array.from(stageClients.values())
  }));

  // Send current master timer state immediately upon connect
  ws.send(JSON.stringify({
    type: 'TIMER_SYNC',
    state: globalTimerState
  }));

  ws.on('message', (message) => {
    try {
      const msgStr = message.toString();
      if (scoreboardEngine.handleMessage(sbClient, msgStr)) {
        return;
      }
      const parsed = JSON.parse(msgStr);
      
      switch (parsed.type) {
        case 'STAGE_CLIENT_ANNOUNCE':
          if (parsed.client && parsed.client.id) {
            ws.stageClientId = parsed.client.id;
            stageClients.set(parsed.client.id, {
              ...parsed.client,
              lastSeen: Date.now()
            });
            broadcastStageClients();
          }
          break;

        case 'STAGE_CLIENT_HEARTBEAT':
          if (parsed.clientId && stageClients.has(parsed.clientId)) {
            const cl = stageClients.get(parsed.clientId);
            cl.lastSeen = Date.now();
            stageClients.set(parsed.clientId, cl);
          }
          break;

        case 'STAGE_CLIENT_LEAVE':
          if (parsed.clientId) {
            stageClients.delete(parsed.clientId);
            broadcastStageClients();
          }
          break;

        case 'STAGE_KICK_ALL':
          stageClients.clear();
          broadcastStageClients();
          break;

        case 'STAGE_RELOAD_ALL':
          broadcast({
            type: 'STAGE_RELOAD_COMMAND'
          });
          break;

        case 'RUNDOWN_SYNC_TO_ROOM':
          // Rundown is pushing its sessions as agenda to a specific Stage Timer room
          broadcast({
            type: 'RUNDOWN_SYNC_TO_ROOM',
            rundownId: parsed.rundownId,
            rundownTitle: parsed.rundownTitle,
            roomId: parsed.roomId,
            agenda: parsed.agenda || []
          });
          break;

        case 'CUE_TRIGGER':
          // Broadcast cue trigger (e.g. AV Cue 01, Wrap-Up Warning, Overtime Red Alert)
          broadcast({
            type: 'CUE_TRIGGERED',
            cue: parsed.cue,
            session: parsed.session,
            timecode: parsed.timecode,
            sender: parsed.sender || 'Show Runner Master'
          });
          logAudit('system', parsed.sender || 'Show Runner', 'CUE_TRIGGERED', 'RUNDOWN_TIMER', `Cue fired: ${parsed.cue}`);
          break;

        case 'FLASH_MESSAGE':
          // Broadcast flash message to stage confidence monitor / presenter screen
          broadcast({
            type: 'FLASH_MESSAGE_DISPATCHED',
            message: parsed.message,
            sender: parsed.sender || 'Control Booth',
            timestamp: new Date().toLocaleTimeString('id-ID')
          });
          logAudit('system', parsed.sender || 'Control Booth', 'FLASH_MESSAGE', 'STAGE_TIMER', `Dispatched to stage: "${parsed.message}"`);
          break;

        case 'TIMER_STATE':
          // Update master timer state and broadcast to all connected clients
          if (parsed.state) {
            Object.assign(globalTimerState, parsed.state);
          }
          broadcast({
            type: 'TIMER_SYNC',
            state: globalTimerState
          });
          break;

        case 'CAMERA_TALLY':
          // Camera tally state switch (LIVE, STANDBY, OFF)
          broadcast({
            type: 'CAMERA_TALLY_SYNC',
            cameraId: parsed.cameraId,
            tally: parsed.tally
          });
          break;

        case 'BLACKOUT_TRIGGER':
          // Emergency blackout or restore
          broadcast({
            type: 'LIGHTING_EMERGENCY_SYNC',
            blackout: parsed.blackout,
            universe: parsed.universe || 'ALL'
          });
          logAudit('system', 'Lighting Director', 'LIGHTING_BLACKOUT', 'STUDIO_PLANNER', `Emergency blackout set to ${parsed.blackout}`);
          break;

        default:
          broadcast(parsed);
      }
    } catch (err) {
      console.error('WebSocket Error:', err.message);
    }
  });

  ws.on('close', () => {
    if (ws.stageClientId) {
      stageClients.delete(ws.stageClientId);
      broadcastStageClients();
    }
  });
});

// Single Page Application Fallback Route
app.use((req, res) => {
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Process Error Handler
process.on('uncaughtException', (err) => {
  console.error('FATAL UNCAUGHT EXCEPTION:', err);
});
process.on('unhandledRejection', (reason, promise) => {
  console.error('UNHANDLED REJECTION:', reason);
});

server.on('error', (err) => {
  console.error('SERVER LISTEN ERROR:', err);
});

// Start Server
server.listen(PORT, () => {
  console.log(`================================================================`);
  console.log(`  UNIFIED BROADCAST & LIVE PRODUCTION STUDIO HUB`);
  console.log(`  Server running on http://localhost:${PORT}`);
  console.log(`  Master Equipment Data: 5,908 Items Ready in SQLite Database`);
  console.log(`================================================================`);
});
