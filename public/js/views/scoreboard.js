// View: SCORE BOARD — Arena Telemetry OS Suite
// v5.0 — Definitive full-screen layout, all buttons verified, single scrollbar
window.ScoreBoardView = {
  activeTab: 'suite',
  currentRoom: 'arena-01',

  // Called from app.js BEFORE innerHTML — disables outer scroll for iframe tabs
  _syncViewport() {
    const vp = document.getElementById('viewport-container');
    if (!vp) return;
    if (this.activeTab === 'links') {
      vp.classList.remove('scoreboard-active');
      vp.style.overflow = '';
    } else {
      vp.classList.add('scoreboard-active');
      vp.style.overflow = 'hidden';
    }
  },

  setTab(tab) {
    this.activeTab = tab;
    this._syncViewport();
    App.renderActiveView();
  },

  setRoom(room) {
    this.currentRoom = room.trim() || 'arena-01';
    App.renderActiveView();
  },

  // ── MAIN RENDER ──────────────────────────────────────────────────────────────
  render() {
    // Sync viewport immediately before innerHTML is set
    this._syncViewport();

    const room = this.currentRoom || 'arena-01';
    const basePath = '/scoreboard/arena_telemetry_os_real_time_web_scoreboard_broadcast_suite/code.html';
    const suiteUrl = `${basePath}?room=${encodeURIComponent(room)}`;

    const t = this.activeTab;
    const tabDef = [
      { key:'suite',    label:'Suite Utama',   icon:'dashboard' },
      { key:'football', label:'Sepak Bola',    icon:'sports_soccer' },
      { key:'catalog',  label:'87 Layar',      icon:'grid_view' },
      { key:'links',    label:'Output Links',  icon:'share' },
    ];

    const tabs = tabDef.map(td => {
      const active = t === td.key;
      return `
        <button
          id="sb-tab-${td.key}"
          onclick="ScoreBoardView.setTab('${td.key}')"
          style="
            display:inline-flex; align-items:center; gap:5px;
            padding:5px 13px; border-radius:6px; font-size:11.5px; font-weight:700;
            cursor:pointer; transition:background 0.15s,color 0.15s,border-color 0.15s;
            white-space:nowrap; flex-shrink:0;
            border:1px solid ${active ? 'rgba(0,242,254,0.55)' : 'rgba(255,255,255,0.1)'};
            background:${active ? 'rgba(0,242,254,0.13)' : 'rgba(255,255,255,0.02)'};
            color:${active ? '#00f2fe' : '#849495'};
          "
        >
          <span class="material-symbols-outlined" style="font-size:13px;">${td.icon}</span>
          ${td.label}
        </button>
      `;
    }).join('');

    // Outer wrapper: flex child of main-viewport (fills full remaining height)
    // flex:1 + min-height:0 = correct flex fill pattern
    return `
      <div style="
        display:flex; flex-direction:column;
        flex:1; min-height:0; height:100%;
        overflow:hidden; background:#0a0e14;
        padding:0; margin:0;
      ">

        <!-- ═══ CONTROL STRIP (42px) ═══ -->
        <div style="
          display:flex; align-items:center; gap:6px;
          padding:0 16px; height:42px; min-height:42px; max-height:42px;
          background:#0d1117; border-bottom:1px solid rgba(255,255,255,0.07);
          flex-shrink:0; overflow:hidden;
        ">
          <!-- Brand Icon -->
          <div style="
            width:24px; height:24px; border-radius:6px; flex-shrink:0;
            background:linear-gradient(135deg,#00f2fe,#0affa1);
            display:flex; align-items:center; justify-content:center;
            margin-right:2px;
          ">
            <span class="material-symbols-outlined" style="font-size:14px; color:#002110;">sports_score</span>
          </div>

          <!-- Tab Buttons -->
          ${tabs}

          <!-- Spacer -->
          <div style="flex:1; min-width:4px;"></div>

          <!-- Room Input -->
          <div style="
            display:flex; align-items:center; gap:4px; flex-shrink:0;
            background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.1);
            border-radius:6px; padding:2px 8px;
            font-family:var(--font-mono,monospace); font-size:10px;
          ">
            <span style="color:#849495; user-select:none;">Room:</span>
            <input
              id="sb-room-input"
              type="text"
              value="${room}"
              onchange="ScoreBoardView.setRoom(this.value)"
              style="
                background:transparent; border:none; outline:none;
                color:#00f2fe; font-weight:700;
                font-family:var(--font-mono,monospace); font-size:10px;
                width:64px;
              "
            >
          </div>

          <!-- Tab Penuh -->
          <a
            id="sb-btn-tabpenuh"
            href="${suiteUrl}"
            target="_blank"
            rel="noopener"
            title="Buka Arena Telemetry OS Suite di tab browser baru"
            style="
              display:inline-flex; align-items:center; gap:3px; flex-shrink:0;
              padding:4px 10px; border-radius:6px; text-decoration:none;
              background:#00f2fe; color:#001a1b; font-weight:800; font-size:10.5px;
            "
          >
            <span class="material-symbols-outlined" style="font-size:12px;">open_in_new</span>
            Tab Penuh
          </a>

          <!-- Katalog -->
          <a
            id="sb-btn-katalog"
            href="/scoreboard/"
            target="_blank"
            rel="noopener"
            title="Buka katalog 87 layar di tab baru"
            style="
              display:inline-flex; align-items:center; gap:3px; flex-shrink:0;
              padding:4px 10px; border-radius:6px; text-decoration:none;
              background:rgba(255,255,255,0.06); color:#dfe2eb;
              font-weight:600; font-size:10.5px;
              border:1px solid rgba(255,255,255,0.1);
            "
          >
            <span class="material-symbols-outlined" style="font-size:12px;">grid_view</span>
            Katalog
          </a>
        </div>

        <!-- ═══ CONTENT AREA (fills all remaining height) ═══ -->
        <div style="
          flex:1; min-height:0; overflow:hidden;
          display:flex; flex-direction:column; position:relative;
        ">
          ${this._renderContent(room, suiteUrl)}
        </div>

      </div>
    `;
  },

  // ── TAB CONTENT ──────────────────────────────────────────────────────────────
  _renderContent(room, suiteUrl) {
    const t = this.activeTab;

    // ─── SUITE UTAMA ──────────────────────────────────────────────────────────
    if (t === 'suite') {
      return `
        <iframe
          id="sb-iframe-suite"
          src="${suiteUrl}"
          style="flex:1; width:100%; height:100%; border:none; display:block; background:#0a0e14;"
          title="Arena Telemetry OS — Master Suite"
          allow="autoplay; fullscreen; clipboard-write"
          loading="eager"
        ></iframe>
      `;
    }

    // ─── SEPAK BOLA ───────────────────────────────────────────────────────────
    if (t === 'football') {
      const base = '/scoreboard/';
      const screens = [
        { id:'B1', label:"Wasit 90'",    path:'football_suite_referee_desk_match_controller_90_layar_b1',                  color:'#0affa1' },
        { id:'B2', label:'Jumbotron 4K', path:'football_suite_jumbotron_stadium_screen_4k_fullscreen_output_layar_b2',     color:'#ffd000' },
        { id:'B3', label:'OBS Scorebug', path:'football_suite_obs_live_broadcast_scorebug_lower_third_layar_b3',           color:'#f472b6' },
        { id:'B4', label:'Bracket',      path:'football_suite_knockout_bracket_tree_16_besar_matrix_hub_layar_b4',        color:'#a78bfa' },
      ];

      const switchBtns = screens.map((s, i) => `
        <button
          id="sb-football-btn-${s.id.toLowerCase()}"
          onclick="document.getElementById('sb-iframe-football').src='${base}${s.path}/code.html?room=football-01'"
          style="
            padding:3px 10px; border-radius:5px; font-size:10px; font-weight:700;
            cursor:pointer; white-space:nowrap; flex-shrink:0;
            background:rgba(255,255,255,${i===0?'0.1':'0.04'});
            color:${s.color};
            border:1px solid ${s.color}${i===0?'99':'33'};
          "
        >
          ${s.id}: ${s.label}
        </button>
      `).join('');

      const openBtns = screens.map(s => `
        <a
          href="${base}${s.path}/code.html?room=football-01"
          target="_blank" rel="noopener"
          title="${s.label} — Tab Baru"
          style="
            padding:3px 7px; border-radius:5px; font-size:9px; text-decoration:none;
            background:rgba(255,255,255,0.04); color:#849495;
            border:1px solid rgba(255,255,255,0.1); flex-shrink:0;
          "
        >↗</a>
      `).join('');

      return `
        <div style="display:flex; flex-direction:column; height:100%; overflow:hidden;">
          <!-- Football sub-tab strip (36px) -->
          <div style="
            display:flex; align-items:center; gap:5px; flex-wrap:nowrap;
            padding:0 12px; height:36px; min-height:36px; flex-shrink:0;
            background:#10141a; border-bottom:1px solid rgba(255,255,255,0.06);
            overflow-x:auto;
          ">
            ${switchBtns}
            <div style="flex:1; min-width:4px;"></div>
            ${openBtns}
          </div>
          <!-- Football iframe -->
          <iframe
            id="sb-iframe-football"
            src="${base}football_suite_referee_desk_match_controller_90_layar_b1/code.html?room=football-01"
            style="flex:1; width:100%; height:100%; border:none; display:block; background:#0a0e14;"
            title="Football Suite B1 — Wasit Controller"
            allow="autoplay; fullscreen"
            loading="eager"
          ></iframe>
        </div>
      `;
    }

    // ─── KATALOG 87 LAYAR ─────────────────────────────────────────────────────
    if (t === 'catalog') {
      return `
        <iframe
          id="sb-iframe-catalog"
          src="/scoreboard/"
          style="flex:1; width:100%; height:100%; border:none; display:block; background:#0a0e14;"
          title="Scoreboard Hub — 87 Layar Catalog"
          allow="autoplay; fullscreen"
          loading="eager"
        ></iframe>
      `;
    }

    // ─── OUTPUT LINKS ─────────────────────────────────────────────────────────
    if (t === 'links') {
      const origin = window.location.origin;
      const base = `${origin}/scoreboard/arena_telemetry_os_real_time_web_scoreboard_broadcast_suite/code.html`;
      const views = [
        { view:'controller', title:'Wasit / Controller Desk', desc:'Panel kontrol resmi. Ubah skor, timer, kartu & sanksi.', role:'REFEREE', color:'#00f2fe', icon:'sports' },
        { view:'jumbotron',  title:'Jumbotron Stadium 4K',   desc:'Tampilan layar raksasa stadion. Zero-scroll, view-only.', role:'VIEWER', color:'#ffd000', icon:'tv' },
        { view:'obs&bg=chroma', title:'OBS Broadcast Overlay', desc:'Scorebug & lower-third untuk vMix/OBS. Latar chroma hijau.', role:'VIEWER', color:'#f472b6', icon:'videocam' },
        { view:'bracket',    title:'Bracket Publik',          desc:'Bagan gugur publik interaktif, lihat skor live tanpa edit.', role:'VIEWER', color:'#a78bfa', icon:'account_tree' },
      ];

      const footballScreens = [
        { label:"B1: Wasit 90'",    path:'football_suite_referee_desk_match_controller_90_layar_b1',              color:'#0affa1' },
        { label:'B2: Jumbotron 4K', path:'football_suite_jumbotron_stadium_screen_4k_fullscreen_output_layar_b2', color:'#ffd000' },
        { label:'B3: OBS Scorebug', path:'football_suite_obs_live_broadcast_scorebug_lower_third_layar_b3',       color:'#f472b6' },
        { label:'B4: Bracket 16 Besar', path:'football_suite_knockout_bracket_tree_16_besar_matrix_hub_layar_b4', color:'#a78bfa' },
      ];

      const linkCards = views.map((l, i) => {
        const url = `${base}?room=${room}&view=${l.view}`;
        return `
          <div style="
            background:#10141a; border:1px solid rgba(255,255,255,0.09);
            border-radius:10px; padding:14px;
            display:flex; flex-direction:column; gap:9px;
          ">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <div style="display:flex; align-items:center; gap:6px;">
                <div style="width:28px; height:28px; border-radius:6px; background:${l.color}18; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                  <span class="material-symbols-outlined" style="font-size:14px; color:${l.color};">${l.icon}</span>
                </div>
                <span style="font-size:12px; font-weight:700; color:#fff;">${l.title}</span>
              </div>
              <span style="font-size:8px; font-weight:800; padding:2px 6px; border-radius:3px; ${l.role==='REFEREE'?`background:${l.color};color:#001a1b;`:'background:#262a31;color:#849495;'}">${l.role}</span>
            </div>
            <p style="font-size:10.5px; color:#849495; margin:0; line-height:1.4;">${l.desc}</p>
            <div style="background:#0a0e14; padding:6px 8px; border-radius:5px; font-family:var(--font-mono,monospace); font-size:8.5px; color:#54ffaa; word-break:break-all; border:1px solid rgba(255,255,255,0.05);">${url}</div>
            <div style="display:flex; gap:6px;">
              <a
                id="sb-link-open-${i}"
                href="${url}"
                target="_blank"
                rel="noopener"
                style="flex:1; padding:6px 0; background:${l.color}; color:#001a1b; font-weight:800; font-size:10px; border-radius:6px; text-align:center; text-decoration:none; display:block;"
              >Buka Layar</a>
              <button
                id="sb-link-copy-${i}"
                onclick="navigator.clipboard.writeText('${url}').then(()=>{this.textContent='✓ Disalin';setTimeout(()=>this.textContent='Salin',1800)}).catch(()=>alert('Tidak bisa menyalin'))"
                style="padding:6px 11px; background:rgba(255,255,255,0.06); color:#dfe2eb; border:1px solid rgba(255,255,255,0.1); border-radius:6px; font-size:10px; font-weight:700; cursor:pointer;"
              >Salin</button>
            </div>
          </div>
        `;
      }).join('');

      const footballBtns = footballScreens.map((b, i) => `
        <a
          id="sb-football-link-${i}"
          href="/scoreboard/${b.path}/code.html?room=football-01"
          target="_blank"
          rel="noopener"
          style="
            padding:7px 10px; border-radius:6px; font-size:10px; font-weight:700;
            color:${b.color}; text-decoration:none;
            background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.09);
            display:flex; align-items:center; justify-content:space-between;
          "
        >
          ${b.label}
          <span class="material-symbols-outlined" style="font-size:11px;">open_in_new</span>
        </a>
      `).join('');

      return `
        <div style="height:100%; overflow-y:auto; padding:16px 20px;">
          <div style="max-width:1100px; margin:0 auto;">

            <div style="display:flex; align-items:center; gap:7px; margin-bottom:4px;">
              <span class="material-symbols-outlined" style="font-size:15px; color:#f472b6;">share</span>
              <h3 style="font-size:13.5px; font-weight:800; color:#f472b6; margin:0;">4 OUTPUT LINKS — ROOM: #${room}</h3>
            </div>
            <p style="font-size:11px; color:#849495; margin:0 0 14px;">
              Bagikan link ke perangkat terpisah. State sinkron real-time via WebSocket (PRD v1.1).
            </p>

            <!-- 4-column link cards -->
            <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:10px; margin-bottom:16px;">
              ${linkCards}
            </div>

            <!-- Football Suite B1–B4 -->
            <div style="padding:12px; background:#10141a; border:1px solid rgba(10,255,161,0.2); border-radius:10px;">
              <div style="font-size:11px; font-weight:800; color:#0affa1; margin-bottom:9px; display:flex; align-items:center; gap:5px;">
                <span class="material-symbols-outlined" style="font-size:13px;">sports_soccer</span>
                SEPAK BOLA SUITE (B1–B4) — ROOM: football-01
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(185px,1fr)); gap:6px;">
                ${footballBtns}
              </div>
            </div>

          </div>
        </div>
      `;
    }

    return '';
  }
};
