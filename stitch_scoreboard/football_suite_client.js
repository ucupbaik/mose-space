/**
 * FOOTBALL SUITE REAL-TIME CLIENT (Layar B1, B2, B3, B4)
 * Synchronizes Referee Desk (B1), Jumbotron Stadium 4K (B2), OBS Live Scorebug (B3), and Knockout Bracket (B4)
 * Follows PRD Section 5 WebSocket Event Contract & Section 6 Time-and-Goal Football Template.
 */
(function() {
  const urlParams = new URLSearchParams(window.location.search);
  const currentRoom = urlParams.get('room') || 'football-01';
  const pathName = window.location.pathname.toLowerCase();

  let screenType = 'b1'; // default
  if (pathName.includes('layar_b2') || pathName.includes('jumbotron')) screenType = 'b2';
  else if (pathName.includes('layar_b3') || pathName.includes('obs')) screenType = 'b3';
  else if (pathName.includes('layar_b4') || pathName.includes('bracket')) screenType = 'b4';

  const userRole = (screenType === 'b1') ? 'referee' : 'viewer';
  let ws = null;
  let pingInterval = null;
  let reconnectTimer = null;
  let lastPing = 0;
  let latencyMs = 2;
  window.footballState = null;

  function formatTime(totalSec) {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function setupFloatingTopBar() {
    // Floating top navigation bar with back to menu, room selector, and output view links
    const bar = document.createElement('div');
    bar.id = 'football-nav-bar';
    bar.style.cssText = `
      position: fixed;
      top: 8px;
      right: 12px;
      z-index: 999999;
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(10, 14, 20, 0.92);
      border: 1px solid rgba(0, 242, 254, 0.4);
      border-radius: 999px;
      padding: 5px 14px;
      backdrop-filter: blur(12px);
      box-shadow: 0 8px 30px rgba(0,0,0,0.8);
      font-family: 'Space Grotesk', Inter, sans-serif;
      font-size: 11px;
      color: #dfe2eb;
      user-select: none;
    `;

    const labelMap = {
      b1: 'B1: WASIT CONTROLLER',
      b2: 'B2: JUMBOTRON 4K',
      b3: 'B3: OBS BROADCAST',
      b4: 'B4: BRACKET 16 BESAR'
    };

    bar.innerHTML = `
      <div style="display:flex; align-items:center; gap:5px; font-weight:700; color:#54ffaa;">
        <span style="width:7px; height:7px; border-radius:50%; background:#0affa1; box-shadow:0 0 8px #0affa1; display:inline-block;"></span>
        <span id="fb-ws-badge">SYNCED (${latencyMs}ms)</span>
      </div>
      <span style="color:rgba(255,255,255,0.2);">|</span>
      <span style="font-family:'JetBrains Mono',monospace; color:#00f2fe; font-weight:700;">${labelMap[screenType]}</span>
      <span style="color:rgba(255,255,255,0.2);">|</span>
      <span style="font-family:'JetBrains Mono',monospace; color:#b9cacb;">Room: #${currentRoom}</span>
      <span style="color:rgba(255,255,255,0.2);">|</span>
      <div style="display:flex; gap:4px;">
        <a href="/scoreboard/football_suite_referee_desk_match_controller_90_layar_b1/code.html?room=${currentRoom}" style="color:${screenType==='b1'?'#00f2fe':'#849495'}; text-decoration:none; font-weight:700; padding:2px 6px; border-radius:4px; background:${screenType==='b1'?'rgba(0,242,254,0.15)':'transparent'};">B1</a>
        <a href="/scoreboard/football_suite_jumbotron_stadium_screen_4k_fullscreen_output_layar_b2/code.html?room=${currentRoom}" style="color:${screenType==='b2'?'#00f2fe':'#849495'}; text-decoration:none; font-weight:700; padding:2px 6px; border-radius:4px; background:${screenType==='b2'?'rgba(0,242,254,0.15)':'transparent'};">B2</a>
        <a href="/scoreboard/football_suite_obs_live_broadcast_scorebug_lower_third_layar_b3/code.html?room=${currentRoom}" style="color:${screenType==='b3'?'#00f2fe':'#849495'}; text-decoration:none; font-weight:700; padding:2px 6px; border-radius:4px; background:${screenType==='b3'?'rgba(0,242,254,0.15)':'transparent'};">B3</a>
        <a href="/scoreboard/football_suite_knockout_bracket_tree_16_besar_matrix_hub_layar_b4/code.html?room=${currentRoom}" style="color:${screenType==='b4'?'#00f2fe':'#849495'}; text-decoration:none; font-weight:700; padding:2px 6px; border-radius:4px; background:${screenType==='b4'?'rgba(0,242,254,0.15)':'transparent'};">B4</a>
      </div>
      <span style="color:rgba(255,255,255,0.2);">|</span>
      <a href="/scoreboard/" style="color:#00f2fe; text-decoration:none; font-weight:700;">⬅ Menu Hub</a>
    `;
    document.body.appendChild(bar);

    // If Jumbotron (B2), enforce zero-scroll
    if (screenType === 'b2') {
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      document.body.style.height = '100vh';
      document.body.style.width = '100vw';
      document.body.style.margin = '0';
      document.body.style.padding = '0';
    }
  }

  function connect() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${location.host}/ws/scoreboard`;

    try {
      ws = new WebSocket(wsUrl);
    } catch(e) {
      scheduleReconnect();
      return;
    }

    ws.onopen = function() {
      ws.send(JSON.stringify({
        type: 'join:room',
        roomId: currentRoom,
        role: userRole
      }));

      if (pingInterval) clearInterval(pingInterval);
      pingInterval = setInterval(sendPing, 5000);
      sendPing();
    };

    ws.onmessage = function(event) {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'pong') {
          latencyMs = Math.max(1, Date.now() - (msg.clientTimestamp || lastPing));
          const el = document.getElementById('fb-ws-badge');
          if (el) el.textContent = `SYNCED (${latencyMs}ms)`;
          return;
        }

        if (msg.type === 'state:snapshot' || msg.type === 'state:update') {
          if (msg.state) updateFootballDOM(msg.state);
          return;
        }

        if (msg.type === 'match:timer_tick') {
          if (window.footballState) {
            window.footballState.timerSeconds = msg.timerSeconds;
            window.footballState.isTimerRunning = msg.isTimerRunning;
          }
          updateFootballClockOnly(msg.timerSeconds);
          return;
        }
      } catch(e) {
        console.error('Error handling football message:', e);
      }
    };

    ws.onclose = scheduleReconnect;
    ws.onerror = () => { try { ws.close(); } catch(e) {} };
  }

  function scheduleReconnect() {
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(connect, 3000);
  }

  function sendPing() {
    if (ws && ws.readyState === WebSocket.OPEN) {
      lastPing = Date.now();
      ws.send(JSON.stringify({ type: 'ping', clientTimestamp: lastPing }));
    }
  }

  function updateFootballClockOnly(totalSec) {
    const timeStr = formatTime(totalSec);
    // B1 Clock
    const b1Clock = document.querySelector('#football-b1-clock');
    if (b1Clock) b1Clock.textContent = timeStr;

    // B2 Jumbotron Clock
    const b2Clock = document.querySelector('.font-display-jumbotron.text-\\[72px\\]');
    if (b2Clock) b2Clock.textContent = timeStr;

    // B3 OBS Clock
    const b3Clock = document.querySelector('.font-label-scoreboard.text-xl.md\\:text-2xl');
    if (b3Clock) b3Clock.textContent = timeStr;
  }

  function updateFootballDOM(s) {
    window.footballState = s;
    const scoreA = s.teamA?.score ?? 2;
    const scoreB = s.teamB?.score ?? 1;
    const timeStr = formatTime(s.timerSeconds || 0);

    // ============================================
    // 1. LAYAR B1: CONTROLLER DESK
    // ============================================
    if (screenType === 'b1') {
      const b1Clock = document.getElementById('football-b1-clock');
      if (b1Clock) b1Clock.textContent = timeStr;

      const scoreDigA = document.getElementById('b1-score-a');
      const scoreDigB = document.getElementById('b1-score-b');
      if (scoreDigA) scoreDigA.textContent = scoreA;
      if (scoreDigB) scoreDigB.textContent = scoreB;

      const timerBtn = document.getElementById('b1-timer-toggle-btn');
      if (timerBtn) {
        if (s.isTimerRunning) {
          timerBtn.innerHTML = '<span class="material-symbols-outlined text-sm">pause</span><span>PAUSE 2H CLOCK</span>';
          timerBtn.style.background = '#eab308';
          timerBtn.style.color = '#000';
        } else {
          timerBtn.innerHTML = '<span class="material-symbols-outlined text-sm">play_arrow</span><span>START 2H CLOCK</span>';
          timerBtn.style.background = '#0affa1';
          timerBtn.style.color = '#002110';
        }
      }
    }

    // ============================================
    // 2. LAYAR B2: JUMBOTRON 4K
    // ============================================
    if (screenType === 'b2') {
      // Clock
      const b2Clock = document.querySelector('.font-display-jumbotron.text-\\[72px\\]');
      if (b2Clock) b2Clock.textContent = timeStr;

      // Giant Digits: Col-span-4 containers for Home & Away
      const giantDigits = document.querySelectorAll('.font-display-jumbotron.text-\\[140px\\]');
      if (giantDigits.length >= 2) {
        giantDigits[0].textContent = scoreA;
        giantDigits[1].textContent = scoreB;
      }

      // VAR Center Stage Review Screen Interlock
      const varSection = document.querySelector('.glow-var-red');
      if (varSection) {
        if (s.varActive) {
          varSection.style.display = 'flex';
          const rulingHeader = varSection.querySelector('.font-headline-md.text-headline-md');
          if (rulingHeader && s.varRuling) {
            rulingHeader.textContent = `🔴 VAR RULING: ${s.varRuling.toUpperCase()}`;
          }
        } else {
          // Keep display normal or clear strobe if inactive
        }
      }
    }

    // ============================================
    // 3. LAYAR B3: OBS BROADCAST OVERLAY
    // ============================================
    if (screenType === 'b3') {
      // Top-Left Scorebug
      const b3Clock = document.querySelector('.font-label-scoreboard.text-xl.md\\:text-2xl');
      if (b3Clock) b3Clock.textContent = timeStr;

      const scoreBoxes = document.querySelectorAll('.font-label-scoreboard.text-3xl.md\\:text-4xl');
      if (scoreBoxes.length >= 2) {
        scoreBoxes[0].textContent = scoreA;
        scoreBoxes[1].textContent = scoreB;
      }

      // VAR Lower Third Banner
      const varBanner = document.querySelector('.animate-fade-in');
      if (varBanner) {
        if (s.varActive) {
          varBanner.style.display = 'block';
          const incidentTxt = varBanner.querySelector('.font-label-telemetry.text-xs');
          if (incidentTxt && s.varRuling) {
            incidentTxt.textContent = `VAR DECISION: ${s.varRuling.toUpperCase()}`;
          }
        }
      }
    }

    // ============================================
    // 4. LAYAR B4: KNOCKOUT BRACKET 16 BESAR
    // ============================================
    if (screenType === 'b4') {
      // Update the highlighted match score in the bracket
      const liveNodeScore = document.querySelector('#b4-live-score');
      if (liveNodeScore) {
        liveNodeScore.textContent = `${scoreA} - ${scoreB}`;
      }
    }
  }

  // Bind Controller Interactive Elements for B1
  function bindControllerActions() {
    if (screenType !== 'b1') return;

    // Inject Controller Action Panel into B1 if not already present
    const mainWorkspace = document.querySelector('main') || document.body;
    let controlDock = document.getElementById('football-control-dock');
    if (!controlDock) {
      controlDock = document.createElement('div');
      controlDock.id = 'football-control-dock';
      controlDock.style.cssText = `
        position: fixed;
        bottom: 40px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 99999;
        background: #10141a;
        border: 2px solid #00f2fe;
        border-radius: 12px;
        padding: 14px 20px;
        display: flex;
        align-items: center;
        gap: 16px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.9), 0 0 20px rgba(0,242,254,0.3);
        font-family: 'Space Grotesk', Inter, sans-serif;
        color: #dfe2eb;
      `;

      controlDock.innerHTML = `
        <div style="display:flex; align-items:center; gap:8px;">
          <button id="b1-timer-toggle-btn" style="padding:8px 14px; background:#0affa1; color:#002110; border:none; border-radius:6px; font-size:12px; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:4px;">
            <span class="material-symbols-outlined text-sm">play_arrow</span>
            <span>TOGGLE 2H CLOCK</span>
          </button>
          <button id="b1-timer-add-stoppage" style="padding:8px 10px; background:#1c2026; color:#00f2fe; border:1px solid #3a494b; border-radius:6px; font-size:11px; font-weight:700; cursor:pointer;">
            +1.5' INJURY
          </button>
        </div>

        <div style="height:28px; width:1px; background:#3a494b;"></div>

        <!-- Persija Score Controls -->
        <div style="display:flex; align-items:center; gap:6px;">
          <span style="font-size:12px; font-weight:700; color:#ef4444;">PERSIJA:</span>
          <span id="b1-score-a" style="font-size:16px; font-weight:800; color:#fff; min-width:18px; text-align:center;">2</span>
          <button id="b1-score-a-plus" style="padding:4px 8px; background:#ef4444; color:#fff; border:none; border-radius:4px; font-weight:800; cursor:pointer;">+1 GOL</button>
          <button id="b1-score-a-minus" style="padding:4px 6px; background:#262a31; color:#ffb4ab; border:1px solid #3a494b; border-radius:4px; font-size:11px; cursor:pointer;">-1</button>
        </div>

        <div style="height:28px; width:1px; background:#3a494b;"></div>

        <!-- Persib Score Controls -->
        <div style="display:flex; align-items:center; gap:6px;">
          <span style="font-size:12px; font-weight:700; color:#3b82f6;">PERSIB:</span>
          <span id="b1-score-b" style="font-size:16px; font-weight:800; color:#fff; min-width:18px; text-align:center;">1</span>
          <button id="b1-score-b-plus" style="padding:4px 8px; background:#3b82f6; color:#fff; border:none; border-radius:4px; font-weight:800; cursor:pointer;">+1 GOL</button>
          <button id="b1-score-b-minus" style="padding:4px 6px; background:#262a31; color:#ffb4ab; border:1px solid #3a494b; border-radius:4px; font-size:11px; cursor:pointer;">-1</button>
        </div>

        <div style="height:28px; width:1px; background:#3a494b;"></div>

        <!-- VAR Dispatch Triggers -->
        <div style="display:flex; align-items:center; gap:6px;">
          <span style="font-size:11px; font-weight:700; color:#e0fdff;">VAR:</span>
          <button id="b1-var-red" style="padding:5px 8px; background:#93000a; color:#fff; border:1px solid #ff5449; border-radius:4px; font-size:10.5px; font-weight:700; cursor:pointer;">RED CARD</button>
          <button id="b1-var-yellow" style="padding:5px 8px; background:#574700; color:#ffd000; border:1px solid #ffd000; border-radius:4px; font-size:10.5px; font-weight:700; cursor:pointer;">YELLOW</button>
          <button id="b1-var-clear" style="padding:5px 8px; background:#1c2026; color:#849495; border:1px solid #3a494b; border-radius:4px; font-size:10.5px; cursor:pointer;">CLEAR</button>
        </div>
      `;
      document.body.appendChild(controlDock);

      // Bind events
      document.getElementById('b1-timer-toggle-btn').onclick = function() {
        if (!ws || ws.readyState !== WebSocket.OPEN) return;
        const isRunning = window.footballState?.isTimerRunning || false;
        ws.send(JSON.stringify({
          type: 'match:timer',
          roomId: currentRoom,
          action: isRunning ? 'pause' : 'play'
        }));
      };

      document.getElementById('b1-timer-add-stoppage').onclick = function() {
        if (!ws || ws.readyState !== WebSocket.OPEN) return;
        ws.send(JSON.stringify({
          type: 'match:timer',
          roomId: currentRoom,
          action: 'adjust',
          deltaSeconds: 90
        }));
      };

      document.getElementById('b1-score-a-plus').onclick = function() {
        if (!ws || ws.readyState !== WebSocket.OPEN) return;
        ws.send(JSON.stringify({
          type: 'match:score',
          roomId: currentRoom,
          team: 'A',
          delta: 1
        }));
      };

      document.getElementById('b1-score-a-minus').onclick = function() {
        if (!ws || ws.readyState !== WebSocket.OPEN) return;
        ws.send(JSON.stringify({
          type: 'match:score',
          roomId: currentRoom,
          team: 'A',
          delta: -1
        }));
      };

      document.getElementById('b1-score-b-plus').onclick = function() {
        if (!ws || ws.readyState !== WebSocket.OPEN) return;
        ws.send(JSON.stringify({
          type: 'match:score',
          roomId: currentRoom,
          team: 'B',
          delta: 1
        }));
      };

      document.getElementById('b1-score-b-minus').onclick = function() {
        if (!ws || ws.readyState !== WebSocket.OPEN) return;
        ws.send(JSON.stringify({
          type: 'match:score',
          roomId: currentRoom,
          team: 'B',
          delta: -1
        }));
      };

      document.getElementById('b1-var-red').onclick = function() {
        if (!ws || ws.readyState !== WebSocket.OPEN) return;
        ws.send(JSON.stringify({
          type: 'match:var',
          roomId: currentRoom,
          active: true,
          incident: 'Direct Red Card & Ejection',
          ruling: 'CONFIRM DIRECT RED CARD'
        }));
      };

      document.getElementById('b1-var-yellow').onclick = function() {
        if (!ws || ws.readyState !== WebSocket.OPEN) return;
        ws.send(JSON.stringify({
          type: 'match:var',
          roomId: currentRoom,
          active: true,
          incident: 'Reckless Challenge',
          ruling: 'CONFIRM YELLOW CARD'
        }));
      };

      document.getElementById('b1-var-clear').onclick = function() {
        if (!ws || ws.readyState !== WebSocket.OPEN) return;
        ws.send(JSON.stringify({
          type: 'match:var',
          roomId: currentRoom,
          active: false,
          incident: 'Play Resumed',
          ruling: 'OVERRULE / NO FOUL'
        }));
      };
    }
  }

  // Intercept all static # links in football suite
  document.addEventListener('click', function(e) {
    const a = e.target.closest('a');
    if (a) {
      const href = a.getAttribute('href');
      if (href === '#' || href === '' || href === 'javascript:void(0)') {
        e.preventDefault();
      }
    }
  }, true);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setupFloatingTopBar();
      connect();
      bindControllerActions();
    });
  } else {
    setupFloatingTopBar();
    connect();
    bindControllerActions();
  }
})();
