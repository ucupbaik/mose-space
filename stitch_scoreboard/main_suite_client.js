/**
 * ARENA TELEMETRY OS — MAIN BROADCAST SUITE CLIENT
 * Real-Time WebSocket Synchronization, Room Isolation, 4 Output Views, and Server-Side Clock.
 */
(function() {
  const urlParams = new URLSearchParams(window.location.search);
  const currentRoom = urlParams.get('room') || 'arena-01';
  const viewMode = (urlParams.get('view') || '').toLowerCase();
  const isChroma = urlParams.get('bg') === 'chroma';

  let ws = null;
  let reconnectTimer = null;
  let reconnectAttempts = 0;
  let lastPingTime = 0;
  let latencyMs = 8;
  let pingInterval = null;

  // Local state cache received from server
  window.suiteState = null;

  // Determine user role based on viewMode
  // view=controller => referee; view=jumbotron/obs/bracket => viewer; default => referee
  const userRole = (viewMode === 'controller' || !viewMode) ? 'referee' : 'viewer';

  function setupViewModeLayout() {
    // Inject Share Links Modal and Button into header
    const topNavCluster = document.querySelector('header .flex.items-center.gap-2.md\\:gap-3') || document.querySelector('header');
    if (topNavCluster && !document.getElementById('btn-share-links')) {
      const shareBtn = document.createElement('button');
      shareBtn.id = 'btn-share-links';
      shareBtn.className = 'px-3 py-1.5 bg-surface-container-high hover:bg-surface-bright border border-primary-container text-primary-container font-headline-md text-xs font-bold rounded flex items-center gap-1.5 active:scale-95 transition-all';
      shareBtn.innerHTML = '<span class="material-symbols-outlined text-sm">share</span><span class="hidden sm:inline">Output Links</span>';
      shareBtn.onclick = openShareLinksModal;
      topNavCluster.prepend(shareBtn);
    }

    // Apply View-Specific UI
    if (viewMode === 'jumbotron') {
      // JUMBOTRON: Zero-Scroll, 100vh, pure stadium display
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      document.body.style.height = '100vh';
      document.body.style.padding = '0';
      document.body.style.margin = '0';

      const header = document.querySelector('header');
      if (header) header.style.display = 'none';

      const aside = document.querySelector('aside');
      if (aside) aside.style.display = 'none';

      // Switch to broadcast view directly
      setTimeout(() => {
        if (typeof switchNavTab === 'function') switchNavTab('Jumbotron & OBS');
        if (typeof switchBroadcastMode === 'function') switchBroadcastMode('jumbotron');
        const main = document.querySelector('main');
        if (main) {
          main.style.padding = '0';
          main.style.margin = '0';
          main.style.height = '100vh';
        }
      }, 50);
    } else if (viewMode === 'obs') {
      // OBS OVERLAY: Transparent or Chroma background, zero-scroll
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      document.body.style.height = '100vh';
      document.body.style.background = isChroma ? '#00ff00' : 'transparent';

      const header = document.querySelector('header');
      if (header) header.style.display = 'none';

      const aside = document.querySelector('aside');
      if (aside) aside.style.display = 'none';

      setTimeout(() => {
        if (typeof switchNavTab === 'function') switchNavTab('Jumbotron & OBS');
        if (typeof switchBroadcastMode === 'function') switchBroadcastMode('obs');
        if (typeof setOBSSurface === 'function') setOBSSurface(isChroma ? 'chroma' : 'transparent');
      }, 50);
    } else if (viewMode === 'controller') {
      // REFEREE CONTROLLER: Focus on Referee Desk
      setTimeout(() => {
        if (typeof switchNavTab === 'function') switchNavTab('Referee Desk');
        const aside = document.querySelector('aside');
        if (aside) aside.style.display = 'none';
      }, 50);
    } else if (viewMode === 'bracket') {
      // BRACKET VIEW: Public bracket display
      setTimeout(() => {
        if (typeof switchNavTab === 'function') switchNavTab('Bracket Tree');
      }, 50);
    }
  }

  function updateTelemetryBadge(status, color, latency) {
    const badge = document.querySelector('header .hidden.lg\\:flex.items-center.gap-2');
    if (badge) {
      badge.innerHTML = `
        <span class="w-2 h-2 rounded-full ${color === 'green' ? 'bg-secondary-container shadow-[0_0_8px_#0affa1]' : 'bg-red-500'} animate-pulse-dot"></span>
        <span class="font-label-telemetry text-label-telemetry ${color === 'green' ? 'text-secondary-container' : 'text-red-400'} font-bold">${status}</span>
        <span class="font-label-telemetry text-label-telemetry text-outline">| Room: #${currentRoom}</span>
        <span class="font-label-telemetry text-label-telemetry text-on-surface-variant font-semibold">| ${latency || latencyMs}ms</span>
        <span class="px-1.5 py-0.5 text-[9px] rounded font-mono ${userRole === 'referee' ? 'bg-primary-container/20 text-primary-container' : 'bg-surface-container-high text-outline'}">${userRole.toUpperCase()}</span>
      `;
    }
  }

  function connectWebSocket() {
    if (ws) {
      try { ws.close(); } catch(e) {}
    }

    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${location.host}/ws/scoreboard`;

    updateTelemetryBadge('CONNECTING...', 'yellow', 0);

    try {
      ws = new WebSocket(wsUrl);
    } catch(err) {
      scheduleReconnect();
      return;
    }

    ws.onopen = function() {
      reconnectAttempts = 0;
      updateTelemetryBadge('LIVE CONNECTED', 'green', latencyMs);

      // Join room with target role
      ws.send(JSON.stringify({
        type: 'join:room',
        roomId: currentRoom,
        role: userRole
      }));

      // Start ping heartbeat
      if (pingInterval) clearInterval(pingInterval);
      pingInterval = setInterval(sendPing, 5000);
      sendPing();
    };

    ws.onmessage = function(event) {
      try {
        const msg = JSON.parse(event.data);
        handleServerMessage(msg);
      } catch(e) {
        console.error('Error parsing WS message:', e);
      }
    };

    ws.onclose = function() {
      if (pingInterval) clearInterval(pingInterval);
      updateTelemetryBadge('OFFLINE (RETRYING)', 'red', 0);
      scheduleReconnect();
    };

    ws.onerror = function(err) {
      try { ws.close(); } catch(e) {}
    };
  }

  function scheduleReconnect() {
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectAttempts++;
    const delay = Math.min(10000, 1000 * Math.pow(1.5, reconnectAttempts));
    reconnectTimer = setTimeout(connectWebSocket, delay);
  }

  function sendPing() {
    if (ws && ws.readyState === WebSocket.OPEN) {
      lastPingTime = Date.now();
      ws.send(JSON.stringify({ type: 'ping', clientTimestamp: lastPingTime }));
    }
  }

  function handleServerMessage(msg) {
    if (msg.type === 'pong') {
      latencyMs = Math.max(1, Date.now() - (msg.clientTimestamp || lastPingTime));
      updateTelemetryBadge('LIVE CONNECTED', 'green', latencyMs);
      return;
    }

    if (msg.type === 'state:snapshot' || msg.type === 'state:update') {
      if (msg.state) {
        applyStateToDOM(msg.state);
      }
      return;
    }

    if (msg.type === 'match:timer_tick') {
      if (window.suiteState) {
        window.suiteState.timerSeconds = msg.timerSeconds;
        window.suiteState.isTimerRunning = msg.isTimerRunning;
      }
      updateClockDisplay(msg.timerSeconds);
      updateTimerButtonState(msg.isTimerRunning);
      return;
    }

    if (msg.type === 'error:unauthorized') {
      if (typeof showToast === 'function') {
        showToast(`⚠️ ${msg.error}`);
      } else {
        alert(msg.error);
      }
      return;
    }
  }

  function formatTime(totalSec) {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function updateClockDisplay(totalSec) {
    const timeStr = formatTime(totalSec);
    const targets = [
      'match-timer-display',
      'admin-table-clock',
      'jumbo-clock',
      'obs-clock',
      'webrtc-clock'
    ];
    targets.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = timeStr;
    });
  }

  function updateTimerButtonState(isRunning) {
    const btnLabel = document.getElementById('timer-btn-label');
    const btnIcon = document.getElementById('timer-icon');
    const toggleBtn = document.getElementById('timer-toggle-btn');
    if (!toggleBtn) return;

    if (isRunning) {
      if (btnLabel) btnLabel.textContent = "PAUSE CLOCK";
      if (btnIcon) btnIcon.textContent = "pause";
      toggleBtn.className = "px-6 py-3 bg-yellow-500 text-black font-headline-md text-sm font-bold rounded-lg flex items-center gap-2 active:scale-95 transition-transform";
    } else {
      if (btnLabel) btnLabel.textContent = "START CLOCK";
      if (btnIcon) btnIcon.textContent = "play_arrow";
      toggleBtn.className = "px-6 py-3 bg-secondary-container text-on-secondary font-headline-md text-sm font-bold rounded-lg flex items-center gap-2 active:scale-95 transition-transform shadow-[0_0_12px_rgba(10,255,161,0.3)]";
    }
  }

  function applyStateToDOM(s) {
    window.suiteState = s;

    // 1. Team Names
    const teamA = s.teamA?.name || 'Rajawali FC';
    const teamB = s.teamB?.name || 'Garuda Muda';
    const elTeamA = document.getElementById('referee-team-a-title');
    const elTeamB = document.getElementById('referee-team-b-title');
    if (elTeamA) elTeamA.textContent = teamA;
    if (elTeamB) elTeamB.textContent = teamB;

    const adminA = document.getElementById('admin-table-teamA');
    const adminB = document.getElementById('admin-table-teamB');
    if (adminA) adminA.textContent = teamA;
    if (adminB) adminB.textContent = teamB;

    const bktA = document.getElementById('bracket-node-teamA');
    const bktB = document.getElementById('bracket-node-teamB');
    if (bktA) bktA.textContent = teamA;
    if (bktB) bktB.textContent = teamB;

    const jmbA = document.getElementById('jumbo-team-a');
    const jmbB = document.getElementById('jumbo-team-b');
    if (jmbA) jmbA.textContent = teamA.toUpperCase();
    if (jmbB) jmbB.textContent = teamB.toUpperCase();

    // 2. Scores
    const scoreA = s.teamA?.score ?? 0;
    const scoreB = s.teamB?.score ?? 0;
    const scoreValA = document.getElementById('score-val-a');
    const scoreValB = document.getElementById('score-val-b');
    if (scoreValA) scoreValA.textContent = scoreA;
    if (scoreValB) scoreValB.textContent = scoreB;

    const admScore = document.getElementById('admin-table-score');
    if (admScore) admScore.textContent = `${scoreA} - ${scoreB}`;

    const bktScoreA = document.getElementById('bracket-node-scoreA');
    const bktScoreB = document.getElementById('bracket-node-scoreB');
    if (bktScoreA) bktScoreA.textContent = scoreA;
    if (bktScoreB) bktScoreB.textContent = scoreB;

    const jmbScoreA = document.getElementById('jumbo-score-a');
    const jmbScoreB = document.getElementById('jumbo-score-b');
    if (jmbScoreA) jmbScoreA.textContent = scoreA;
    if (jmbScoreB) jmbScoreB.textContent = scoreB;

    const obsScoreA = document.getElementById('obs-score-a');
    const obsScoreB = document.getElementById('obs-score-b');
    if (obsScoreA) obsScoreA.textContent = scoreA;
    if (obsScoreB) obsScoreB.textContent = scoreB;

    const webScoreA = document.getElementById('webrtc-score-a');
    const webScoreB = document.getElementById('webrtc-score-b');
    if (webScoreA) webScoreA.textContent = scoreA;
    if (webScoreB) webScoreB.textContent = scoreB;

    const drawerScores = document.getElementById('drawer-scores');
    if (drawerScores) drawerScores.textContent = `${scoreA} - ${scoreB}`;

    // 3. Fouls
    const foulA = s.teamA?.fouls ?? 0;
    const foulB = s.teamB?.fouls ?? 0;
    const elFoulA = document.getElementById('foul-count-a');
    const elFoulB = document.getElementById('foul-count-b');
    if (elFoulA) elFoulA.textContent = foulA;
    if (elFoulB) elFoulB.textContent = foulB;

    const jmbFoulA = document.getElementById('jumbo-foul-a-txt');
    const jmbFoulB = document.getElementById('jumbo-foul-b-txt');
    if (jmbFoulA) jmbFoulA.textContent = `${foulA} / 5 Limit`;
    if (jmbFoulB) jmbFoulB.textContent = `${foulB} / 5 Limit`;

    // 4. Timer
    updateClockDisplay(s.timerSeconds || 0);
    updateTimerButtonState(s.isTimerRunning);

    // 5. Events Play-by-play
    const feed = document.getElementById('drawer-play-by-play');
    if (feed && Array.isArray(s.events)) {
      feed.innerHTML = '';
      s.events.slice(0, 12).forEach(ev => {
        const row = document.createElement('div');
        row.className = "p-2 bg-surface-container-lowest rounded flex items-center justify-between border-b border-outline-variant/30";
        row.innerHTML = `<span class="text-secondary-container font-bold text-xs font-mono">${ev.time}</span><span class="text-primary font-medium text-xs">${ev.text}</span>`;
        feed.appendChild(row);
      });
    }
  }

  // --- OVERRIDE GLOBAL SUITE FUNCTIONS TO ROUTE THROUGH WEBSOCKET ---
  window.updateScore = function(team, delta) {
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      if (typeof showToast === 'function') showToast("⚠️ Terputus dari server WebSocket");
      return;
    }
    ws.send(JSON.stringify({
      type: 'match:score',
      roomId: currentRoom,
      team,
      delta
    }));
  };

  window.toggleGameTimer = function() {
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      if (typeof showToast === 'function') showToast("⚠️ Terputus dari server WebSocket");
      return;
    }
    const isRunning = window.suiteState?.isTimerRunning || false;
    ws.send(JSON.stringify({
      type: 'match:timer',
      roomId: currentRoom,
      action: isRunning ? 'pause' : 'play'
    }));
  };

  window.adjustTimer = function(delta) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({
      type: 'match:timer',
      roomId: currentRoom,
      action: 'adjust',
      deltaSeconds: delta
    }));
  };

  window.resetGameTimer = function() {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({
      type: 'match:timer',
      roomId: currentRoom,
      action: 'reset'
    }));
  };

  window.resetMatchAllData = function() {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({
      type: 'match:reset',
      roomId: currentRoom
    }));
  };

  window.handleTeamSetup = function(e) {
    if (e && e.preventDefault) e.preventDefault();
    const nameA = document.getElementById('setup-team-a-name')?.value || 'Team A';
    const nameB = document.getElementById('setup-team-b-name')?.value || 'Team B';
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'match:teams',
        roomId: currentRoom,
        teamAName: nameA,
        teamBName: nameB
      }));
    }
    if (typeof switchAdminSubTab === 'function') switchAdminSubTab('overview');
  };

  window.submitRefereeCard = function() {
    const player = document.getElementById('card-player-select')?.value || 'Pemain';
    if (typeof closeRefereeCardModal === 'function') closeRefereeCardModal();
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'match:card',
        roomId: currentRoom,
        team: window.selectedCardTeam || 'A',
        cardType: window.selectedCardType || 'yellow',
        player
      }));
    }
  };

  window.triggerVARReview = function() {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'match:var',
        roomId: currentRoom,
        active: true,
        incident: 'VAR Review Direct Red Card Check',
        ruling: 'Under Official Pitchside Review'
      }));
    }
  };

  window.syncWebSocket = function() {
    sendPing();
    if (typeof showToast === 'function') {
      showToast(`WebSocket Heartbeat: ${latencyMs}ms (Room: ${currentRoom} Synced)`);
    }
  };

  function openShareLinksModal() {
    const origin = window.location.origin;
    const base = `${origin}/scoreboard/arena_telemetry_os_real_time_web_scoreboard_broadcast_suite/code.html`;
    
    const links = [
      { label: 'Wasit / Controller (Dapat ubah skor)', url: `${base}?room=${currentRoom}&view=controller`, icon: 'sports' },
      { label: 'Jumbotron Stadium 4K (Zero-Scroll, View-Only)', url: `${base}?room=${currentRoom}&view=jumbotron`, icon: 'tv' },
      { label: 'OBS Live Overlay (Transparan / Chroma)', url: `${base}?room=${currentRoom}&view=obs&bg=chroma`, icon: 'layers' },
      { label: 'Bracket Publik (View-Only)', url: `${base}?room=${currentRoom}&view=bracket`, icon: 'account_tree' }
    ];

    let modal = document.getElementById('share-links-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'share-links-modal';
      modal.style.cssText = 'position:fixed; inset:0; z-index:99999; background:rgba(0,0,0,0.8); display:flex; align-items:center; justify-content:center; backdrop-filter:blur(8px); padding:20px;';
      document.body.appendChild(modal);
    }

    modal.innerHTML = `
      <div style="background:#10141a; border:2px solid #00f2fe; border-radius:14px; max-width:640px; width:100%; padding:24px; box-shadow:0 20px 60px rgba(0,0,0,0.9); font-family:'Space Grotesk',Inter,sans-serif; color:#dfe2eb;">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #3a494b; padding-bottom:14px; margin-bottom:18px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="material-symbols-outlined" style="color:#00f2fe;">share</span>
            <h3 style="font-size:16px; font-weight:700; margin:0; color:#e0fdff;">4 LINK OUTPUT PERTANDINGAN (ROOM: #${currentRoom})</h3>
          </div>
          <button onclick="document.getElementById('share-links-modal').remove()" style="background:transparent; border:none; color:#849495; font-size:20px; cursor:pointer;">✕</button>
        </div>
        <p style="font-size:12px; color:#b9cacb; margin-bottom:16px;">Setiap link dapat dibuka di tab atau perangkat terpisah. State skor dan timer akan sinkron secara real-time via WebSocket:</p>
        <div style="display:flex; flex-direction:column; gap:12px;">
          ${links.map(l => `
            <div style="background:#181c22; border:1px solid #3a494b; border-radius:8px; padding:12px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                <span style="font-size:12px; font-weight:700; color:#00f2fe;">${l.label}</span>
                <button onclick="navigator.clipboard.writeText('${l.url}'); alert('Link Disalin ke Clipboard!')" style="background:#00f2fe; color:#00373a; border:none; border-radius:4px; padding:4px 10px; font-size:11px; font-weight:700; cursor:pointer;">Salin Link</button>
              </div>
              <div style="font-family:'JetBrains Mono',monospace; font-size:11px; color:#849495; word-break:break-all; background:#0a0e14; padding:6px 10px; border-radius:4px;">
                <a href="${l.url}" target="_blank" style="color:#54ffaa; text-decoration:none;">${l.url}</a>
              </div>
            </div>
          `).join('')}
        </div>
        <div style="display:flex; justify-content:flex-end; margin-top:18px;">
          <button onclick="document.getElementById('share-links-modal').remove()" style="background:#262a31; color:#dfe2eb; border:1px solid #3a494b; border-radius:6px; padding:8px 20px; font-size:12px; font-weight:700; cursor:pointer;">Tutup</button>
        </div>
      </div>
    `;
  }

  // Initialize once DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setupViewModeLayout();
      connectWebSocket();
    });
  } else {
    setupViewModeLayout();
    connectWebSocket();
  }
})();
