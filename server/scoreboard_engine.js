/**
 * SCORE BOARD REAL-TIME ENGINE (Arena Telemetry OS)
 * Source of truth for multi-room matches, server-side clock, role enforcement, and event broadcast.
 * Follows PRD v1.1 and Time-and-Goal / Multi-Sport specifications.
 */

function escapeHtml(str) {
  if (typeof str !== 'string') return String(str || '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

class ScoreboardEngine {
  constructor() {
    this.rooms = new Map();
    this.clients = new Set(); // Set of { ws, roomId, role, clientIp }
    this.tickerInterval = null;
    this.startMasterTicker();
  }

  createDefaultState(roomId) {
    const isFootball = roomId.includes('football') || roomId.includes('sepak') || roomId.includes('b1') || roomId.includes('b2');
    
    if (isFootball) {
      return {
        roomId,
        sportCode: 'football',
        sportName: 'Sepak Bola / Football',
        template: 'time_and_goal',
        teamA: {
          name: 'Persija Jakarta',
          shortName: 'PSJ',
          score: 2,
          fouls: 7,
          yellowCards: 1,
          redCards: 0
        },
        teamB: {
          name: 'Persib Bandung',
          shortName: 'PSB',
          score: 1,
          fouls: 9,
          yellowCards: 2,
          redCards: 0
        },
        period: '2H', // 1H, 2H, ET, PEN
        periodLabel: 'BABAK KEDUA (2ND HALF)',
        timerSeconds: 78 * 60 + 24, // 78:24
        isTimerRunning: false,
        timerMode: 'count_up', // Football counts up to 90+
        injuryTimeMinutes: 4,
        varActive: false,
        varIncident: 'Possible Direct Red Card // Elbow contact check',
        varRuling: '',
        events: [
          { id: 'ev-1', time: '34:00', type: 'goal', team: 'A', text: '⚽ GOL! Marko Simic (Persija Jakarta)', timestamp: Date.now() - 3600000 },
          { id: 'ev-2', time: '52:10', type: 'goal', team: 'B', text: '⚽ GOL! David da Silva (Persib Bandung)', timestamp: Date.now() - 2400000 },
          { id: 'ev-3', time: '61:45', type: 'goal', team: 'A', text: '⚽ GOL! Maciej Gajos (Persija Jakarta)', timestamp: Date.now() - 1800000 }
        ],
        substitutions: [],
        attendance: '74,820',
        venue: 'Stadion Utama Gelora Bung Karno',
        updatedAt: Date.now()
      };
    }

    // Default multi-sport state (Suite Utama)
    return {
      roomId,
      sportCode: 'general',
      sportName: 'Multi-Sport Arena',
      template: 'time_and_goal',
      teamA: {
        name: 'Rajawali FC',
        shortName: 'RJW',
        score: 3,
        fouls: 3,
        yellowCards: 0,
        redCards: 0
      },
      teamB: {
        name: 'Garuda Muda',
        shortName: 'GMD',
        score: 2,
        fouls: 4,
        yellowCards: 1,
        redCards: 0
      },
      period: '2H',
      periodLabel: 'Babak ke-2',
      timerSeconds: 14 * 60 + 35, // 14:35
      isTimerRunning: false,
      timerMode: 'count_down',
      injuryTimeMinutes: 2,
      varActive: false,
      varIncident: '',
      varRuling: '',
      events: [
        { id: 'ev-1', time: '14:35', type: 'system', team: '', text: 'Pertandingan Dimulai', timestamp: Date.now() }
      ],
      substitutions: [],
      attendance: '12,500',
      venue: 'Arena Telemetry Main Court',
      updatedAt: Date.now()
    };
  }

  getRoomState(roomId) {
    const cleanId = String(roomId || 'arena-01').trim();
    if (!this.rooms.has(cleanId)) {
      this.rooms.set(cleanId, this.createDefaultState(cleanId));
    }
    return this.rooms.get(cleanId);
  }

  startMasterTicker() {
    if (this.tickerInterval) clearInterval(this.tickerInterval);
    this.tickerInterval = setInterval(() => {
      this.rooms.forEach((state, roomId) => {
        if (state.isTimerRunning) {
          if (state.timerMode === 'count_down') {
            if (state.timerSeconds > 0) {
              state.timerSeconds--;
            } else {
              state.isTimerRunning = false;
            }
          } else {
            // count_up (football / futsal up mode)
            state.timerSeconds++;
          }
          state.updatedAt = Date.now();
          this.broadcastToRoom(roomId, {
            type: 'match:timer_tick',
            roomId,
            timerSeconds: state.timerSeconds,
            isTimerRunning: state.isTimerRunning,
            period: state.period
          });
        }
      });
    }, 1000);
  }

  registerClient(ws, req) {
    const clientData = {
      ws,
      roomId: 'arena-01',
      role: 'viewer', // default role
      clientIp: (req && req.headers && req.headers['x-forwarded-for']) || (req && req.socket && req.socket.remoteAddress) || '127.0.0.1'
    };
    this.clients.add(clientData);

    ws.on('close', () => {
      this.clients.delete(clientData);
    });

    return clientData;
  }

  broadcastToRoom(roomId, messageObj) {
    const payload = JSON.stringify(messageObj);
    this.clients.forEach(client => {
      if (client.roomId === roomId && client.ws.readyState === 1) { // 1 = OPEN
        try {
          client.ws.send(payload);
        } catch (e) {
          // ignore broken pipe
        }
      }
    });
  }

  handleMessage(clientData, messageStr) {
    let parsed;
    try {
      parsed = JSON.parse(messageStr);
    } catch (e) {
      try {
        clientData.ws.send(JSON.stringify({ ok: false, error: 'Invalid JSON payload format' }));
      } catch (_) {}
      return;
    }

    if (!parsed || typeof parsed !== 'object') return false;

    const type = parsed.type || parsed.event;
    const payload = parsed.payload || parsed;
    const ws = clientData.ws;

    // --- PING / PONG (Heartbeat & Latency Calculation) ---
    if (type === 'ping') {
      try {
        ws.send(JSON.stringify({
          type: 'pong',
          clientTimestamp: parsed.clientTimestamp || Date.now(),
          serverTimestamp: Date.now()
        }));
      } catch (_) {}
      return true;
    }

    // --- JOIN ROOM ---
    if (type === 'join:room' || type === 'JOIN_ROOM') {
      const targetRoom = String(payload.roomId || 'arena-01').trim();
      clientData.roomId = targetRoom;
      
      // Role enforcement: referee, admin, or viewer
      const requestedRole = String(payload.role || 'viewer').toLowerCase();
      if (['referee', 'admin', 'controller'].includes(requestedRole)) {
        clientData.role = 'referee';
      } else {
        clientData.role = 'viewer';
      }

      const currentState = this.getRoomState(targetRoom);
      // Immediately send full state snapshot to newly connected client
      try {
        ws.send(JSON.stringify({
          type: 'state:snapshot',
          role: clientData.role,
          state: currentState
        }));
      } catch (_) {}
      return true;
    }

    // --- ACCESS CONTROL: VIEWERS CANNOT MODIFY STATE ---
    const stateActions = [
      'match:score', 'match:timer', 'match:card', 'match:sub',
      'match:period', 'match:teams', 'match:reset', 'match:var'
    ];

    if (stateActions.includes(type)) {
      if (clientData.role === 'viewer') {
        try {
          ws.send(JSON.stringify({
            type: 'error:unauthorized',
            ok: false,
            error: 'Akses Ditolak: Role Viewer tidak diizinkan mengubah state pertandingan!'
          }));
        } catch (_) {}
        return true;
      }
    }

    const roomId = clientData.roomId || String(payload.roomId || 'arena-01').trim();
    const state = this.getRoomState(roomId);

    // --- 1. MATCH SCORE (+1, +2, +3, -1) ---
    if (type === 'match:score') {
      const team = String(payload.team || '').toUpperCase();
      const delta = parseInt(payload.delta, 10);
      if (team !== 'A' && team !== 'B') {
        try { ws.send(JSON.stringify({ ok: false, error: 'Invalid team: must be A or B' })); } catch(_) {}
        return;
      }
      if (isNaN(delta) || delta < -10 || delta > 10) {
        try { ws.send(JSON.stringify({ ok: false, error: 'Invalid score delta: must be between -10 and 10' })); } catch(_) {}
        return;
      }

      if (team === 'A') {
        state.teamA.score = Math.max(0, state.teamA.score + delta);
      } else {
        state.teamB.score = Math.max(0, state.teamB.score + delta);
      }

      const teamName = team === 'A' ? state.teamA.name : state.teamB.name;
      const m = Math.floor(state.timerSeconds / 60);
      const s = state.timerSeconds % 60;
      const timeStr = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

      if (delta > 0) {
        state.events.unshift({
          id: `ev-${Date.now()}`,
          time: timeStr,
          type: 'goal',
          team,
          text: `⚽ GOL (${delta > 1 ? '+' + delta : '+1'}): ${escapeHtml(teamName)}`,
          timestamp: Date.now()
        });
      }

      state.updatedAt = Date.now();
      this.broadcastToRoom(roomId, {
        type: 'state:update',
        state
      });
      return true;
    }

    // --- 2. MATCH TIMER (Play, Pause, Reset, Adjust) ---
    if (type === 'match:timer') {
      const action = String(payload.action || '').toLowerCase();
      if (action === 'play' || action === 'start') {
        state.isTimerRunning = true;
      } else if (action === 'pause' || action === 'stop') {
        state.isTimerRunning = false;
      } else if (action === 'reset') {
        state.isTimerRunning = false;
        state.timerSeconds = state.sportCode === 'football' ? (45 * 60) : (20 * 60);
      } else if (action === 'adjust') {
        const deltaSec = parseInt(payload.deltaSeconds || payload.delta, 10);
        if (!isNaN(deltaSec)) {
          state.timerSeconds = Math.max(0, state.timerSeconds + deltaSec);
        }
      } else if (action === 'set') {
        const target = parseInt(payload.seconds, 10);
        if (!isNaN(target) && target >= 0) {
          state.timerSeconds = target;
        }
      }

      state.updatedAt = Date.now();
      this.broadcastToRoom(roomId, {
        type: 'state:update',
        state
      });
      return true;
    }

    // --- 3. MATCH CARDS & SANCTIONS ---
    if (type === 'match:card') {
      const team = String(payload.team || 'A').toUpperCase();
      const cardType = String(payload.cardType || 'yellow').toLowerCase();
      const player = escapeHtml(String(payload.player || 'Pemain').slice(0, 50));
      const teamObj = team === 'A' ? state.teamA : state.teamB;

      if (cardType === 'yellow') {
        teamObj.yellowCards = (teamObj.yellowCards || 0) + 1;
        teamObj.fouls = (teamObj.fouls || 0) + 1;
      } else if (cardType === 'red') {
        teamObj.redCards = (teamObj.redCards || 0) + 1;
      } else {
        teamObj.fouls = (teamObj.fouls || 0) + 1;
      }

      const m = Math.floor(state.timerSeconds / 60);
      const s = state.timerSeconds % 60;
      const timeStr = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

      state.events.unshift({
        id: `ev-${Date.now()}`,
        time: timeStr,
        type: 'card',
        cardType,
        team,
        text: `${cardType === 'red' ? '🔴 KARTU MERAH' : '⚠️ KARTU KUNING'}: ${player} (${teamObj.name})`,
        timestamp: Date.now()
      });

      state.updatedAt = Date.now();
      this.broadcastToRoom(roomId, {
        type: 'state:update',
        cardAlert: {
          team,
          teamName: teamObj.name,
          player,
          cardType
        },
        state
      });
      return true;
    }

    // --- 4. TEAM SETUP ---
    if (type === 'match:teams') {
      if (payload.teamAName) {
        state.teamA.name = escapeHtml(String(payload.teamAName).slice(0, 50));
      }
      if (payload.teamBName) {
        state.teamB.name = escapeHtml(String(payload.teamBName).slice(0, 50));
      }
      if (payload.teamAShort) {
        state.teamA.shortName = escapeHtml(String(payload.teamAShort).slice(0, 10)).toUpperCase();
      }
      if (payload.teamBShort) {
        state.teamB.shortName = escapeHtml(String(payload.teamBShort).slice(0, 10)).toUpperCase();
      }
      state.updatedAt = Date.now();
      this.broadcastToRoom(roomId, {
        type: 'state:update',
        state
      });
      return true;
    }

    // --- 5. VAR TRIGGER / DECISION ---
    if (type === 'match:var') {
      state.varActive = !!payload.active;
      if (payload.incident) state.varIncident = escapeHtml(String(payload.incident).slice(0, 100));
      if (payload.ruling) state.varRuling = escapeHtml(String(payload.ruling).slice(0, 80));

      const m = Math.floor(state.timerSeconds / 60);
      const s = state.timerSeconds % 60;
      const timeStr = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

      state.events.unshift({
        id: `ev-${Date.now()}`,
        time: timeStr,
        type: 'var',
        text: `🚨 VAR: ${state.varIncident} -> ${state.varRuling || 'SEDANG DITINJAU'}`,
        timestamp: Date.now()
      });

      state.updatedAt = Date.now();
      this.broadcastToRoom(roomId, {
        type: 'state:update',
        state
      });
      return true;
    }

    // --- 6. RESET MATCH DATA ---
    if (type === 'match:reset') {
      const defaultState = this.createDefaultState(roomId);
      defaultState.teamA.name = state.teamA.name;
      defaultState.teamB.name = state.teamB.name;
      defaultState.teamA.shortName = state.teamA.shortName;
      defaultState.teamB.shortName = state.teamB.shortName;
      defaultState.teamA.score = 0;
      defaultState.teamB.score = 0;
      defaultState.teamA.fouls = 0;
      defaultState.teamB.fouls = 0;
      defaultState.teamA.yellowCards = 0;
      defaultState.teamB.yellowCards = 0;
      defaultState.teamA.redCards = 0;
      defaultState.teamB.redCards = 0;
      defaultState.isTimerRunning = false;
      defaultState.events = [
        { id: `ev-${Date.now()}`, time: '00:00', type: 'system', text: 'Data Pertandingan Direset ke 0-0', timestamp: Date.now() }
      ];

      this.rooms.set(roomId, defaultState);
      this.broadcastToRoom(roomId, {
        type: 'state:update',
        state: defaultState
      });
      return true;
    }

    return false;
  }
}

module.exports = new ScoreboardEngine();
