// View: 5. Stage Timer (Studio OS Professional Broadcast Suite)
// Authentic 3-Column Layout: Dashboard Preview, Agenda Sequence Timers, Flash Prompter Messages

if (typeof window.Toast === 'undefined') {
  window.Toast = {
    show: function(msg, type) { console.log('[Toast]', msg, type); }
  };
}


// Immediate auto-purge of any legacy dummy rooms from localStorage
(function purgeLegacyDummyRooms() {
  try {
    const key = 'mose_stagetimer_rooms_v2';
    const stored = localStorage.getItem(key);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter(r => {
          if (!r || !r.id) return false;
          const id = String(r.id).toUpperCase();
          if (id === '4RXTFZRH' || id === 'TECH-2026' || id === 'PRESS-CONF') return false;
          const t = String(r.title || '').toLowerCase();
          if (t.includes('pra todays') || t.includes('ppkpt') || t.includes('global tech summit') || t.includes('media press conference')) return false;
          return true;
        });
        localStorage.setItem(key, JSON.stringify(cleaned));
      }
    }
  } catch(e) {}
})();

window.StageTimerView = {
  activeView: 'cockpit',
  roomTitle: 'Room 1',
  isEditingRoomTitle: false,
  dashboardFilter: 'all',
  dashboardSearch: '',
  activeAgendaIndex: 0,
  remainingSeconds: 0,
  totalSeconds: 0,
  isRunning: false,
  timerInterval: null,
  isOvertime: false,
  isFlashing: false,
  isBlackout: false,
  previewMode: 'viewer', // 'viewer' (default Live Output Preview), 'moderator', 'agenda'
  moderatorLayoutMode: 'cue', // 'cue' (Default Cue Monitor matching Image 1) or 'messages' (Stage & Messages panel)
  
  // Selection States (media_1789488710327.png & media_1789488755469.png)
  isAgendaSelectMode: false,
  selectedAgendaIds: [],
  isMessagesSelectMode: false,
  selectedMessageIds: [],

  // Live Connections (media_1789488400191.png)
  liveConnectionsCount: 1,
  maxLiveConnections: 10,
  remoteClients: [],
  _syncInitialized: false,

  // Room & API v1
  roomId: 'ROOM-1',
  roomTitle: 'Room 1',
  apiKey: '',
  roomSettings: {
    timezone: 'Asia/Jakarta',
    timeOfDay: 'Auto (with seconds)',
    countdownFormat: '41:30:59 (hhh:mm:ss)',
    overtimeBehavior: 'Continue counting past 0:00',
    overtimePrefix: 'Plus (+0:01)'
  },
  roomLogs: [],

  // Full Screen Message on Viewer Screen
  isFullMessageOnViewer: false,
  fullMessageText: '',
  fullMessageStyle: 'danger',
  fullMessageActiveIndex: null,

  // Active Flash Message Ticker State
  flashMessage: {
    text: '',
    visible: false,
    style: 'info'
  },

  // Prompter Messages List (Right Column)
  prompterMessages: [],

  // Studio OS Messages List
  messagesList: [],

  // Studio OS Agenda Timers List (Middle Column)
  agendaList: [],

  // ── RENDER ROUTER ────────────────────────────────────────────────────────
  render() {
    this.startLocalTicker();
    this.initLiveConnectionsSync();
    this.injectTimerCardCSS();
    this.initClickOutsideListener();

    const pathMatch = window.location.pathname.match(/^\/r\/([^\/]+)(?:\/([^\/]+))?/);
    const pathRoomId = pathMatch ? pathMatch[1] : null;
    const pathMode = pathMatch ? (pathMatch[2] ? pathMatch[2].toLowerCase() : 'viewer') : null;

    const urlParams = new URLSearchParams(window.location.search);
    let hashParams = new URLSearchParams();
    if (window.location.hash && window.location.hash.includes('?')) {
      hashParams = new URLSearchParams(window.location.hash.split('?')[1]);
    }
    const reqMode = urlParams.get('mode') || hashParams.get('mode') || pathMode;
    const queryRoomId = urlParams.get('room_id') || hashParams.get('room_id') || pathRoomId;

    if (queryRoomId) {
      this.roomId = queryRoomId;
    }

    // Explicit Mode Routing
    if (reqMode === 'dashboard' || (this.activeView === 'dashboard' && reqMode !== 'controller' && reqMode !== 'cockpit')) {
      this.activeView = 'dashboard';
      return this.renderDashboard();
    } else if (reqMode === 'speaker' || reqMode === 'viewer' || this.activeView === 'speaker' || this.activeView === 'viewer') {
      return this.renderSpeakerDisplay();
    } else if (reqMode === 'agenda' || this.activeView === 'agenda') {
      return this.renderAgendaView();
    } else if (reqMode === 'moderator' || this.activeView === 'moderator') {
      return this.renderModeratorView();
    } else if (reqMode === 'obs' || this.activeView === 'obs') {
      return this.renderObsOverlay();
    } else if (reqMode === 'operator' || this.activeView === 'operator') {
      return this.renderOperatorDisplay();
    } else {
      this.activeView = 'cockpit';
    }

    // If explicit room_id in URL, load that room
    if (queryRoomId && this.roomId !== queryRoomId) {
      const rooms = this.getRooms();
      const r = rooms.find(item => item.id === queryRoomId);
      if (r) {
        this.roomId = r.id;
        this.roomTitle = r.title;
        this.agendaList = (Array.isArray(r.agendaList) && r.agendaList.length > 0)
          ? JSON.parse(JSON.stringify(r.agendaList))
          : [];
        this.messagesList = JSON.parse(JSON.stringify(r.messagesList || []));
      } else {
        this.roomId = queryRoomId;
      }
      this.activeView = 'cockpit';
    }

    if (!Array.isArray(this.agendaList)) {
      this.agendaList = [];
    }
    if (this.agendaList.length === 0) {
      this.activeAgendaIndex = 0;
      this.remainingSeconds = 0;
      this.totalSeconds = 0;
    } else {
      if (this.activeAgendaIndex >= this.agendaList.length || this.activeAgendaIndex < 0) {
        this.activeAgendaIndex = 0;
      }
      if (typeof this.remainingSeconds !== 'number' || isNaN(this.remainingSeconds)) {
        this.remainingSeconds = (this.agendaList[0] && this.agendaList[0].durationSec) || 0;
        this.totalSeconds = this.remainingSeconds;
      }
    }

    // Sanitize any legacy dummy text in messagesList
    if (this.messagesList && Array.isArray(this.messagesList)) {
      this.messagesList.forEach(m => {
        if (m.text === 'New message...' || m.text === 'Enter message ...' || m.text === 'New message' || m.text === 'Enter message...') {
          m.text = '';
        }
      });
    }

    return `
      <div style="background:#08090d; min-height:100vh; color:#ffffff; font-family:var(--font-sans); padding:16px 20px; box-sizing:border-box;">
        
        <!-- TOP HEADER BAR (Matching User Controller Screenshot) -->
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; border-bottom:1px solid #1a1d26; padding-bottom:10px; flex-wrap:wrap; gap:12px;">
          ${this.isEditingRoomTitle ? `
            <!-- Editing Mode: Full-width input with Save and Cancel buttons (Matching Image 2) -->
            <div style="flex:1; display:flex; align-items:center; gap:8px; min-width:280px; margin-right:8px;">
              <input id="st-room-title-input" type="text"
                value="${(this.roomTitle || 'Room 1').replace(/"/g, '&quot;')}"
                onkeydown="if(event.key==='Enter') StageTimerView.saveRoomTitle(); if(event.key==='Escape') StageTimerView.cancelEditingRoomTitle();"
                style="flex:1; background:#0b0d13; border:1.5px solid #3b82f6; border-radius:4px; color:#ffffff; font-size:14px; font-weight:700; padding:6px 12px; outline:none; box-shadow:0 0 0 2px rgba(59,130,246,0.25);"
              >
              <button onclick="StageTimerView.saveRoomTitle()" style="background:#059669; border:none; color:#ffffff; font-size:12px; font-weight:700; padding:6px 14px; border-radius:4px; cursor:pointer; transition:background 0.15s;" onmouseover="this.style.background='#10b981'" onmouseout="this.style.background='#059669'">
                Save
              </button>
              <button onclick="StageTimerView.cancelEditingRoomTitle()" style="background:none; border:none; color:#94a3b8; cursor:pointer; display:flex; align-items:center; justify-content:center; padding:2px;" title="Batal" onmouseover="this.style.color='#ef4444'" onmouseout="this.style.color='#94a3b8'">
                <span class="material-symbols-outlined" style="font-size:18px;">cancel</span>
              </button>
            </div>
          ` : `
            <!-- Left: Title with dashed underline -->
            <div style="display:flex; align-items:center; gap:8px;">
              <h1 onclick="StageTimerView.startEditingRoomTitle()"
                  title="Klik untuk mengubah judul acara"
                  style="font-family:var(--font-display); font-size:22px; font-weight:900; color:#ffffff; margin:0; letter-spacing:0.02em; border-bottom:2px dashed rgba(255,255,255,0.7); cursor:pointer; padding-bottom:2px; transition:all 0.15s;"
                  onmouseover="this.style.borderBottomColor='#38bdf8'; this.style.color='#38bdf8';"
                  onmouseout="this.style.borderBottomColor='rgba(255,255,255,0.7)'; this.style.color='#ffffff';">
                ${this.roomTitle || 'Room 1'}
              </h1>
            </div>
          `}

          <!-- Top Right Controls (Room ▾ and Avatar ▾ with authentic menus) -->
          <div style="display:flex; align-items:center; gap:8px; position:relative;">
            
            <!-- Stagetimer Dashboard Rooms Button -->
            <button onclick="StageTimerView.openDashboard()"
                    id="st-dashboard-rooms-btn"
                    class="btn btn-secondary btn-sm"
                    title="Buka Dashboard Proyek & Daftar Room Stagetimer"
                    style="background:#161922; border:1px solid #ec4899; color:#ec4899; font-size:12px; font-weight:700; padding:6px 14px; display:flex; align-items:center; gap:6px; cursor:pointer; border-radius:6px; transition:all 0.18s ease; box-shadow:0 2px 8px rgba(236,72,153,0.25);"
                    onmouseover="this.style.background='rgba(236,72,153,0.15)';"
                    onmouseout="this.style.background='#161922';">
              <span class="material-symbols-outlined" style="font-size:16px; color:#ec4899;">grid_view</span>
              <span>Dashboard Room</span>
            </button>

            ${this.isAccessedFromAccount() ? `
              <!-- Back to Studio OS Dashboard Button (Account Users Only) -->
              <button onclick="StageTimerView.goToStudioDashboard()"
                      id="st-back-dashboard-btn"
                      class="btn btn-secondary btn-sm"
                      title="Kembali ke Dashboard Utama Studio OS"
                      style="background:linear-gradient(180deg, #1e2433 0%, #151923 100%); border:1px solid #334155; color:#ffffff; font-size:12px; font-weight:700; padding:6px 14px; display:flex; align-items:center; gap:6px; cursor:pointer; border-radius:6px; transition:all 0.18s ease; box-shadow:0 2px 6px rgba(0,0,0,0.35);"
                      onmouseover="this.style.background='#273043'; this.style.borderColor='#38bdf8'; this.style.color='#38bdf8';"
                      onmouseout="this.style.background='linear-gradient(180deg, #1e2433 0%, #151923 100%)'; this.style.borderColor='#334155'; this.style.color='#ffffff';">
                <span class="material-symbols-outlined" style="font-size:16px; color:#38bdf8;">arrow_back</span>
                <span>← Studio OS</span>
              </button>
            ` : ''}

            <!-- Hidden Import File Input -->
            <input type="file" id="st-import-file-input" style="display:none;" onchange="StageTimerView.handleImportFile(event)">

            <!-- Room Dropdown Button (Screenshots 2 & 5) -->
            <div style="position:relative;" id="st-room-menu-wrapper">
              <button id="st-room-menu-btn" onclick="StageTimerView.toggleRoomDropdown(event)" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#ffffff; font-size:12px; font-weight:700; padding:6px 12px; display:flex; align-items:center; gap:6px; cursor:pointer;">
                <span>Room</span>
                <span class="material-symbols-outlined" style="font-size:16px;">arrow_drop_down</span>
              </button>

              <!-- Room Dropdown Menu (Screenshot 2 & 5) -->
              <div id="st-room-dropdown-menu" style="display:none; position:absolute; right:0; top:calc(100% + 6px); background:#161922; border:1px solid #282c3d; border-radius:8px; width:220px; box-shadow:0 16px 40px rgba(0,0,0,0.85); z-index:10000; overflow:visible; font-family:var(--font-sans); padding:4px 0;">
                
                <div onclick="StageTimerView.openDashboard()" style="display:flex; align-items:center; gap:10px; padding:8px 14px; font-size:12px; font-weight:700; color:#ec4899; cursor:pointer; border-bottom:1px solid #24283b; margin-bottom:4px;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  <span class="material-symbols-outlined" style="font-size:16px; color:#ec4899;">grid_view</span>
                  <span>Dashboard / Daftar Room</span>
                </div>

                ${this.isAccessedFromAccount() ? `
                  <div onclick="StageTimerView.goToStudioDashboard()" style="display:flex; align-items:center; gap:10px; padding:8px 14px; font-size:12px; font-weight:700; color:#f8fafc; cursor:pointer; border-bottom:1px solid #24283b; margin-bottom:4px;" onmouseover="this.style.background='#1f2433'; this.style.color='#38bdf8';" onmouseout="this.style.background='transparent'; this.style.color='#f8fafc';">
                    <span class="material-symbols-outlined" style="font-size:16px; color:#38bdf8;">arrow_back</span>
                    <span>← Kembali ke Studio OS</span>
                  </div>
                ` : ''}

                <div onclick="StageTimerView.openCustomizeOutputModal('Viewer')" style="display:flex; align-items:center; gap:10px; padding:8px 14px; font-size:12px; font-weight:700; color:#38bdf8; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  <span class="material-symbols-outlined" style="font-size:16px; color:#38bdf8;">dashboard_customize</span>
                  <span>Customize Output</span>
                </div>

                <div onclick="StageTimerView.openRoomSettingsModal()" style="display:flex; align-items:center; gap:10px; padding:8px 14px; font-size:12px; font-weight:600; color:#e2e8f0; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  <span class="material-symbols-outlined" style="font-size:16px; color:#94a3b8;">settings</span>
                  <span>Settings</span>
                </div>

                <div onclick="StageTimerView.openApiModal()" style="display:flex; align-items:center; gap:10px; padding:8px 14px; font-size:12px; font-weight:600; color:#e2e8f0; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  <span class="material-symbols-outlined" style="font-size:16px; color:#94a3b8;">power</span>
                  <span>API</span>
                </div>

                <div onclick="StageTimerView.openShareLinksModal()" style="display:flex; align-items:center; gap:10px; padding:8px 14px; font-size:12px; font-weight:600; color:#e2e8f0; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  <span class="material-symbols-outlined" style="font-size:16px; color:#94a3b8;">desktop_windows</span>
                  <span>Output Links</span>
                </div>

                <div onclick="StageTimerView.openLiveConnectionsModal()" style="display:flex; align-items:center; gap:10px; padding:8px 14px; font-size:12px; font-weight:600; color:#e2e8f0; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  <span class="material-symbols-outlined" style="font-size:16px; color:#94a3b8;">hub</span>
                  <span>Live Connections</span>
                </div>

                <div style="height:1px; background:#24283b; margin:4px 0;"></div>

                <!-- Import Submenu Item (Screenshot 5) -->
                <div style="position:relative; display:flex; justify-content:space-between; align-items:center; padding:8px 14px; font-size:12px; font-weight:600; color:#e2e8f0; cursor:pointer;" onmouseenter="StageTimerView.showSubmenu('import')" onmouseleave="StageTimerView.hideSubmenu('import')">
                  <div style="display:flex; align-items:center; gap:10px;">
                    <span class="material-symbols-outlined" style="font-size:16px; color:#94a3b8;">cloud_upload</span>
                    <span>Import</span>
                  </div>
                  <span class="material-symbols-outlined" style="font-size:14px; color:#64748b;">chevron_right</span>

                  <!-- Submenu Container -->
                  <div id="st-submenu-import" style="display:none; position:absolute; right:100%; top:0; background:#161922; border:1px solid #282c3d; border-radius:8px; width:220px; box-shadow:0 16px 40px rgba(0,0,0,0.85); padding:4px 0; z-index:10001;">
                    <div onclick="StageTimerView.triggerImportFile('csv')" style="padding:8px 14px; font-size:12px; color:#e2e8f0; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                      CSV (Timers)
                    </div>
                    <div onclick="StageTimerView.triggerImportFile('excel')" style="padding:8px 14px; font-size:12px; color:#e2e8f0; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                      Excel (.xlsx / .csv)
                    </div>
                    <div onclick="StageTimerView.triggerImportFile('json')" style="padding:8px 14px; font-size:12px; color:#e2e8f0; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                      JSON
                    </div>
                    <div style="height:1px; background:#24283b; margin:4px 0;"></div>
                    <div onclick="StageTimerView.downloadExcelTemplate('xlsx')" style="display:flex; align-items:center; gap:6px; padding:8px 14px; font-size:12px; color:#38bdf8; font-weight:700; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                      <span class="material-symbols-outlined" style="font-size:15px;">download</span>
                      <span>Download Excel Template</span>
                    </div>
                    <div onclick="StageTimerView.downloadExcelTemplate('csv')" style="display:flex; align-items:center; gap:6px; padding:8px 14px; font-size:12px; color:#38bdf8; font-weight:700; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                      <span class="material-symbols-outlined" style="font-size:15px;">download</span>
                      <span>Download CSV Template</span>
                    </div>
                  </div>
                </div>

                <!-- Export Submenu Item -->
                <div style="position:relative; display:flex; justify-content:space-between; align-items:center; padding:8px 14px; font-size:12px; font-weight:600; color:#e2e8f0; cursor:pointer;" onmouseenter="StageTimerView.showSubmenu('export')" onmouseleave="StageTimerView.hideSubmenu('export')">
                  <div style="display:flex; align-items:center; gap:10px;">
                    <span class="material-symbols-outlined" style="font-size:16px; color:#94a3b8;">download</span>
                    <span>Export</span>
                  </div>
                  <span class="material-symbols-outlined" style="font-size:14px; color:#64748b;">chevron_right</span>

                  <!-- Submenu Container -->
                  <div id="st-submenu-export" style="display:none; position:absolute; right:100%; top:0; background:#161922; border:1px solid #282c3d; border-radius:8px; width:180px; box-shadow:0 16px 40px rgba(0,0,0,0.85); padding:4px 0; z-index:10001;">
                    <div onclick="StageTimerView.exportTimersCsv()" style="padding:8px 14px; font-size:12px; color:#e2e8f0; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                      CSV (Timers)
                    </div>
                    <div onclick="StageTimerView.exportMessagesCsv()" style="padding:8px 14px; font-size:12px; color:#e2e8f0; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                      CSV (Messages)
                    </div>
                    <div onclick="StageTimerView.exportTimersExcel()" style="padding:8px 14px; font-size:12px; color:#e2e8f0; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                      Excel (.xlsx)
                    </div>
                    <div onclick="StageTimerView.exportTimersJson()" style="padding:8px 14px; font-size:12px; color:#e2e8f0; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                      JSON
                    </div>
                  </div>
                </div>

                <div style="height:1px; background:#24283b; margin:4px 0;"></div>

                <div onclick="StageTimerView.openLogsModal()" style="display:flex; align-items:center; gap:10px; padding:8px 14px; font-size:12px; font-weight:600; color:#e2e8f0; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  <span style="font-family:var(--font-mono); font-size:12px; color:#94a3b8; font-weight:800; width:16px;">&gt;_</span>
                  <span>Logs</span>
                </div>

                <div onclick="StageTimerView.openShortcutsModal()" style="display:flex; align-items:center; gap:10px; padding:8px 14px; font-size:12px; font-weight:600; color:#e2e8f0; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  <span class="material-symbols-outlined" style="font-size:16px; color:#94a3b8;">keyboard</span>
                  <span>Shortcuts</span>
                </div>

                <div onclick="StageTimerView.openApiDocs()" style="display:flex; align-items:center; gap:10px; padding:8px 14px; font-size:12px; font-weight:600; color:#e2e8f0; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  <span class="material-symbols-outlined" style="font-size:16px; color:#94a3b8;">open_in_new</span>
                  <span>Documentation</span>
                </div>

                <div style="height:1px; background:#24283b; margin:4px 0;"></div>

                <div style="display:flex; align-items:center; gap:10px; padding:8px 14px; font-size:12px; font-weight:700; color:#94a3b8;">
                  <span style="font-size:14px;">🌓</span>
                  <span>Free</span>
                </div>

              </div>
            </div>

            <!-- Avatar Dropdown Button (Screenshot 1) -->
            <div style="position:relative;" id="st-avatar-menu-wrapper">
              <button id="st-avatar-menu-btn" onclick="StageTimerView.toggleAvatarDropdown(event)" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; border-radius:6px; padding:4px 8px; display:flex; align-items:center; gap:6px; cursor:pointer;">
                <div style="width:22px; height:22px; border-radius:50%; background:linear-gradient(135deg, #2563eb, #1d4ed8); color:#ffffff; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:10px; border:1px solid #3b82f6;">
                  ST
                </div>
                <span class="material-symbols-outlined" style="font-size:16px; color:#888899;">arrow_drop_down</span>
              </button>

              <!-- Operator Quick Menu (Independent Stagetimer Options) -->
              <div id="st-avatar-dropdown-menu" style="display:none; position:absolute; right:0; top:calc(100% + 6px); background:#161922; border:1px solid #282c3d; border-radius:8px; width:200px; box-shadow:0 16px 40px rgba(0,0,0,0.85); z-index:10000; overflow:hidden; font-family:var(--font-sans); padding:4px 0;">
                ${this.isAccessedFromAccount() ? `
                  <div onclick="StageTimerView.goToStudioDashboard()" style="display:flex; align-items:center; gap:8px; padding:8px 14px; font-size:12px; color:#38bdf8; font-weight:700; cursor:pointer; border-bottom:1px solid #24283b;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                    <span class="material-symbols-outlined" style="font-size:16px; color:#38bdf8;">arrow_back</span>
                    <span>Studio OS Dashboard</span>
                  </div>
                ` : ''}
                <div onclick="StageTimerView.setView('dashboard')" style="padding:8px 14px; font-size:12px; color:#e2e8f0; font-weight:600; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  Project Rooms Hub
                </div>
                <div onclick="StageTimerView.openShareLinksModal()" style="padding:8px 14px; font-size:12px; color:#e2e8f0; font-weight:600; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  Share Output Links
                </div>
                <div onclick="StageTimerView.openLiveConnectionsModal()" style="padding:8px 14px; font-size:12px; color:#e2e8f0; font-weight:600; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  Live Connected Clients
                </div>
                <div onclick="StageTimerView.openShortcutsModal()" style="padding:8px 14px; font-size:12px; color:#e2e8f0; font-weight:600; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  Keyboard Shortcuts
                </div>
                <div onclick="StageTimerView.toggleFullscreen()" style="padding:8px 14px; font-size:12px; color:#38bdf8; font-weight:700; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  Layar Penuh (Fullscreen)
                </div>
              </div>
            </div>

          </div>
        </div>

        ${this.renderActiveView()}
      </div>
    `;
  },

  setView(v) {
    this.activeView = v;
    App.render();
  },

  renderActiveView() {
    if (this.activeView === 'cockpit') return this.renderCockpit();
    if (this.activeView === 'speaker' || this.activeView === 'viewer') return this.renderSpeakerDisplay();
    if (this.activeView === 'agenda') return this.renderAgendaView();
    if (this.activeView === 'moderator') return this.renderModeratorView();
    if (this.activeView === 'obs') return this.renderObsOverlay();
    if (this.activeView === 'operator') return this.renderOperatorDisplay();
    return this.renderCockpit();
  },

  // -------------------------------------------------------------------------
  // OPERATOR TOUCH INTERFACE (AUTHENTIC 1:1 TO REFERENCE SCREENSHOT)
  // -------------------------------------------------------------------------
  operatorKeypadBuffer: '',
  operatorAppearanceMode: 'countdown',
  operatorSelectedDeck: 'current',

  setOperatorAppearance(mode) {
    this.operatorAppearanceMode = mode;
    App.render();
  },

  getOperatorDisplayDigits(totalSec = 2700) {
    const mode = this.operatorAppearanceMode || 'countdown';
    const elapsed = Math.max(0, totalSec - this.remainingSeconds);
    const now = new Date();
    let h = now.getHours();
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    const tod = `${h}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    
    if (mode === 'countup') {
      return this.formatTime(elapsed);
    } else if (mode === 'tod') {
      return tod;
    } else if (mode === 'countdown_tod') {
      return `${this.formatTime(this.remainingSeconds)} <span style="font-size:16px; color:#94a3b8; margin-left:6px;">${tod}</span>`;
    } else if (mode === 'countup_tod') {
      return `${this.formatTime(elapsed)} <span style="font-size:16px; color:#94a3b8; margin-left:6px;">${tod}</span>`;
    } else if (mode === 'hidden') {
      return '--:--';
    } else {
      return this.formatTime(this.remainingSeconds);
    }
  },

  operatorKeypadPress(digit) {
    if (digit === 'C') {
      this.operatorKeypadBuffer = '';
    } else if (digit === 'Apply') {
      if (this.operatorKeypadBuffer) {
        const raw = this.operatorKeypadBuffer.padStart(6, '0');
        const hh = parseInt(raw.substring(0, 2), 10) || 0;
        const mm = parseInt(raw.substring(2, 4), 10) || 0;
        const ss = parseInt(raw.substring(4, 6), 10) || 0;
        const total = (hh * 3600) + (mm * 60) + ss;
        if (total > 0) {
          this.remainingSeconds = total;
          this.totalSeconds = total;
          if (this.agendaList[this.activeAgendaIndex]) {
            this.agendaList[this.activeAgendaIndex].durationSec = total;
            this.agendaList[this.activeAgendaIndex].cueTime = this.formatTime(total);
          }
          Toast.show(`Timer diatur ke: ${this.formatTime(total)}`, 'success');
          this.broadcastTimerState();
          App.render();
        }
        this.operatorKeypadBuffer = '';
      }
    } else {
      if (this.operatorKeypadBuffer.length < 6) {
        this.operatorKeypadBuffer += digit;
      }
    }
    const display = document.getElementById('operator-setto-display');
    if (display) {
      display.innerText = this.getOperatorSetToFormatted();
    }
  },

  getOperatorSetToFormatted() {
    const raw = (this.operatorKeypadBuffer || '').padStart(6, '0');
    const hh = raw.substring(0, 2);
    const mm = raw.substring(2, 4);
    const ss = raw.substring(4, 6);
    return `${hh}:${mm}:${ss}`;
  },

  operatorGetBufferSeconds(defaultSec = 60) {
    if (!this.operatorKeypadBuffer) return defaultSec;
    const raw = this.operatorKeypadBuffer.padStart(6, '0');
    const hh = parseInt(raw.substring(0, 2), 10) || 0;
    const mm = parseInt(raw.substring(2, 4), 10) || 0;
    const ss = parseInt(raw.substring(4, 6), 10) || 0;
    const total = (hh * 3600) + (mm * 60) + ss;
    return total > 0 ? total : defaultSec;
  },

  operatorJump(direction) {
    const sec = this.operatorGetBufferSeconds(60);
    this.operatorKeypadBuffer = '';
    const display = document.getElementById('operator-setto-display');
    if (display) display.innerText = '00:00:00';
    if (direction < 0) {
      this.remainingSeconds = Math.max(0, this.remainingSeconds - sec);
      Toast.show(`Jump mundur ${this.formatTime(sec)}`, 'info');
    } else {
      this.remainingSeconds = this.remainingSeconds + sec;
      Toast.show(`Jump maju ${this.formatTime(sec)}`, 'info');
    }
    this.broadcastTimerState();
    App.render();
  },

  operatorAddSubtract(sign) {
    const sec = this.operatorGetBufferSeconds(60);
    this.operatorKeypadBuffer = '';
    const display = document.getElementById('operator-setto-display');
    if (display) display.innerText = '00:00:00';
    if (sign < 0) {
      this.totalSeconds = Math.max(1, this.totalSeconds - sec);
      this.remainingSeconds = Math.max(0, this.remainingSeconds - sec);
      if (this.agendaList[this.activeAgendaIndex]) {
        this.agendaList[this.activeAgendaIndex].durationSec = this.totalSeconds;
        this.agendaList[this.activeAgendaIndex].cueTime = this.formatTime(this.totalSeconds);
      }
      Toast.show(`Durasi dikurangi ${this.formatTime(sec)}`, 'warning');
    } else {
      this.totalSeconds += sec;
      this.remainingSeconds += sec;
      if (this.agendaList[this.activeAgendaIndex]) {
        this.agendaList[this.activeAgendaIndex].durationSec = this.totalSeconds;
        this.agendaList[this.activeAgendaIndex].cueTime = this.formatTime(this.totalSeconds);
      }
      Toast.show(`Durasi ditambah ${this.formatTime(sec)}`, 'success');
    }
    this.broadcastTimerState();
    App.render();
  },

  renderOperatorDisplay() {
    const prevAgenda = this.activeAgendaIndex > 0 ? this.agendaList[this.activeAgendaIndex - 1] : null;
    const curAgenda = this.agendaList[this.activeAgendaIndex] || this.agendaList[0] || { title: this.roomTitle || 'Room 1', durationSec: 0 };
    const nextAgenda = this.agendaList[this.activeAgendaIndex + 1] || null;

    const formatted = this.formatTime(this.remainingSeconds);
    const totalSec = this.totalSeconds || (curAgenda ? curAgenda.durationSec : 2700) || 2700;

    const now = new Date();
    let hours = now.getHours();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    const clockStr = `${hours}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')} ${ampm}`;

    return `
      <div style="background:#090b10; width:100vw; height:100vh; color:#fff; font-family:var(--font-sans); display:flex; flex-direction:column; box-sizing:border-box; overflow-y:auto; overflow-x:hidden; position:fixed; top:0; left:0; z-index:99999; padding:16px 20px;">
        
        <!-- TOP HEADER ROW -->
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; flex-shrink:0;">
          <div style="font-family:var(--font-display); font-size:24px; font-weight:900; color:#ffffff; letter-spacing:0.02em;">
            ${this.roomTitle || 'Room 1'}
          </div>

          <div style="display:flex; align-items:center; gap:8px;">
            <button onclick="StageTimerView.toggleBlackout()" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#ffffff; font-size:12px; font-weight:700; padding:6px 14px; border-radius:5px; cursor:pointer;">
              Blackout
            </button>
            <button id="operator-onair-btn" onclick="StageTimerView.togglePlay()" class="btn btn-secondary btn-sm" style="background:${this.isRunning ? '#166534' : '#161922'}; border:1px solid ${this.isRunning ? '#22c55e' : '#282c3d'}; color:${this.isRunning ? '#22c55e' : '#ffffff'}; font-size:12px; font-weight:700; padding:6px 14px; border-radius:5px; cursor:pointer;">
              On Air
            </button>
            <button onclick="StageTimerView.triggerVisualFlash()" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#ffffff; font-size:12px; font-weight:700; padding:6px 14px; border-radius:5px; cursor:pointer; display:flex; align-items:center; gap:5px;">
              <span class="material-symbols-outlined" style="font-size:14px; color:#f59e0b;">bolt</span>
              <span>Flash</span>
            </button>

            <!-- Realtime Clock -->
            <div id="operator-top-clock" style="font-family:var(--font-mono); font-size:20px; font-weight:800; color:#ffffff; letter-spacing:0.02em; margin-left:8px; min-width:130px; text-align:right;">
              ${clockStr}
            </div>

            <!-- Fullscreen Button -->
            <button onclick="StageTimerView.toggleFullscreen()" style="background:none; border:none; color:#888899; cursor:pointer; padding:4px; display:flex; align-items:center;" title="Fullscreen">
              <span class="material-symbols-outlined" style="font-size:20px;">fullscreen</span>
            </button>
          </div>
        </div>

        <!-- DECK ROW: 3 CARDS (PREVIOUS, CURRENT, NEXT) -->
        <div style="display:grid; grid-template-columns: 1fr 1.6fr 1fr; gap:16px; margin-bottom:16px; flex-shrink:0;">
          
          <!-- CARD 1: PREVIOUS -->
          <div style="display:flex; flex-direction:column; gap:4px;">
            <div style="font-size:11px; font-weight:700; color:#64748b; text-align:center; text-transform:uppercase; letter-spacing:0.08em;">PREVIOUS</div>
            ${prevAgenda ? `
              <div onclick="StageTimerView.prevAgenda()" style="background:#161922; border:1px solid #282c3d; border-radius:6px; padding:12px 16px; min-height:86px; display:flex; flex-direction:column; justify-content:space-between; cursor:pointer;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <span style="font-size:12px; font-weight:800; color:#94a3b8;">${this.activeAgendaIndex}</span>
                  <span style="font-size:13px; font-weight:700; color:#ffffff;">${prevAgenda.title}</span>
                </div>
                <div style="font-family:var(--font-mono); font-size:20px; font-weight:800; color:#cbd5e1;">
                  ${prevAgenda.cueTime || this.formatTime(prevAgenda.durationSec)}
                </div>
              </div>
            ` : `
              <div style="background:#10131a; border:1px dashed #262a3c; border-radius:6px; min-height:86px; display:flex; align-items:center; justify-content:center; color:#475569; font-size:14px; font-weight:600;">
                Empty
              </div>
            `}
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:4px;">
              <button onclick="StageTimerView.prevAgenda()" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#888899; font-size:11px; font-weight:700; padding:6px 0; border-radius:4px; cursor:pointer;">Set</button>
              <button onclick="StageTimerView.prevAgenda(); StageTimerView.togglePlay();" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#888899; font-size:14px; padding:6px 0; border-radius:4px; cursor:pointer; display:flex; align-items:center; justify-content:center;">▶</button>
            </div>
          </div>

          <!-- CARD 2: CURRENT (ACTIVE BLUE) -->
          <div style="display:flex; flex-direction:column; gap:4px;">
            <div style="font-size:11px; font-weight:700; color:#64748b; text-align:center; text-transform:uppercase; letter-spacing:0.08em;">CURRENT</div>
            <div style="background:#2563eb; border:1px solid #3b82f6; border-radius:6px; padding:12px 18px; min-height:86px; display:flex; flex-direction:column; justify-content:space-between; box-shadow:0 8px 24px rgba(37,99,235,0.35);">
              <div style="display:flex; align-items:center; gap:12px;">
                <span style="font-size:14px; font-weight:900; color:#ffffff;">${this.activeAgendaIndex + 1}</span>
                <span id="operator-active-title" style="font-size:14px; font-weight:800; color:#ffffff; text-transform:uppercase; letter-spacing:0.02em;">${curAgenda.title}</span>
              </div>
              <div id="operator-current-deck-digits" style="font-family:var(--font-mono); font-size:28px; font-weight:900; color:#ffffff; letter-spacing:0.02em;">
                ${formatted}
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:4px;">
              <button onclick="StageTimerView.resetTimer()" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#ffffff; font-size:11px; font-weight:700; padding:6px 0; border-radius:4px; cursor:pointer;">Set</button>
              <button id="operator-current-play-btn" onclick="StageTimerView.togglePlay()" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#22c55e; font-size:16px; padding:6px 0; border-radius:4px; cursor:pointer; display:flex; align-items:center; justify-content:center;">
                <span id="operator-deck-play-icon" class="material-symbols-outlined" style="font-size:18px; color:#22c55e;">${this.isRunning ? 'pause' : 'play_arrow'}</span>
              </button>
            </div>
          </div>

          <!-- CARD 3: NEXT -->
          <div style="display:flex; flex-direction:column; gap:4px;">
            <div style="font-size:11px; font-weight:700; color:#64748b; text-align:center; text-transform:uppercase; letter-spacing:0.08em;">NEXT</div>
            ${nextAgenda ? `
              <div onclick="StageTimerView.nextAgenda()" style="background:#161922; border:1px solid #282c3d; border-radius:6px; padding:12px 16px; min-height:86px; display:flex; flex-direction:column; justify-content:space-between; cursor:pointer;">
                <div style="display:flex; align-items:center; gap:10px;">
                  <span style="font-size:12px; font-weight:800; color:#94a3b8;">${this.activeAgendaIndex + 2}</span>
                  <span style="font-size:13px; font-weight:700; color:#ffffff;">${nextAgenda.title}</span>
                </div>
                <div style="font-family:var(--font-mono); font-size:20px; font-weight:800; color:#cbd5e1;">
                  ${nextAgenda.cueTime || this.formatTime(nextAgenda.durationSec)}
                </div>
              </div>
            ` : `
              <div style="background:#10131a; border:1px dashed #262a3c; border-radius:6px; min-height:86px; display:flex; align-items:center; justify-content:center; color:#475569; font-size:14px; font-weight:600;">
                End of Agenda
              </div>
            `}
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:4px;">
              <button onclick="StageTimerView.nextAgenda()" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#888899; font-size:11px; font-weight:700; padding:6px 0; border-radius:4px; cursor:pointer;">Set</button>
              <button onclick="StageTimerView.nextAgenda(); StageTimerView.togglePlay();" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#22c55e; font-size:16px; padding:6px 0; border-radius:4px; cursor:pointer; display:flex; align-items:center; justify-content:center;">
                <span class="material-symbols-outlined" style="font-size:16px; color:#22c55e;">play_arrow</span>
              </button>
            </div>
          </div>

        </div>

        <!-- MAIN 3-COLUMN CONTROL AREA -->
        <div style="display:grid; grid-template-columns: 220px 1fr 280px; gap:20px; flex:1; align-items:start;">
          
          <!-- LEFT COLUMN: APPEARANCE -->
          <div style="display:flex; flex-direction:column; gap:8px;">
            <div style="font-size:12px; font-weight:700; color:#cbd5e1; margin-bottom:4px;">Apperance</div>
            ${['countdown', 'countup', 'tod', 'countdown_tod', 'countup_tod', 'hidden'].map(mode => {
              const label = {
                'countdown': 'Countdown',
                'countup': 'Count Up',
                'tod': 'Time of Day',
                'countdown_tod': 'Countdown + ToD',
                'countup_tod': 'Count Up + ToD',
                'hidden': 'Hidden'
              }[mode];
              const isSelected = (this.operatorAppearanceMode || 'countdown') === mode;
              return `
                <button onclick="StageTimerView.setOperatorAppearance('${mode}')" style="
                  background: ${isSelected ? '#2563eb' : '#161922'};
                  border: 1px solid ${isSelected ? '#3b82f6' : '#282c3d'};
                  color: #ffffff;
                  font-size: 12px;
                  font-weight: 700;
                  padding: 10px 14px;
                  border-radius: 5px;
                  cursor: pointer;
                  text-align: left;
                  transition: all 0.15s ease;
                ">
                  ${label}
                </button>
              `;
            }).join('')}
          </div>

          <!-- CENTER COLUMN: NUMPAD & QUICK ADJUSTER -->
          <div style="display:flex; flex-direction:column; gap:10px;">
            <div style="font-size:12px; font-weight:700; color:#cbd5e1;">Edit Timer #${this.activeAgendaIndex + 1}</div>
            
            <!-- Keypad Deck Card -->
            <div style="background:#12151e; border:1px solid #282c3d; border-radius:8px; overflow:hidden;">
              
              <!-- Top progress bar -->
              <div style="height:5px; background:#161922; position:relative; overflow:hidden; display:flex;">
                <div style="position:absolute; top:0; left:0; width:100%; height:100%; display:flex;">
                  <div style="flex:9; background:#22c55e;"></div>
                  <div style="flex:1; background:#ef4444;"></div>
                </div>
                <div id="operator-elapsed-bar" style="position:absolute; top:0; left:0; height:100%; width:${((Math.max(0, totalSec - this.remainingSeconds) / totalSec) * 100).toFixed(2)}%; background:rgba(0,0,0,0.65); border-right:2px solid #ffffff; transition:width 1s linear;"></div>
              </div>

              <!-- Main Readout Area -->
              <div style="background:#161922; padding:12px 18px; border-bottom:1px solid #282c3d;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <span id="operator-elapsed-digits" style="font-family:var(--font-mono); font-size:12px; color:#64748b;">
                    ${this.formatTimeWithTenths(Math.max(0, totalSec - this.remainingSeconds))}
                  </span>
                  <span id="operator-timer-digits" style="font-family:var(--font-mono); font-size:32px; font-weight:900; color:#ffffff; letter-spacing:0.02em;">
                    ${this.getOperatorDisplayDigits(totalSec)}
                  </span>
                  <span id="operator-totalsec-digits" style="font-family:var(--font-mono); font-size:12px; color:#64748b;">
                    ${this.formatTimeWithTenths(totalSec)}
                  </span>
                </div>
                <div style="display:flex; justify-content:center; align-items:center; gap:8px; margin-top:4px;">
                  <span style="font-size:11px; font-weight:800; color:#64748b; letter-spacing:0.06em;">SET TO</span>
                  <span id="operator-setto-display" style="font-family:var(--font-mono); font-size:16px; font-weight:800; color:#38bdf8;">
                    ${this.getOperatorSetToFormatted()}
                  </span>
                </div>
              </div>

              <!-- 4 Quick Adjust Buttons -->
              <div style="display:grid; grid-template-columns:1fr 1fr 1fr 1fr; gap:6px; padding:10px 12px; background:#10131a; border-bottom:1px solid #24283b;">
                <button onclick="StageTimerView.operatorJump(-1)" class="btn btn-secondary" style="background:#1a1e2b; border:1px solid #2c3246; color:#ffffff; font-size:11.5px; font-weight:700; padding:10px 0; border-radius:5px; cursor:pointer;" title="Jump mundur sesuai waktu buffer atau 1 menit">
                  ← Jump
                </button>
                <button onclick="StageTimerView.operatorJump(1)" class="btn btn-secondary" style="background:#1a1e2b; border:1px solid #2c3246; color:#ffffff; font-size:11.5px; font-weight:700; padding:10px 0; border-radius:5px; cursor:pointer;" title="Jump maju sesuai waktu buffer atau 1 menit">
                  Jump →
                </button>
                <button onclick="StageTimerView.operatorAddSubtract(-1)" class="btn btn-secondary" style="background:#1a1e2b; border:1px solid #2c3246; color:#ffffff; font-size:11.5px; font-weight:700; padding:10px 0; border-radius:5px; cursor:pointer;" title="Kurangi durasi timer sesuai waktu buffer atau 1 menit">
                  - Subtract
                </button>
                <button onclick="StageTimerView.operatorAddSubtract(1)" class="btn btn-secondary" style="background:#1a1e2b; border:1px solid #2c3246; color:#ffffff; font-size:11.5px; font-weight:700; padding:10px 0; border-radius:5px; cursor:pointer;" title="Tambah durasi timer sesuai waktu buffer atau 1 menit">
                  + Add
                </button>
              </div>

              <!-- 3x4 Touch Grid -->
              <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px; padding:12px; background:#12151e;">
                ${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'Apply'].map(key => {
                  let bg = '#1a1e2b';
                  let border = '#2c3246';
                  let color = '#ffffff';
                  if (key === 'C') {
                    bg = '#7f1d1d';
                    border = '#991b1b';
                    color = '#fecaca';
                  } else if (key === 'Apply') {
                    bg = '#14532d';
                    border = '#166534';
                    color = '#bbf7d0';
                  }
                  return `
                    <button onclick="StageTimerView.operatorKeypadPress('${key}')" style="
                      background: ${bg};
                      border: 1px solid ${border};
                      color: ${color};
                      font-family: var(--font-mono);
                      font-size: 18px;
                      font-weight: 800;
                      padding: 14px 0;
                      border-radius: 6px;
                      cursor: pointer;
                      transition: transform 0.05s ease;
                      user-select: none;
                    " onmousedown="this.style.transform='scale(0.96)'" onmouseup="this.style.transform='scale(1)'">
                      ${key}
                    </button>
                  `;
                }).join('')}
              </div>

            </div>
          </div>

          <!-- RIGHT COLUMN: QUICK GUIDE -->
          <div style="display:flex; flex-direction:column; gap:8px;">
            <div style="font-size:12px; font-weight:700; color:#cbd5e1;">Quick Guide</div>
            <div style="background:#161922; border:1px solid #282c3d; border-radius:8px; padding:14px; font-size:11.5px; line-height:1.5; color:#94a3b8; display:flex; flex-direction:column; gap:10px;">
              <div>• <b>Timer Selection:</b> Tap any timer card (Previous/Current/Next) to select it for editing</div>
              <div>• <b>Set Time:</b> Use numpad to enter time, then tap Apply</div>
              <div>• <b>Jump Position:</b> Select "← Jump" or "Jump →" to move playhead by entered amount</div>
              <div>• <b>Add/Subtract:</b> Quickly modify duration with "+" or "-" buttons</div>
              <div>• <b>Appearance:</b> Change how timer displays to talent (Countdown, Count Up, Time of Day, etc.)</div>
              <div>• <b>Global Controls:</b> Use Blackout to hide all displays and Flash to highlight timing to talent</div>
              <div style="border-top:1px solid #282c3d; padding-top:8px; font-size:11px; color:#64748b;">
                <b style="color:#cbd5e1;">Pro Tip:</b><br>
                Enter time in HHMMSS format: "130" for 1:30, "10305" for 1:03:05. Minutes and seconds cannot exceed 59.
              </div>
            </div>
          </div>

        </div>

        <!-- BOTTOM BRANDING (Studio OS Native) -->
        <div style="display:flex; align-items:center; gap:8px; margin-top:20px; padding-top:10px; border-top:1px solid #1a1d26;">
          <div style="width:14px; height:14px; border-radius:50%; border:2px solid #10b981; background:transparent; display:inline-block;"></div>
          <span style="font-family:var(--font-display); font-size:13px; font-weight:800; color:#ffffff; letter-spacing:0.04em;">
            STUDIO<span style="color:#38bdf8;">OS</span> // OPERATOR DECK
          </span>
        </div>

      </div>
    `;
  },




  // -------------------------------------------------------------------------
  // 1. STAGETIMER CONTROLLER COCKPIT (AUTHENTIC 3-COLUMN LAYOUT)
  // -------------------------------------------------------------------------
  renderCockpit() {
    const curAgenda = this.agendaList[this.activeAgendaIndex] || this.agendaList[0];
    const formatted = this.formatTime(this.remainingSeconds);

    // Dynamic Color Status
    let timerColor = '#10b981'; // Green
    if (this.remainingSeconds <= 300 && this.remainingSeconds > 60) {
      timerColor = '#f59e0b'; // Amber warning
    } else if (this.remainingSeconds <= 60 || this.remainingSeconds <= 0) {
      timerColor = '#ef4444'; // Red warning / overtime
    }

    return `
      <!-- AUTHENTIC STAGETIMER 3-COLUMN GRID (Matching User Controller Screenshot) -->
      <div style="display:grid; grid-template-columns: 320px 1fr 350px; gap:16px; align-items:start;">

        <!-- ================================================================= -->
        <!-- COLUMN 1: LEFT DASHBOARD (TIMER PREVIEW & TRANSPORT CONTROLS)    -->
        <!-- ================================================================= -->
        <div style="display:flex; flex-direction:column; gap:10px;">
          
          <!-- SUB-HEADER FOR COLUMN 1: Dashboard Dropdown & Output Links -->
          <div style="display:flex; align-items:center; gap:8px;">
            <div style="position:relative;" id="st-dashboard-menu-wrapper">
              <button id="st-dashboard-menu-btn" onclick="StageTimerView.toggleDashboardDropdown(event)" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#ffffff; font-size:12px; font-weight:700; padding:6px 12px; display:flex; align-items:center; gap:6px; cursor:pointer; border-radius:6px;">
                <span>Dashboard</span>
                <span class="material-symbols-outlined" style="font-size:16px;">arrow_drop_down</span>
              </button>

              <div id="st-dashboard-dropdown-menu" style="display:none; position:absolute; left:0; top:calc(100% + 6px); background:#161922; border:1px solid #282c3d; border-radius:8px; width:260px; box-shadow:0 16px 40px rgba(0,0,0,0.85); z-index:10000; padding:6px 0; font-family:var(--font-sans);">
                <div onclick="StageTimerView.goToStudioDashboard()" style="display:flex; align-items:center; gap:10px; padding:10px 14px; font-size:12px; color:#38bdf8; font-weight:800; cursor:pointer; border-bottom:1px solid #282c3d; background:rgba(56,189,248,0.1);" onmouseover="this.style.background='rgba(56,189,248,0.2)'" onmouseout="this.style.background='rgba(56,189,248,0.1)'">
                  <span class="material-symbols-outlined" style="font-size:18px; color:#38bdf8;">space_dashboard</span>
                  <div style="display:flex; flex-direction:column;">
                    <span>← Kembali ke Studio OS</span>
                    <span style="font-size:10px; color:#94a3b8; font-weight:normal;">Buka Semua Menu (CamPlot, Wire Pro, dll)</span>
                  </div>
                </div>
                <div onclick="StageTimerView.openDashboard()" style="display:flex; align-items:center; gap:10px; padding:9px 14px; font-size:12px; color:#e2e8f0; font-weight:600; cursor:pointer; border-bottom:1px solid #282c3d;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  <span class="material-symbols-outlined" style="font-size:16px; color:#94a3b8;">meeting_room</span>
                  <span>Daftar Proyek / Room Timer</span>
                </div>
                <div onclick="StageTimerView.openCreateRoomModal()" style="display:flex; align-items:center; gap:10px; padding:9px 14px; font-size:12px; color:#ec4899; font-weight:700; cursor:pointer; border-bottom:1px solid #282c3d;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  <span class="material-symbols-outlined" style="font-size:16px; color:#ec4899;">add_circle</span>
                  <span>+ Buat Proyek / Room Baru</span>
                </div>
                <div onclick="StageTimerView.openRoomSettingsModal()" style="display:flex; align-items:center; gap:10px; padding:9px 14px; font-size:12px; color:#e2e8f0; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  <span class="material-symbols-outlined" style="font-size:16px; color:#94a3b8;">settings</span>
                  <span>Room Settings</span>
                </div>
                <div onclick="StageTimerView.openShareLinksModal()" style="display:flex; align-items:center; gap:10px; padding:9px 14px; font-size:12px; color:#e2e8f0; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                  <span class="material-symbols-outlined" style="font-size:16px; color:#94a3b8;">link</span>
                  <span>Output Links</span>
                </div>
              </div>
            </div>

            <button class="btn btn-sm" onclick="StageTimerView.openShareLinksModal()" style="background:#161922; border:1px solid #ffffff; color:#ffffff; font-size:12px; font-weight:700; padding:6px 12px; display:flex; align-items:center; gap:6px; border-radius:6px; cursor:pointer;">
              <span class="material-symbols-outlined" style="font-size:16px;">open_in_new</span>
              <span>Output Links</span>
            </button>
          </div>

          <!-- PREVIEW BOX WITH INTERNAL HEADER (PREVIEW: Agenda ▾ [edit] [open_in_new]) -->
          <div style="background:#090a0e; border:1px solid #202433; border-radius:8px; overflow:hidden; box-shadow:0 8px 24px rgba(0,0,0,0.5);">
            <div style="display:flex; justify-content:space-between; align-items:center; background:#12141c; border-bottom:1px solid #1e2230; padding:6px 10px;">
              <div style="display:flex; align-items:center; gap:4px;">
                <span style="font-size:10px; color:#888899; font-weight:700; letter-spacing:0.04em;">PREVIEW:</span>
                <div style="position:relative; display:inline-block;">
                  <select onchange="StageTimerView.setPreviewMode(this.value)" style="background:transparent; border:none; color:#ffffff; font-size:12px; font-weight:700; padding:2px 18px 2px 4px; outline:none; cursor:pointer; appearance:none; -webkit-appearance:none;">
                    <option value="agenda" ${this.previewMode === 'agenda' ? 'selected' : ''} style="background:#161922; color:#fff;">Agenda</option>
                    <option value="viewer" ${this.previewMode === 'viewer' ? 'selected' : ''} style="background:#161922; color:#fff;">Viewer</option>
                    <option value="moderator" ${this.previewMode === 'moderator' ? 'selected' : ''} style="background:#161922; color:#fff;">Moderator</option>
                  </select>
                  <span class="material-symbols-outlined" style="font-size:14px; color:#ffffff; position:absolute; right:2px; top:50%; transform:translateY(-50%); pointer-events:none;">arrow_drop_down</span>
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:6px;">
                <button onclick="StageTimerView.openCustomizeOutputModal('Viewer')" style="background:none; border:none; color:#888899; cursor:pointer; padding:2px; display:flex; align-items:center;" title="Customize Output Layout">
                  <span class="material-symbols-outlined" style="font-size:14px;">edit</span>
                </button>
                <button onclick="StageTimerView.openPreviewFullscreen()" style="background:none; border:none; color:#888899; cursor:pointer; padding:2px; display:flex; align-items:center;" title="Buka preview di tab baru">
                  <span class="material-symbols-outlined" style="font-size:14px;">open_in_new</span>
                </button>
              </div>
            </div>

            <!-- Mini Live Preview Box -->
            <div id="cockpit-live-preview" style="position:relative; min-height:160px;">
              ${this.renderMiniPreview()}
            </div>
          </div>

          <!-- TIME READOUT & ON AIR ROW -->
          <div style="display:flex; justify-content:space-between; align-items:center; padding:2px 0;">
            <span id="scrubber-status-badge" style="border:1px solid #166534; color:#22c55e; background:rgba(34,197,94,0.1); font-family:var(--font-mono); font-size:10px; font-weight:800; padding:2px 8px; border-radius:4px; letter-spacing:0.04em;">
              ${this.isRunning ? 'ON AIR' : 'ON AIR'}
            </span>
            <div style="display:flex; align-items:center; gap:6px;">
              <span id="scrubber-playhead-dot" style="width:7px; height:7px; border-radius:50%; background:#22c55e; box-shadow:0 0 8px #22c55e; display:inline-block;"></span>
              <span id="scrubber-time-display" style="font-family:var(--font-mono); font-size:18px; font-weight:900; color:#ffffff; letter-spacing:0.02em;">
                ${this.formatTimeWithTenths(this.remainingSeconds)}
              </span>
            </div>
          </div>

          <!-- TIMELINE SCRUBBER RULER -->
          <div id="scrubber-track"
               onmousedown="StageTimerView.startScrubbing(event)"
               ontouchstart="StageTimerView.startScrubbing(event)"
               onmousemove="StageTimerView.showScrubberHoverPreview(event)"
               onmouseleave="StageTimerView.hideScrubberHoverPreview()"
               style="position:relative; height:34px; background:#0e1017; border:1px solid #262a3c; border-radius:4px; cursor:crosshair; display:flex; overflow:visible; user-select:none;">
            ${this.renderScrubberTicks()}
            <!-- Draggable Cursor Line & Handle (actual position) -->
            <div id="scrubber-cursor-line" style="position:absolute; top:0; bottom:0; width:2px; background:#ffffff; box-shadow:0 0 8px rgba(255,255,255,0.9); pointer-events:none; left:${this.getScrubberPercent()}%; z-index:5;"></div>
            <div id="scrubber-cursor-handle" style="position:absolute; top:2px; width:8px; height:8px; border-radius:50%; background:#ffffff; box-shadow:0 0 10px #ffffff; transform:translateX(-50%); pointer-events:none; left:${this.getScrubberPercent()}%; z-index:6;"></div>
            <!-- HOVER GHOST PREVIEW LINE -->
            <div id="scrubber-ghost-line" style="display:none; position:absolute; top:0; bottom:0; width:2px; background:rgba(255,255,255,0.35); pointer-events:none; z-index:7; transition:left 0.05s;"></div>
            <!-- HOVER TOOLTIP showing time at cursor -->
            <div id="scrubber-hover-tooltip" style="display:none; position:absolute; bottom:calc(100% + 6px); transform:translateX(-50%); background:#1e2433; border:1px solid #38bdf8; border-radius:5px; padding:3px 9px; font-family:var(--font-mono); font-size:11px; font-weight:800; color:#38bdf8; white-space:nowrap; z-index:99; box-shadow:0 4px 12px rgba(0,0,0,0.5); pointer-events:none;">
              00:00
            </div>
            <!-- Bottom Color Progress Track -->
            <div style="position:absolute; bottom:0; left:0; right:0; height:3px; display:flex; pointer-events:none; z-index:2;">
              <div style="flex:9; background:#22c55e;"></div>
              <div style="flex:1; background:#ef4444; border-top-right-radius:2px;"></div>
            </div>
          </div>

          <!-- 5-BUTTON TRANSPORT ROW -->
          <div style="display:grid; grid-template-columns: 1fr 1fr 1.6fr 1fr 1fr; gap:6px;">
            <button onclick="StageTimerView.nudge(-60)" class="btn btn-secondary" style="background:#161922; border:1px solid #282c3d; color:#ffffff; font-family:var(--font-mono); font-weight:700; font-size:12px; padding:10px 0; border-radius:6px; cursor:pointer;" title="-1 Minute">-1m</button>
            <button onclick="StageTimerView.resetTimer()" class="btn btn-secondary" style="background:#161922; border:1px solid #282c3d; color:#ffffff; font-size:16px; padding:10px 0; border-radius:6px; cursor:pointer; display:flex; align-items:center; justify-content:center;" title="Reset / Rewind">
              <span class="material-symbols-outlined" style="font-size:18px;">skip_previous</span>
            </button>
            <button onclick="StageTimerView.togglePlay()" class="btn btn-secondary" style="background:#161922; border:1px solid #282c3d; color:#22c55e; font-size:22px; padding:10px 0; border-radius:6px; cursor:pointer; display:flex; align-items:center; justify-content:center;" title="Play/Pause">
              <span id="transport-play-icon" class="material-symbols-outlined" style="font-size:24px; color:#22c55e;">${this.isRunning ? 'pause' : 'play_arrow'}</span>
            </button>
            <button onclick="StageTimerView.nextAgenda()" class="btn btn-secondary" style="background:#161922; border:1px solid #282c3d; color:#ffffff; font-size:16px; padding:10px 0; border-radius:6px; cursor:pointer; display:flex; align-items:center; justify-content:center;" title="Next Agenda">
              <span class="material-symbols-outlined" style="font-size:18px;">skip_next</span>
            </button>
            <button onclick="StageTimerView.nudge(60)" class="btn btn-secondary" style="background:#161922; border:1px solid #282c3d; color:#ffffff; font-family:var(--font-mono); font-weight:700; font-size:12px; padding:10px 0; border-radius:6px; cursor:pointer;" title="+1 Minute">+1m</button>
          </div>

          <!-- CLOCK AND CUE NAVIGATION -->
          <div style="display:flex; flex-direction:column; align-items:center; gap:6px; margin-top:2px; font-family:var(--font-mono);">
            <div style="font-size:12px; color:#cbd5e1; display:flex; align-items:center; gap:6px;" id="tod-clock">
              <span class="material-symbols-outlined" style="font-size:14px; color:#94a3b8;">schedule</span>
              <span style="font-weight:700;">--:--:--</span>
              <span style="color:#64748b; font-size:11px;">Asia / Jakarta (WIB)</span>
            </div>
            
            <div style="display:flex; align-items:center; justify-content:space-between; width:100%; font-size:11px; color:#64748b; padding:0 8px;">
              <span style="cursor:pointer; color:#94a3b8; font-size:15px; font-weight:800; padding:2px 6px; border-radius:4px; transition:all 0.15s;"
                    title="Agenda Sebelumnya"
                    onmouseover="this.style.color='#38bdf8'; this.style.background='rgba(56,189,248,0.1)';"
                    onmouseout="this.style.color='#94a3b8'; this.style.background='transparent';"
                    onclick="StageTimerView.prevAgenda()">&lt;</span>
              <div style="display:flex; gap:18px; font-family:var(--font-mono);">
                <div>Cue finish <span id="cue-finish-val" style="color:#cbd5e1; font-weight:700; margin-left:4px;">${this.getCueFinishTime()}</span></div>
                <div>Over/Under <span id="cue-overunder-val" style="margin-left:4px;">${this.getOverUnderFormatted()}</span></div>
              </div>
              <span style="cursor:pointer; color:#94a3b8; font-size:15px; font-weight:800; padding:2px 6px; border-radius:4px; transition:all 0.15s;"
                    title="Agenda Berikutnya"
                    onmouseover="this.style.color='#38bdf8'; this.style.background='rgba(56,189,248,0.1)';"
                    onmouseout="this.style.color='#94a3b8'; this.style.background='transparent';"
                    onclick="StageTimerView.nextAgenda()">&gt;</span>
            </div>

            <div style="color:${this.isCueDetailsExpanded ? '#38bdf8' : '#64748b'}; font-size:13px; cursor:pointer; line-height:1; padding:2px;"
                 onclick="StageTimerView.toggleCueDetails()"
                 title="Tampilkan / Sembunyikan Ringkasan Waktu Sesi">
              ${this.isCueDetailsExpanded ? '▲' : '▾'}
            </div>

            ${this.isCueDetailsExpanded ? `
              <div style="width:100%; background:#0d1017; border:1px solid #1f2433; border-radius:6px; padding:8px 12px; margin-top:2px; font-family:var(--font-mono); font-size:11px; display:flex; flex-direction:column; gap:4px; box-sizing:border-box;">
                <div style="display:flex; justify-content:space-between; color:#94a3b8;">
                  <span>Total Sesi:</span>
                  <span style="color:#ffffff; font-weight:700;">${this.agendaList.length} Agenda</span>
                </div>
                <div style="display:flex; justify-content:space-between; color:#94a3b8;">
                  <span>Total Durasi:</span>
                  <span style="color:#38bdf8; font-weight:700;">${this.formatTime((this.agendaList || []).reduce((acc, a) => acc + ((a && a.durationSec) || 0), 0))}</span>
                </div>
                <div style="display:flex; justify-content:space-between; color:#94a3b8;">
                  <span>Perkiraan Selesai:</span>
                  <span style="color:#10b981; font-weight:700;">${this.getSessionFinishTime()}</span>
                </div>
              </div>
            ` : ''}
          </div>

          <!-- LIVE CONNECTIONS CARD -->
          <button class="btn btn-secondary btn-md" onclick="StageTimerView.openLiveConnectionsModal()" style="width:100%; justify-content:space-between; align-items:center; background:#161922; border:1px solid #282c3d; color:#ffffff; font-size:12px; padding:10px 14px; border-radius:6px; cursor:pointer; margin-top:4px;">
            <span style="font-weight:700;">Live Connections (${this.getLiveConnectionsCount()}/${this.maxLiveConnections})</span>
            <span class="material-symbols-outlined" style="font-size:16px; color:#64748b;">chevron_right</span>
          </button>

        </div>

        <!-- ================================================================= -->
        <!-- COLUMN 2: MIDDLE COLUMN (TIMERS SEQUENCE)                         -->
        <!-- ================================================================= -->
        <div style="display:flex; flex-direction:column; gap:12px;">
          
          ${this.isAgendaSelectMode ? `
            <!-- Column Header & Controls (Select Mode Active) -->
            <div style="display:flex; justify-content:space-between; align-items:center; background:#161922; border:1px solid #282c3d; border-radius:6px; padding:6px 10px;">
              <div style="display:flex; align-items:center; gap:10px;">
                <button onclick="StageTimerView.exitAgendaSelectMode()" style="background:none; border:none; color:#94a3b8; font-size:14px; cursor:pointer; padding:2px 4px; line-height:1;" title="Batal Pilih">✕</button>
                <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12px; color:#ffffff; font-weight:700; margin:0;">
                  <input type="checkbox" ${this.selectedAgendaIds.length === this.agendaList.length && this.agendaList.length > 0 ? 'checked' : ''} onchange="StageTimerView.toggleSelectAllAgenda()" style="cursor:pointer; accent-color:#38bdf8; width:15px; height:15px;">
                  <span>${this.selectedAgendaIds.length} of ${this.agendaList.length} selected</span>
                </label>
              </div>

              <div style="display:flex; align-items:center; gap:4px;">
                <button class="btn btn-secondary btn-sm" onclick="StageTimerView.deleteSelectedAgenda()" style="padding:4px 8px; background:#1f2330; border:1px solid #2e3447; color:#ef4444;" title="Hapus Selected">
                  <span class="material-symbols-outlined" style="font-size:14px;">delete</span>
                </button>
                <button class="btn btn-secondary btn-sm" onclick="StageTimerView.duplicateSelectedAgenda()" style="padding:4px 8px; background:#1f2330; border:1px solid #2e3447; color:#ffffff;" title="Duplikat Selected">
                  <span class="material-symbols-outlined" style="font-size:14px;">content_copy</span>
                </button>
              </div>
            </div>
          ` : `
            <!-- Column Header & Controls (Normal Mode) -->
            <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:4px;">
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:15px; font-weight:800; color:#ffffff;">Timers</span>
                <span style="font-size:12px; color:#64748b; cursor:pointer; font-weight:700;" onclick="StageTimerView.enterAgendaSelectMode()">Select</span>
              </div>

              <div style="display:flex; align-items:center; gap:6px;">
                <button class="btn ${this.isBlackout ? 'btn-danger' : 'btn-secondary'} btn-sm" onclick="StageTimerView.toggleBlackout()" style="padding:5px 12px; font-size:11px; background:${this.isBlackout ? '' : '#161922'}; border:1px solid #282c3d; color:#fff; border-radius:6px; display:flex; align-items:center; gap:5px;">
                  <span style="width:6px; height:6px; border-radius:50%; background:#000000; border:1px solid #555; display:inline-block;"></span>
                  <span>Blackout</span>
                </button>
                <button class="btn ${this.isFlashing ? 'btn-danger' : 'btn-amber'} btn-sm" onclick="StageTimerView.triggerVisualFlash()" style="padding:5px 12px; font-size:11px; background:${this.isFlashing ? '#ef4444' : '#161922'}; border:1px solid #282c3d; color:#fff; border-radius:6px; display:flex; align-items:center; gap:4px;">
                  <span class="material-symbols-outlined" style="font-size:14px; color:#f59e0b;">bolt</span>
                  <span>Flash</span>
                </button>
                <div style="position:relative;" id="st-timers-more-wrapper">
                  <button class="btn btn-secondary btn-sm" onclick="StageTimerView.toggleTimersMoreMenu(event)" style="padding:5px 10px; background:#161922; border:1px solid #282c3d; color:#fff; border-radius:6px; cursor:pointer;" title="Opsi Sequence Timers">•••</button>
                  <div id="st-timers-more-menu" style="display:none; position:absolute; right:0; top:calc(100% + 4px); background:#161922; border:1px solid #282c3d; border-radius:8px; min-width:210px; box-shadow:0 16px 40px rgba(0,0,0,0.85); z-index:10001; padding:4px 0; font-family:var(--font-sans);">
                    <div onclick="StageTimerView.resetAllTimers()" style="display:flex; align-items:center; gap:8px; padding:8px 14px; font-size:12px; color:#e2e8f0; font-weight:600; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                      <span class="material-symbols-outlined" style="font-size:16px; color:#38bdf8;">replay</span>
                      <span>Reset Semua Timer</span>
                    </div>
                    <div onclick="StageTimerView.adjustAllTimers(300)" style="display:flex; align-items:center; gap:8px; padding:8px 14px; font-size:12px; color:#e2e8f0; font-weight:600; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                      <span class="material-symbols-outlined" style="font-size:16px; color:#10b981;">add_circle</span>
                      <span>+5 Menit ke Semua</span>
                    </div>
                    <div onclick="StageTimerView.adjustAllTimers(-300)" style="display:flex; align-items:center; gap:8px; padding:8px 14px; font-size:12px; color:#e2e8f0; font-weight:600; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                      <span class="material-symbols-outlined" style="font-size:16px; color:#f59e0b;">remove_circle</span>
                      <span>-5 Menit dari Semua</span>
                    </div>
                    <div style="height:1px; background:#24283b; margin:4px 0;"></div>
                    <div onclick="StageTimerView.triggerImportFile('excel')" style="display:flex; align-items:center; gap:8px; padding:8px 14px; font-size:12px; color:#e2e8f0; font-weight:600; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                      <span class="material-symbols-outlined" style="font-size:16px; color:#94a3b8;">upload</span>
                      <span>Import Timers</span>
                    </div>
                    <div onclick="StageTimerView.exportTimersExcel()" style="display:flex; align-items:center; gap:8px; padding:8px 14px; font-size:12px; color:#e2e8f0; font-weight:600; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                      <span class="material-symbols-outlined" style="font-size:16px; color:#94a3b8;">download</span>
                      <span>Export Timers</span>
                    </div>
                    <div style="height:1px; background:#24283b; margin:4px 0;"></div>
                    <div onclick="StageTimerView.clearAllTimers()" style="display:flex; align-items:center; gap:8px; padding:8px 14px; font-size:12px; color:#ef4444; font-weight:600; cursor:pointer;" onmouseover="this.style.background='#1f2433'" onmouseout="this.style.background='transparent'">
                      <span class="material-symbols-outlined" style="font-size:16px; color:#ef4444;">delete_sweep</span>
                      <span>Kosongkan Semua Timer</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          `}

          <!-- Agenda Timers List Cards -->
          <div style="display:flex; flex-direction:column; gap:4px;" id="st-timers-container">
            ${this.agendaList.map((ag, idx) => {
              const isCur = idx === this.activeAgendaIndex;
              const isSelected = this.selectedAgendaIds.includes(ag.id);
              const durFormatted = this.formatTime(ag.durationSec);
              const bg = this.isAgendaSelectMode
                ? (isSelected ? '#1d4ed8' : '#161922')
                : (isCur ? '#2563eb' : '#161922');
              const border = this.isAgendaSelectMode
                ? (isSelected ? '#3b82f6' : '#262a3c')
                : (isCur ? '#3b82f6' : '#262a3c');
              const onAirActive = isCur;

              return `
                <div class="stagetimer-draggable-timer st-timer-card"
                     data-idx="${idx}"
                     draggable="true"
                     ondragstart="StageTimerView.onTimerDragStart(event, ${idx})"
                     ondragover="StageTimerView.onTimerDragOver(event, ${idx})"
                     ondragleave="StageTimerView.onTimerDragLeave(event)"
                     ondrop="StageTimerView.onTimerDrop(event, ${idx})"
                     ondragend="StageTimerView.onTimerDragEnd(event)"
                     ondblclick="StageTimerView.jumpToAgenda(${idx})"
                     style="background:${bg}; border:1px solid ${border}; border-radius:6px; overflow:visible; transition:all 0.15s ease; position:relative;">

                  <!-- Main Row -->
                  <div style="display:flex; align-items:center; gap:0; padding:8px 10px; min-height:52px;">

                    <!-- Drag Handle (hover only) -->
                    ${this.isAgendaSelectMode ? `
                      <div style="padding:0 8px 0 2px;">
                        <input type="checkbox" ${isSelected ? 'checked' : ''} onchange="StageTimerView.toggleAgendaSelection('${ag.id}')" style="cursor:pointer; accent-color:#38bdf8; width:15px; height:15px;">
                      </div>
                    ` : `
                      <div class="st-timer-hover-label" style="cursor:grab; padding:0 6px 0 0; color:${isCur ? '#93c5fd' : '#64748b'}; display:flex; align-items:center;">
                        <span class="material-symbols-outlined" style="font-size:16px;">drag_indicator</span>
                      </div>
                    `}

                    <!-- Number -->
                    <span style="font-family:var(--font-mono); font-size:11px; font-weight:700; color:${isCur ? '#bfdbfe' : '#64748b'}; min-width:18px; text-align:center; margin-right:4px;">${idx + 1}</span>

                    <!-- Start / Add time column -->
                    <div style="display:flex; flex-direction:column; gap:1px; margin-right:10px; min-width:56px;">
                      <span class="st-timer-hover-label" style="font-size:9px; color:${isCur ? '#93c5fd' : '#64748b'}; font-family:var(--font-mono); text-transform:uppercase; letter-spacing:0.04em; line-height:1;">Start</span>
                      <span style="font-size:10px; color:${isCur ? '#7dd3fc' : '#64748b'}; font-family:var(--font-mono); text-decoration:underline dotted; cursor:pointer; line-height:1.4; font-weight:600;" onclick="event.stopPropagation(); StageTimerView.openAddTimeModal(${idx})" title="Set start time">Add time</span>
                    </div>

                    <!-- Duration / Time / Countdown column -->
                    <div style="display:flex; flex-direction:column; gap:0px; margin-right:14px; min-width:56px;">
                      <span class="st-timer-hover-label" style="font-size:9px; color:${isCur ? '#93c5fd' : '#64748b'}; font-family:var(--font-mono); text-transform:uppercase; letter-spacing:0.04em; line-height:1;">Duration</span>
                      <span style="font-family:var(--font-mono); font-size:16px; font-weight:900; color:#ffffff; line-height:1.2;">${ag.cueTime || durFormatted}</span>
                      <span class="st-timer-hover-label" style="font-size:9px; color:${isCur ? '#93c5fd' : '#64748b'}; font-family:var(--font-mono); cursor:pointer; line-height:1; display:flex; align-items:center; gap:2px;" onclick="event.stopPropagation(); StageTimerView.cycleTimerType(${idx})" title="Beralih mode: Countdown, Countup, Time of Day">${ag.type === 'countup' ? 'Count up' : (ag.type === 'tod' ? 'Time of Day' : 'Countdown')} <span style="font-size:8px;">▾</span></span>
                    </div>

                    <!-- Title + edit icon + Speaker -->
                    <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:2px;" onclick="event.stopPropagation()">
                      <div style="display:flex; align-items:center; gap:4px;">
                        <input type="text"
                          value="${ag.title || ''}"
                          placeholder="NAMA AGENDA..."
                          onclick="event.stopPropagation()"
                          oninput="StageTimerView.updateAgendaTitle(${idx}, this.value)"
                          style="background:transparent; border:1px solid transparent; color:#ffffff; font-weight:800; font-size:13px; text-transform:uppercase; letter-spacing:0.02em; width:100%; border-radius:4px; padding:2px 4px; outline:none; transition:all 0.15s; text-overflow:ellipsis; box-sizing:border-box; min-width:0;"
                          onfocus="this.style.background='rgba(0,0,0,0.5)'; this.style.borderColor='#3b82f6';"
                          onblur="this.style.background='transparent'; this.style.borderColor='transparent';"
                          title="Klik untuk edit judul">
                        <span class="st-timer-hover-label material-symbols-outlined" style="font-size:13px; color:${isCur ? '#93c5fd' : '#64748b'}; cursor:pointer; flex-shrink:0;" onclick="event.stopPropagation(); StageTimerView.openEditAgendaModal(${idx})" title="Edit detail">edit</span>
                      </div>
                      ${ag.speaker ? `
                        <input type="text"
                          value="${ag.speaker || ''}"
                          placeholder="+ Pembicara"
                          onclick="event.stopPropagation()"
                          oninput="StageTimerView.updateAgendaSpeaker(${idx}, this.value)"
                          style="background:transparent; border:1px solid transparent; color:${isCur ? '#bfdbfe' : '#94a3b8'}; font-size:11px; width:100%; border-radius:4px; padding:1px 4px; outline:none; transition:all 0.15s; text-overflow:ellipsis; box-sizing:border-box;"
                          onfocus="this.style.background='rgba(0,0,0,0.5)'; this.style.borderColor='#3b82f6';"
                          onblur="this.style.background='transparent'; this.style.borderColor='transparent';"
                          title="Klik untuk edit pembicara">
                      ` : `
                        <input type="text"
                          value=""
                          placeholder="+ Pembicara"
                          onclick="event.stopPropagation()"
                          oninput="StageTimerView.updateAgendaSpeaker(${idx}, this.value)"
                          class="st-timer-hover-label"
                          style="background:transparent; border:1px solid transparent; color:${isCur ? '#bfdbfe' : '#64748b'}; font-size:11px; width:100%; border-radius:4px; padding:1px 4px; outline:none; transition:all 0.15s; text-overflow:ellipsis; box-sizing:border-box;"
                          onfocus="this.style.background='rgba(0,0,0,0.5)'; this.style.borderColor='#3b82f6'; this.style.opacity='1';"
                          onblur="this.style.background='transparent'; this.style.borderColor='transparent';"
                          title="Klik untuk tambah pembicara">
                      `}
                    </div>

                    <!-- Right Controls -->
                    <div style="display:flex; align-items:center; gap:4px; margin-left:8px; flex-shrink:0;">

                      <!-- ON AIR / Reset Button (active timer only) -->
                      ${onAirActive ? `
                        <button onclick="event.stopPropagation(); StageTimerView.resetTimer();"
                          style="padding:4px 8px; border-radius:4px; font-size:10px; font-weight:800; letter-spacing:0.05em; cursor:pointer; transition:all 0.15s; border:1.5px solid #ef4444; background:#ef4444; color:#ffffff;"
                          title="Reset timer ini">
                          ● ON AIR
                        </button>
                      ` : ``}

                      <!-- Settings Gear -->
                      <button class="btn btn-secondary btn-sm" onclick="event.stopPropagation(); StageTimerView.openEditAgendaModal(${idx})"
                        style="padding:5px 7px; background:${isCur ? 'rgba(255,255,255,0.15)' : '#1c202d'}; border:1px solid ${isCur ? 'rgba(255,255,255,0.2)' : '#2d3348'}; color:#ffffff; border-radius:5px;" title="Pengaturan Timer">
                        <span class="material-symbols-outlined" style="font-size:14px;">settings</span>
                      </button>

                      <!-- Play / Pause -->
                      <button class="btn btn-secondary btn-sm" onclick="event.stopPropagation(); StageTimerView.jumpToAgenda(${idx}); StageTimerView.togglePlay();"
                        style="padding:5px 7px; background:${isCur ? 'rgba(255,255,255,0.15)' : '#1c202d'}; border:1px solid ${isCur ? 'rgba(255,255,255,0.2)' : '#2d3348'}; color:#ffffff; border-radius:5px;" title="${isCur && this.isRunning ? 'Pause' : 'Play'}">
                        <span class="material-symbols-outlined" style="font-size:14px; color:${isCur && this.isRunning ? '#ef4444' : '#22c55e'};">${ isCur && this.isRunning ? 'pause' : 'play_arrow'}</span>
                      </button>

                      <!-- Three-dot context menu -->
                      <div style="position:relative;" id="st-ctx-wrap-${idx}">
                        <button class="btn btn-secondary btn-sm"
                          onclick="event.stopPropagation(); StageTimerView.toggleTimerContextMenu(${idx})"
                          style="padding:5px 7px; background:${isCur ? 'rgba(255,255,255,0.15)' : '#1c202d'}; border:1px solid ${isCur ? 'rgba(255,255,255,0.2)' : '#2d3348'}; color:#94a3b8; border-radius:5px; font-size:13px; font-weight:700; letter-spacing:2px;" title="Opsi">
                          •••
                        </button>
                        <div id="st-ctx-menu-${idx}" style="display:none; position:absolute; right:0; top:calc(100% + 4px); background:#1e2433; border:1px solid #334155; border-radius:6px; z-index:99999; min-width:140px; box-shadow:0 8px 24px rgba(0,0,0,0.5); overflow:hidden;">
                          <div onclick="event.stopPropagation(); StageTimerView.addAgendaAbove(${idx})" style="padding:9px 14px; font-size:12px; color:#e2e8f0; cursor:pointer; display:flex; align-items:center; gap:8px; border-bottom:1px solid #2d3748;" onmouseover="this.style.background='#2d3748'" onmouseout="this.style.background='transparent'">
                            <span class="material-symbols-outlined" style="font-size:14px; color:#38bdf8;">arrow_upward</span> Add above
                          </div>
                          <div onclick="event.stopPropagation(); StageTimerView.addAgendaBelow(${idx})" style="padding:9px 14px; font-size:12px; color:#e2e8f0; cursor:pointer; display:flex; align-items:center; gap:8px; border-bottom:1px solid #2d3748;" onmouseover="this.style.background='#2d3748'" onmouseout="this.style.background='transparent'">
                            <span class="material-symbols-outlined" style="font-size:14px; color:#38bdf8;">arrow_downward</span> Add below
                          </div>
                          <div onclick="event.stopPropagation(); StageTimerView.cloneAgenda(${idx})" style="padding:9px 14px; font-size:12px; color:#e2e8f0; cursor:pointer; display:flex; align-items:center; gap:8px; border-bottom:1px solid #2d3748;" onmouseover="this.style.background='#2d3748'" onmouseout="this.style.background='transparent'">
                            <span class="material-symbols-outlined" style="font-size:14px; color:#a3e635;">content_copy</span> Clone
                          </div>
                          <div onclick="event.stopPropagation(); StageTimerView.deleteAgendaItem(${idx})" style="padding:9px 14px; font-size:12px; color:#f87171; cursor:pointer; display:flex; align-items:center; gap:8px;" onmouseover="this.style.background='#2d3748'" onmouseout="this.style.background='transparent'">
                            <span class="material-symbols-outlined" style="font-size:14px; color:#f87171;">delete</span> Delete
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- + Add Timer Button -->
          <div style="display:flex; flex-direction:column; align-items:center; gap:8px; margin-top:10px;">
            <button id="st-btn-add-timer" onclick="StageTimerView.openAddAgendaModal()" class="btn btn-secondary" style="background:#1a1e2b; border:1px solid #282c3d; color:#ffffff; font-weight:700; font-size:13px; padding:9px 28px; border-radius:6px; display:flex; align-items:center; gap:8px; cursor:pointer; box-shadow:0 2px 8px rgba(0,0,0,0.3); transition:all 0.15s;" onmouseover="this.style.borderColor='#38bdf8'; this.style.background='#212638'" onmouseout="this.style.borderColor='#282c3d'; this.style.background='#1a1e2b'">
              <span class="material-symbols-outlined" style="font-size:16px; color:#38bdf8;">add_alarm</span>
              <span>+ Add Timer</span>
            </button>
          </div>

        </div>

        <!-- ================================================================= -->
        <!-- COLUMN 3: RIGHT COLUMN (MESSAGES PROMPTER)                        -->
        <!-- ================================================================= -->
        <div style="display:flex; flex-direction:column; gap:12px;">
          
          ${this.isMessagesSelectMode ? `
            <!-- Column Header & Controls (Select Mode Active) -->
            <div style="display:flex; justify-content:space-between; align-items:center; background:#161922; border:1px solid #282c3d; border-radius:6px; padding:6px 10px;">
              <div style="display:flex; align-items:center; gap:8px;">
                <button onclick="StageTimerView.exitMessagesSelectMode()" style="background:none; border:none; color:#94a3b8; font-size:14px; cursor:pointer; padding:2px 4px; line-height:1;" title="Batal Pilih">✕</button>
                <label style="display:flex; align-items:center; gap:6px; cursor:pointer; font-size:11px; color:#ffffff; font-weight:700; margin:0;">
                  <input type="checkbox" ${this.selectedMessageIds.length === this.messagesList.length && this.messagesList.length > 0 ? 'checked' : ''} onchange="StageTimerView.toggleSelectAllMessages()" style="cursor:pointer; accent-color:#38bdf8; width:15px; height:15px;">
                  <span>Select All</span>
                  <span style="color:#888899; margin-left:4px;">${this.selectedMessageIds.length} of ${this.messagesList.length} selected</span>
                </label>
              </div>

              <div style="display:flex; align-items:center; gap:4px;">
                <button class="btn btn-secondary btn-sm" onclick="StageTimerView.deleteSelectedMessages()" style="padding:4px 8px; font-size:11px; background:#1f2330; border:1px solid #2e3447; color:#ef4444;">
                  Delete
                </button>
                <button class="btn btn-secondary btn-sm" onclick="StageTimerView.duplicateSelectedMessages()" style="padding:4px 8px; font-size:11px; background:#1f2330; border:1px solid #2e3447; color:#ffffff;">
                  Duplicate
                </button>
              </div>
            </div>
          ` : `
            <!-- Column Header & Controls (Normal Mode) -->
            <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:4px;">
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:15px; font-weight:800; color:#ffffff;">Messages</span>
                <span style="font-size:12px; color:#64748b; cursor:pointer; font-weight:700;" onclick="StageTimerView.enterMessagesSelectMode()">Select</span>
              </div>

              <button class="btn btn-secondary btn-sm" onclick="StageTimerView.triggerVisualFlash()" style="padding:5px 12px; font-size:11px; background:#161922; border:1px solid #282c3d; color:#fff; border-radius:6px; display:flex; align-items:center; gap:4px;">
                <span class="material-symbols-outlined" style="font-size:14px; color:#f59e0b;">bolt</span>
                <span>Flash</span>
              </button>
            </div>
          `}

          <!-- Messages List -->
          <div style="display:flex; flex-direction:column; gap:8px;" id="st-messages-container">
            ${this.messagesList.map((msg, idx) => {
              const isRedCard = (idx === 0) || (msg.style === 'danger' && msg.visible);
              const cardBg = isRedCard ? '#1a1114' : '#161922';
              const cardBorder = isRedCard ? '#ef4444' : '#282c3d';
              
              return `
                <div style="background:${cardBg}; border:1px solid ${cardBorder}; border-radius:6px; padding:10px 12px; display:flex; flex-direction:column; gap:8px;">
                  
                  <div style="display:flex; align-items:center; gap:10px;">
                    <span style="font-family:var(--font-mono); font-size:12px; font-weight:800; color:${isRedCard ? '#ef4444' : '#64748b'}; width:12px;">
                      ${idx + 1}
                    </span>
                    
                    <input type="text" class="form-control"
                      value="${msg.text && msg.text !== 'New message...' && msg.text !== 'Enter message ...' && msg.text !== 'New message' && msg.text !== 'Enter message...' ? msg.text : ''}"
                      placeholder="${isRedCard ? 'WAKTU HABIS' : 'Enter message ...'}"
                      oninput="StageTimerView.updateMessageItemText(${idx}, this.value)"
                      style="background:${isRedCard ? '#991b1b' : '#10131a'}; border:1px solid ${isRedCard ? '#ef4444' : '#222636'}; color:#ffffff; font-size:${isRedCard ? '13px' : '12px'}; font-weight:${isRedCard ? '800' : '700'}; padding:8px 12px; border-radius:4px; flex:1; text-transform:${isRedCard ? 'uppercase' : 'none'}; letter-spacing:${isRedCard ? '0.04em' : 'normal'}; outline:none; transition:all 0.15s;"
                      onfocus="this.style.borderColor='${isRedCard ? '#fca5a5' : '#3b82f6'}'; if (this.value === 'New message...' || this.value === 'Enter message ...' || this.value === 'New message') { this.value = ''; StageTimerView.updateMessageItemText(${idx}, ''); }"
                      onblur="this.style.borderColor='${isRedCard ? '#ef4444' : '#222636'}';"
                      title="Klik untuk mengedit teks pesan">
                  </div>

                  <!-- Formatting & Show Row -->
                  <div style="display:flex; justify-content:space-between; align-items:center; padding-top:4px;">
                    <!-- Formatting Pills -->
                    <div style="display:flex; align-items:center; gap:8px; font-family:var(--font-mono); font-size:12px;">
                      <button style="background:none; border:none; color:#ef4444; cursor:pointer; padding:0 2px; font-weight:800; border-bottom:2px solid #ef4444;" onclick="StageTimerView.setMessageColor(${idx}, 'red')">A</button>
                      <button style="background:none; border:none; color:#22c55e; cursor:pointer; padding:0 2px; font-weight:800; border-bottom:2px solid #22c55e;" onclick="StageTimerView.setMessageColor(${idx}, 'green')">A</button>
                      <button style="background:none; border:none; color:#f59e0b; cursor:pointer; padding:0 2px; font-weight:800; border-bottom:2px solid #f59e0b;" onclick="StageTimerView.setMessageColor(${idx}, 'amber')">A</button>
                      <button style="background:none; border:none; color:#cbd5e1; cursor:pointer; padding:0 2px; font-weight:900;" onclick="StageTimerView.toggleMessageBold(${idx})">B</button>
                      <button style="background:none; border:none; color:#94a3b8; cursor:pointer; padding:0 2px; font-size:11px; font-weight:700;" onclick="StageTimerView.toggleMessageSize(${idx})">aA</button>
                    </div>

                    <!-- Actions -->
                    <div style="display:flex; align-items:center; gap:6px;">
                      <button onclick="StageTimerView.toggleMessageItemVisibility(${idx})" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#ffffff; font-size:11px; padding:4px 10px; border-radius:4px; display:flex; align-items:center; gap:5px; cursor:pointer;">
                        <span style="width:6px; height:6px; border-radius:50%; background:${msg.visible ? '#22c55e' : '#64748b'}; display:inline-block;"></span>
                        <span>Show</span>
                      </button>
                      <button onclick="StageTimerView.toggleFullMessageOnViewer(${idx})" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#ffffff; font-size:12px; padding:4px 6px; border-radius:4px; cursor:pointer;" title="Fullscreen Takeover">
                        <span class="material-symbols-outlined" style="font-size:14px;">fullscreen</span>
                      </button>
                    </div>
                  </div>

                </div>
              `;
            }).join('')}
          </div>

          <!-- + Add Message Button (Centered with Pro Badge) -->
          <div style="display:flex; flex-direction:column; align-items:center; gap:8px; margin-top:10px;">
            <button onclick="StageTimerView.addNewMessage()" class="btn btn-secondary" style="background:#1a1e2b; border:1px solid #282c3d; color:#ffffff; font-weight:700; font-size:13px; padding:9px 28px; border-radius:6px; display:flex; align-items:center; gap:8px; cursor:pointer; box-shadow:0 2px 8px rgba(0,0,0,0.3); transition:all 0.15s;" onmouseover="this.style.borderColor='#38bdf8'; this.style.background='#212638'" onmouseout="this.style.borderColor='#282c3d'; this.style.background='#1a1e2b'">
              <span class="material-symbols-outlined" style="font-size:16px; color:#38bdf8;">add_comment</span>
              <span>+ Add Message</span>
            </button>
          </div>

        </div>

      </div>

      <!-- BOTTOM GLOBAL FOOTER SCRUBBER BAR -->
      <div style="background:#090a0e; border-top:1px solid #1a1d26; margin:24px -20px -16px -20px; padding:8px 20px; display:flex; justify-content:space-between; align-items:center; font-family:var(--font-mono); font-size:11px; color:#64748b; flex-wrap:wrap; gap:12px;">
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="color:#94a3b8; font-weight:700;">Studio OS // Live Engine</span>
          <span>·</span>
          <span>v3.5.9</span>
          <span>·</span>
          <a href="javascript:void(0)" onclick="StageTimerView.openApiDocs()" style="color:#64748b; text-decoration:none;" onmouseover="this.style.color='#38bdf8'" onmouseout="this.style.color='#64748b'">Docs</a>
          <span>·</span>
          <span style="display:flex; align-items:center; gap:4px; color:#22c55e;">
            <span style="width:5px; height:5px; border-radius:50%; background:#22c55e; display:inline-block;"></span> 49 ms
          </span>
        </div>
        
        <!-- Global Scrubber Progress Bar -->
        <div style="display:flex; align-items:center; gap:12px; flex:1; max-width:800px; justify-content:flex-end;">
          <span style="color:#94a3b8; font-size:11px;">${this.getGlobalElapsedFormatted()}</span>
          <div style="flex:1; height:4px; background:#1e2332; border-radius:2px; position:relative; max-width:600px; cursor:pointer;"
               onclick="StageTimerView.handleGlobalScrub(event)"
               title="Klik untuk navigasi timeline sesi global">
            <div style="width:${this.getGlobalProgressPercent()}%; height:100%; background:linear-gradient(90deg, #10b981, #38bdf8); border-radius:2px;"></div>
            <div style="width:10px; height:10px; background:#ffffff; border-radius:50%; position:absolute; top:-3px; left:${this.getGlobalProgressPercent()}%; transform:translateX(-50%); box-shadow:0 0 8px rgba(56,189,248,0.9);"></div>
          </div>
          <span style="color:#94a3b8; font-size:11px;">-${this.getGlobalRemainingFormatted()}</span>
        </div>
      </div>
    `;
  },

  // -------------------------------------------------------------------------
  // 2. STAGETIMER SPEAKER CONFIDENCE MONITOR DISPLAY (SPEAKER VIEW)
  // -------------------------------------------------------------------------
  // -------------------------------------------------------------------------
  // 2. VIEWER DISPLAY (CONFIDENCE MONITOR — MATCHING USER SCREENSHOT)
  // -------------------------------------------------------------------------
  isMirrored: false,
  isAgendaDrawerOpen: false,
  toggleAgendaDrawer() {
    this.isAgendaDrawerOpen = !this.isAgendaDrawerOpen;
    App.render();
  },

  renderAgendaDrawerMarkup() {
    if (!this.isAgendaDrawerOpen) return '';
    return `
      <div style="position:fixed; top:0; right:0; width:min(440px, 85vw); height:100vh; background:rgba(18,20,28,0.96); backdrop-filter:blur(20px); border-left:1px solid rgba(255,255,255,0.12); z-index:100000; display:flex; flex-direction:column; box-shadow:-16px 0 50px rgba(0,0,0,0.85); padding:24px; box-sizing:border-box;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:12px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="material-symbols-outlined" style="font-size:20px; color:#38bdf8;">format_list_bulleted</span>
            <span style="font-family:var(--font-display); font-size:16px; font-weight:800; color:#fff; letter-spacing:0.04em;">AGENDA TIMERS</span>
          </div>
          <button onclick="StageTimerView.toggleAgendaDrawer()" style="background:none; border:none; color:#94a3b8; cursor:pointer; padding:4px;" title="Tutup">
            <span class="material-symbols-outlined" style="font-size:20px;">close</span>
          </button>
        </div>
        <div style="flex:1; overflow-y:auto; display:flex; flex-direction:column; gap:10px;">
          ${this.agendaList.map((ag, idx) => {
            const isCur = idx === this.activeAgendaIndex;
            return `
              <div onclick="StageTimerView.jumpToAgenda(${idx}); StageTimerView.toggleAgendaDrawer();" style="background:${isCur ? '#2563eb' : '#161922'}; border:1px solid ${isCur ? '#3b82f6' : '#282c3d'}; border-radius:6px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; cursor:pointer; transition:all 0.15s ease;" onmouseover="if(!${isCur}) this.style.background='#1f2433'" onmouseout="if(!${isCur}) this.style.background='#161922'">
                <div style="display:flex; align-items:center; gap:12px;">
                  <span style="font-weight:800; font-size:14px; color:${isCur ? '#fff' : '#64748b'}; width:18px;">${idx + 1}</span>
                  <div>
                    <div style="font-size:13px; font-weight:700; color:#fff; text-transform:uppercase;">${ag.title}</div>
                    <div style="font-size:11px; color:${isCur ? '#bfdbfe' : '#64748b'}; margin-top:2px;">${ag.speaker || 'Stage'}</div>
                  </div>
                </div>
                <div style="font-family:var(--font-mono); font-size:16px; font-weight:800; color:${isCur ? '#fff' : '#94a3b8'};">
                  ${ag.cueTime || this.formatTime(ag.durationSec)}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  },
  toggleMirror() {
    this.isMirrored = !this.isMirrored;
    const el = document.getElementById('stagetimer-viewer-container');
    if (el) el.style.transform = this.isMirrored ? 'scaleX(-1)' : 'none';
    Toast.show(this.isMirrored ? 'Mode Teleprompter (Mirror) Aktif' : 'Mode Normal Aktif', 'info');
  },

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  },

    // ── CUSTOMIZER SETTINGS GETTER & SYNCHRONIZER ───────────────────────────
  getCustomizerSettings(target = 'viewer') {
    const key = 'mose_st_customizer_' + (target || 'viewer').toLowerCase();
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(key) || 'null');
    } catch(e) {}

    // Fallback check generic customizer
    if (!saved) {
      try {
        saved = JSON.parse(localStorage.getItem('mose_st_customizer') || 'null');
      } catch(e) {}
    }

    if (saved && saved.elements) return saved;

    return {
      target: target,
      aspectRatio: '16:9',
      bgColor: '#141416',
      bgType: 'color',
      fontFamily: 'IBM Plex Mono',
      blackoutColor: '#000000',
      elements: [
        { id: 'img', type: 'image', visible: true, text: 'STUDIO OS' },
        { id: 'txt1', type: 'text', visible: true, color: '#38bdf8' },
        { id: 'onair', type: 'onair', visible: false, text: 'ON AIR' },
        { id: 'combo', type: 'combo', visible: true, timer: '45:00', message: 'WAKTU HABIS' },
        { id: 'progress', type: 'progress', visible: true }
      ]
    };
  },

renderSpeakerDisplay() {
    const cust = this.getCustomizerSettings('viewer');
    const imgEl = (cust.elements && cust.elements.find(e => e.id === 'img')) || { visible: true };
    const txt1El = (cust.elements && cust.elements.find(e => e.id === 'txt1')) || { visible: true, color: '#38bdf8' };
    const onairEl = cust.elements && cust.elements.find(e => e.id === 'onair');
    const txt2El = cust.elements && cust.elements.find(e => e.id === 'txt2');
    const comboEl = (cust.elements && cust.elements.find(e => e.id === 'combo')) || { visible: true };
    const progEl = (cust.elements && cust.elements.find(e => e.id === 'progress')) || { visible: true };

    let bgStyle = `background: ${cust.bgColor || '#141416'};`;
    if (cust.bgImage) {
      bgStyle = `background-image: url('${cust.bgImage}'); background-size: cover; background-position: center;`;
    } else if (cust.bgType === 'gradient') {
      bgStyle = `background: ${cust.bgGradient || 'linear-gradient(135deg,#0f172a,#1e3a5f,#0f172a)'};`;
    } else if (cust.bgType === 'grid') {
      bgStyle = `background-color: ${cust.bgColor || '#0a0b10'}; background-image: url("data:image/svg+xml,%3Csvg width='28' height='28' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M14 9v10M9 14h10' stroke='%2332384e' stroke-width='1.2'/%3E%3C/svg%3E");`;
    }

    const chosenFont = cust.fontFamily || 'IBM Plex Mono';

    if (this.isBlackout) {
      return `
        <div style="background:${cust.blackoutColor || '#000000'}; width:100vw; height:100vh; display:flex; justify-content:center; align-items:center; position:fixed; top:0; left:0; z-index:99999;">
          <div style="position:absolute; top:12px; right:16px; display:flex; gap:8px;">
            <button class="btn btn-secondary btn-sm" onclick="StageTimerView.toggleBlackout()" title="Matikan Blackout">
              <span class="material-symbols-outlined" style="font-size:14px;">contrast</span> Matikan Blackout
            </button>
            <button class="btn btn-secondary btn-sm" onclick="StageTimerView.setView('cockpit')" title="Buka Room Control">
              <span class="material-symbols-outlined" style="font-size:14px;">tune</span> Controller Room
            </button>
          </div>
          <div style="font-family:var(--font-mono); font-size:14px; color:#222222; text-transform:uppercase; letter-spacing:0.2em;">
            [ SCREEN BLACKOUT MODE ACTIVE ]
          </div>
        </div>
      `;
    }

    // Full Message Takeover on Viewer Screen
    if (this.isFullMessageOnViewer && this.fullMessageText) {
      const formatted = this.formatTime(this.remainingSeconds);
      let msgColor = '#ffffff';
      let msgGlow = 'rgba(255,255,255,0.4)';
      if (this.fullMessageStyle === 'danger') {
        msgColor = '#ef4444';
        msgGlow = 'rgba(239,68,68,0.7)';
      } else if (this.fullMessageStyle === 'amber') {
        msgColor = '#f59e0b';
        msgGlow = 'rgba(245,158,11,0.7)';
      }

      return `
        <div style="background:#141416; width:100vw; height:100vh; display:flex; flex-direction:column; justify-content:center; align-items:center; padding:48px; text-align:center; position:fixed; top:0; left:0; z-index:99999; box-sizing:border-box;">
          <div style="position:absolute; top:16px; right:20px; display:flex; gap:8px; z-index:10;">
            <button class="btn btn-secondary btn-sm" onclick="StageTimerView.toggleFullMessageOnViewer(null)" title="Tutup Pesan Full">
              <span class="material-symbols-outlined" style="font-size:14px;">close</span> Kembali ke Timer
            </button>
            <button class="btn btn-secondary btn-sm" onclick="StageTimerView.setView('cockpit')" title="Buka Room Control">
              <span class="material-symbols-outlined" style="font-size:14px;">tune</span> Controller Room
            </button>
          </div>
          <div style="font-family:var(--font-mono); font-size:16px; font-weight:800; color:#888899; text-transform:uppercase; letter-spacing:0.2em; margin-bottom:24px;">
            STAGE PROMPTER MESSAGE
          </div>
          <div style="font-family:var(--font-display); font-size:clamp(48px, 9vw, 130px); font-weight:900; line-height:1.15; color:${msgColor}; text-shadow:0 0 80px ${msgGlow}; max-width:1400px; word-break:break-word;">
            ${this.fullMessageText}
          </div>
          <div style="position:absolute; bottom:24px; font-family:var(--font-mono); font-size:24px; color:#555566; font-weight:700;">
            ${formatted}
          </div>
        </div>
      `;
    }

    const curAgenda = this.agendaList[this.activeAgendaIndex] || this.agendaList[0] || { title: this.roomTitle || 'Room 1', durationSec: 0 };
    const formatted = this.formatTime(this.remainingSeconds);
    const isOvertime = this.remainingSeconds < 0;

    const totalSec = this.totalSeconds || (curAgenda ? curAgenda.durationSec : 2700) || 2700;
    const elapsed = Math.max(0, totalSec - this.remainingSeconds);
    const elapsedPct = Math.max(0, Math.min(100, (elapsed / totalSec) * 100)).toFixed(2);

    // Active message check (default shows WAKTU HABIS when danger/visible)
    const activeMsg = this.messagesList ? this.messagesList.find(m => m.visible) : null;
    const flashMsg = this.flashMessage && this.flashMessage.visible ? this.flashMessage : null;
    const displayMsg = activeMsg || flashMsg;

    let msgText = '';
    let msgColor = '#f87171';
    let hasMsg = false;

    if (displayMsg && displayMsg.text) {
      hasMsg = true;
      msgText = displayMsg.text;
      if (displayMsg.style === 'danger' || msgText === 'WAKTU HABIS') {
        msgColor = '#e05d52';
      } else if (displayMsg.style === 'amber') {
        msgColor = '#fbbf24';
      } else if (displayMsg.style === 'success') {
        msgColor = '#34d399';
      } else if (displayMsg.style === 'info') {
        msgColor = '#38bdf8';
      } else {
        msgColor = '#e05d52';
      }
    } else if (isOvertime) {
      hasMsg = true;
      msgText = 'WAKTU HABIS';
      msgColor = '#e05d52';
    }

    const timerColor = isOvertime ? '#ef4444' : '#ffffff';

    return `
      <style>
        @keyframes overtimePulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.55; }
        }
        .viewer-ghost-btn {
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.15);
          border-radius: 6px;
          color: #94a3b8;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .viewer-ghost-btn:hover {
          background: rgba(255, 255, 255, 0.25);
          color: #ffffff;
        }
      </style>

      <div id="stagetimer-viewer-container" style="
        ${bgStyle}
        width: 100vw;
        height: 100vh;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        position: fixed;
        top: 0;
        left: 0;
        z-index: 99999;
        box-sizing: border-box;
        overflow: hidden;
        font-family: '${chosenFont}', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Inter', sans-serif;
        ${this.isMirrored ? 'transform: scaleX(-1);' : ''}
      ">

        <!-- TOP BAR: Logo (Left) | Title & OnAir (Center) | Controls (Right) -->
        <div style="
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: clamp(14px, 2.2vh, 26px) clamp(18px, 2.8vw, 40px);
          width: 100%;
          box-sizing: border-box;
          z-index: 20;
          flex-shrink: 0;
        ">
          <!-- Left: Brand Logo -->
          ${imgEl.visible !== false ? `
            <div style="display: flex; align-items: center; gap: 8px; flex: 1;">
              ${imgEl.logoDataUrl ? `
                <img src="${imgEl.logoDataUrl}" style="max-height: clamp(28px, 4.5vh, 56px); max-width: 200px; object-fit: contain;" alt="Logo">
              ` : `
                <div style="width: 26px; height: 26px; border-radius: 50%; background: linear-gradient(135deg, #06b6d4, #10b981); display: flex; align-items: center; justify-content: center; box-shadow: 0 0 10px rgba(6,182,212,0.35);">
                  <span style="width: 9px; height: 9px; border-radius: 50%; background: #ffffff;"></span>
                </div>
                <span style="font-size: clamp(16px, 1.8vw, 22px); font-weight: 800; color: #ffffff; letter-spacing: -0.02em;">Studio<span style="color: #38bdf8;">OS</span></span>
              `}
            </div>
          ` : '<div style="flex: 1;"></div>'}

          <!-- Center: Title & On-Air Indicator -->
          <div style="flex: 2; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;">
            ${onairEl && onairEl.visible ? `
              <div style="border: 1px solid #166534; background: rgba(34,197,94,0.22); color: #22c55e; font-family: var(--font-mono); font-weight: 800; font-size: clamp(10px, 1.1vw, 14px); padding: 3px 12px; border-radius: 5px; letter-spacing: 0.08em; display: flex; align-items: center; gap: 6px; box-shadow: 0 0 12px rgba(34,197,94,0.3);">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: #22c55e; box-shadow: 0 0 8px #22c55e;"></span>
                ON AIR
              </div>
            ` : ''}
            ${txt1El.visible !== false ? `
              <div id="speaker-session-title" style="
                font-size: clamp(14px, 2.5vw, 44px);
                font-weight: 800;
                color: ${txt1El.color || '#38bdf8'};
                text-transform: uppercase;
                letter-spacing: 0.05em;
                text-align: center;
                white-space: normal;
                word-break: break-word;
                overflow: visible;
                line-height: 1.15;
              ">
                ${curAgenda.title}
              </div>
            ` : ''}
          </div>

          <!-- Right: Controls -->
          <div style="display: flex; align-items: center; justify-content: flex-end; gap: 6px; flex: 1;">
            <button class="viewer-ghost-btn" onclick="StageTimerView.toggleAgendaDrawer()" title="Daftar Agenda (Grid)">
              <span class="material-symbols-outlined" style="font-size: 16px;">grid_view</span>
            </button>
            <button class="viewer-ghost-btn" onclick="StageTimerView.setView('cockpit')" title="Kembali ke Controller">
              <span class="material-symbols-outlined" style="font-size: 16px;">tune</span>
            </button>
            <button class="viewer-ghost-btn" onclick="StageTimerView.toggleMirror()" title="Flip / Mirror Display (Teleprompter Mode)">
              <span class="material-symbols-outlined" style="font-size: 16px;">flip</span>
            </button>
            <button class="viewer-ghost-btn" onclick="StageTimerView.toggleFullscreen()" title="Layar Penuh (Fullscreen)">
              <span class="material-symbols-outlined" style="font-size: 16px;">fullscreen</span>
            </button>
          </div>
        </div>

        <!-- CENTER AREA: Giant Timer + Message Combo -->
        <div style="
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 0 clamp(16px, 4vw, 60px);
          position: relative;
          box-sizing: border-box;
          margin-top: -12px;
          z-index: 10;
        ">
          ${txt2El && txt2El.visible ? `
            <div style="font-size: clamp(13px, 1.5vw, 22px); font-weight: 700; color: ${txt2El.color || '#f59e0b'}; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px;">
              ${txt2El.text || curAgenda.speaker || ''}
            </div>
          ` : ''}

          <!-- Giant Countdown Digits -->
          ${comboEl && comboEl.visible !== false ? `
            <div id="speaker-timer-digits" style="
              font-family: '${chosenFont}', monospace;
              font-variant-numeric: tabular-nums;
              font-size: clamp(130px, 23vw, 310px);
              font-weight: 800;
              color: ${timerColor};
              letter-spacing: -0.03em;
              line-height: 0.92;
              text-align: center;
              text-shadow: 0 4px 30px rgba(0,0,0,0.4);
              ${isOvertime ? 'animation: overtimePulse 0.85s infinite;' : ''}
            ">
              ${formatted}
            </div>

            <!-- Giant Message Below Timer -->
            <div id="speaker-message-text" style="
              font-family: var(--font-display);
              font-size: clamp(52px, 10.5vw, 150px);
              font-weight: 800;
              color: ${msgColor};
              text-transform: uppercase;
              letter-spacing: 0.02em;
              line-height: 1.0;
              text-align: center;
              margin-top: clamp(8px, 1.8vw, 24px);
              max-width: 95vw;
              word-break: break-word;
              display: ${hasMsg ? 'block' : 'none'};
            ">
              ${msgText}
            </div>
          ` : ''}
        </div>

        <!-- BOTTOM: Segmented Progress Bar -->
        ${progEl && progEl.visible !== false ? `
          <div style="
            position: fixed;
            bottom: 0;
            left: 0;
            width: 100vw;
            height: clamp(28px, 4vh, 40px);
            background: #0e1015;
            overflow: hidden;
            z-index: 50;
          ">
            <div style="position: absolute; inset: 0; display: flex; width: 100%; height: 100%;">
              <div style="flex: 0.95; background: #22c55e;"></div>
              <div style="flex: 0.025; background: #eab308;"></div>
              <div style="flex: 0.025; background: #ef4444;"></div>
            </div>
            <div id="viewer-elapsed-cover" style="
              position: absolute;
              top: 0;
              left: 0;
              height: 100%;
              width: ${elapsedPct}%;
              background: ${cust.bgColor || '#0e1015'};
              border-right: 4px solid #ffffff;
              transform: skewX(-24deg);
              transform-origin: bottom left;
              transition: width 1s linear;
              ${isOvertime ? 'display:none;' : ''}
            "></div>
            <div id="viewer-overtime-bar" style="
              position: absolute;
              inset: 0;
              background: #ef4444;
              animation: overtimePulse 0.75s infinite;
              display: ${isOvertime ? 'block' : 'none'};
            "></div>
          </div>
        ` : ''}

        ${this.renderAgendaDrawerMarkup()}
      </div>
    `;
  },
  setModeratorLayout(mode) {
    this.moderatorLayoutMode = mode;
    App.render();
  },

  renderModeratorView() {
    const curAgenda = this.agendaList[this.activeAgendaIndex] || this.agendaList[0] || { title: 'Belum Ada Agenda', speaker: '-', durationSec: 0, cueTime: '00:00' };
    const nextAgenda = this.agendaList[this.activeAgendaIndex + 1] || null;
    const formatted = this.formatTime(this.remainingSeconds);
    const isOvertime = this.remainingSeconds < 0;

    const totalSec = this.totalSeconds || (curAgenda ? curAgenda.durationSec : 2700) || 2700;
    const elapsed = Math.max(0, totalSec - this.remainingSeconds);
    const elapsedPct = Math.max(0, Math.min(100, (elapsed / totalSec) * 100)).toFixed(2);

    let timerColor = '#10b981';
    if (this.remainingSeconds <= 300 && this.remainingSeconds > 60) timerColor = '#f59e0b';
    else if (this.remainingSeconds <= 60 || isOvertime) timerColor = '#ef4444';

    // Real-time Clock (e.g. 4:24)
    const now = new Date();
    const clockStr = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;

    // Active message check
    const activeMsg = this.messagesList ? this.messagesList.find(m => m.visible) : null;
    const flashMsg = this.flashMessage && this.flashMessage.visible ? this.flashMessage : null;
    const displayMsg = activeMsg || flashMsg;
    const hasActiveMsg = !!(displayMsg && displayMsg.text && displayMsg.visible);
    const msgText = (displayMsg && displayMsg.text) ? displayMsg.text : 'WAKTU HABIS';
    let msgColor = '#e05d52';
    if (displayMsg) {
      if (displayMsg.color === 'green' || displayMsg.style === 'success') msgColor = '#10b981';
      else if (displayMsg.color === 'amber' || displayMsg.style === 'amber') msgColor = '#f59e0b';
      else if (displayMsg.color === 'white' || displayMsg.style === 'white') msgColor = '#ffffff';
      else if (displayMsg.color === 'red' || displayMsg.style === 'danger') msgColor = '#e05d52';
      else if (displayMsg.color) msgColor = displayMsg.color;
    }
    const isMsgBold = displayMsg ? !!displayMsg.bold : false;
    const isMsgUpper = displayMsg ? (displayMsg.size === 'uppercase') : false;

    // Shared Header bar for Moderator View
    const topBarHtml = `
      <div style="
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px 36px;
        width: 100%;
        box-sizing: border-box;
        flex-shrink: 0;
        border-bottom: 1px solid #1a1e2b;
        background: #090c14;
      ">
        <!-- Left: Studio OS Branding & Title -->
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 28px; height: 28px; border-radius: 50%; background: linear-gradient(135deg, #06b6d4, #10b981); display: flex; align-items: center; justify-content: center; box-shadow: 0 0 12px rgba(6,182,212,0.4);">
            <span style="width: 10px; height: 10px; border-radius: 50%; background: #ffffff;"></span>
          </div>
          <div>
            <h2 style="font-family:var(--font-display); font-size:20px; font-weight:800; color:#38bdf8; margin:0; letter-spacing:0.02em;">
              MODERATOR &amp; SHOW RUNNER CUE MONITOR
            </h2>
            <div style="font-family:var(--font-mono); font-size:11px; color:#94a3b8; letter-spacing:0.05em; margin-top:2px;">
              MODERATOR VIEW &middot; LIVE SEQUENCE TRACKER
            </div>
          </div>
        </div>

        <!-- Center: Dual Layout Switcher (Cue Monitor vs Stage & Messages) -->
        <div style="display: flex; background: #131722; padding: 3px; border-radius: 8px; border: 1px solid #232a3d; gap: 4px;">
          <button onclick="StageTimerView.setModeratorLayout('cue')" style="
            background: ${this.moderatorLayoutMode === 'cue' ? '#2563eb' : 'transparent'};
            color: ${this.moderatorLayoutMode === 'cue' ? '#ffffff' : '#94a3b8'};
            border: none;
            border-radius: 6px;
            padding: 6px 14px;
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 6px;
            transition: all 0.15s ease;
          ">
            <span class="material-symbols-outlined" style="font-size: 15px;">desktop_windows</span>
            <span>Cue Monitor</span>
          </button>
          <button onclick="StageTimerView.setModeratorLayout('messages')" style="
            background: ${this.moderatorLayoutMode === 'messages' ? '#2563eb' : 'transparent'};
            color: ${this.moderatorLayoutMode === 'messages' ? '#ffffff' : '#94a3b8'};
            border: none;
            border-radius: 6px;
            padding: 6px 14px;
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 6px;
            transition: all 0.15s ease;
          ">
            <span class="material-symbols-outlined" style="font-size: 15px;">chat</span>
            <span>Stage &amp; Messages</span>
          </button>
        </div>

        <!-- Right: Actions & Clock -->
        <div style="display: flex; align-items: center; gap: 10px;">
          <button onclick="StageTimerView.toggleAgendaDrawer()" class="moderator-ghost-btn" title="Daftar Agenda (Drawer)">
            <span class="material-symbols-outlined" style="font-size: 16px;">grid_view</span>
          </button>
          <button class="btn btn-secondary btn-sm" onclick="StageTimerView.setView('cockpit')" style="background:#161922; border:1px solid #282c3d; color:#ffffff; font-size:12px; font-weight:700; padding:7px 14px; border-radius:6px; display:flex; align-items:center; gap:6px; cursor:pointer;" title="Kembali ke Controller">
            <span class="material-symbols-outlined" style="font-size: 15px; color: #38bdf8;">tune</span>
            <span>Controller Room</span>
          </button>
          <button class="moderator-ghost-btn" onclick="StageTimerView.toggleFullscreen()" title="Layar Penuh">
            <span class="material-symbols-outlined" style="font-size: 16px;">fullscreen</span>
          </button>
          <span id="moderator-realtime-clock" style="
            font-family: var(--font-mono);
            font-size: 24px;
            font-weight: 800;
            color: #ffffff;
            margin-left: 10px;
            letter-spacing: -0.02em;
            font-variant-numeric: tabular-nums;
          ">${clockStr}</span>
        </div>
      </div>
    `;

    // ── LAYOUT 1: CUE MONITOR (2-CARD FULL SCREEN - MATCHING SCREENSHOT 1) ──
    if (this.moderatorLayoutMode === 'cue') {
      return `
        <style>
          .moderator-ghost-btn {
            background: rgba(255, 255, 255, 0.05);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 6px;
            color: #94a3b8;
            width: 32px;
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.15s ease;
          }
          .moderator-ghost-btn:hover {
            background: rgba(255, 255, 255, 0.2);
            color: #ffffff;
          }
        </style>

        <div id="stagetimer-moderator-container" style="
          background: #06080d;
          width: 100vw;
          height: 100vh;
          display: flex;
          flex-direction: column;
          position: fixed;
          top: 0;
          left: 0;
          z-index: 99999;
          box-sizing: border-box;
          overflow: hidden;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Inter', sans-serif;
          color: #ffffff;
        ">
          ${topBarHtml}

          <!-- 2-CARD GRID: Exact match to User Screenshot 1 -->
          <div style="
            flex: 1;
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 28px;
            padding: 28px 36px;
            box-sizing: border-box;
            overflow: hidden;
          ">
            <!-- CARD 1: ON AIR / ACTIVE SESSION -->
            <div style="
              background: #0c0f17;
              border: 1px solid #1e2436;
              border-left: 5px solid ${timerColor};
              border-radius: 12px;
              padding: 34px 36px 28px;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              box-shadow: 0 16px 40px rgba(0,0,0,0.5);
              position: relative;
              overflow: hidden;
            ">
              <div>
                <!-- ON AIR Badge -->
                <div style="
                  display: inline-flex;
                  align-items: center;
                  gap: 6px;
                  background: rgba(239, 68, 68, 0.15);
                  border: 1px solid rgba(239, 68, 68, 0.4);
                  color: #ef4444;
                  font-family: var(--font-mono);
                  font-size: 11px;
                  font-weight: 900;
                  letter-spacing: 0.08em;
                  padding: 4px 12px;
                  border-radius: 4px;
                  margin-bottom: 18px;
                ">
                  <span style="width: 7px; height: 7px; border-radius: 50%; background: #ef4444; ${this.isRunning ? 'animation: pulse 1s infinite;' : ''}"></span>
                  <span>ON AIR / ACTIVE SESSION</span>
                </div>

                <!-- Title -->
                <h2 id="moderator-active-title" style="
                  font-family: var(--font-display);
                  font-size: clamp(26px, 3.2vw, 42px);
                  font-weight: 900;
                  color: #ffffff;
                  margin: 0 0 10px;
                  line-height: 1.15;
                  text-transform: uppercase;
                  letter-spacing: 0.02em;
                ">${curAgenda.title}</h2>

                <!-- Presenter -->
                <div style="
                  font-size: clamp(15px, 1.5vw, 19px);
                  color: #f59e0b;
                  font-weight: 700;
                  margin-bottom: 16px;
                ">
                  Presenter: <span id="moderator-active-speaker" style="color: #fde68a;">${curAgenda.speaker || 'Tim Pemateri'}</span>
                </div>
              </div>

              <!-- Giant Digits (Matches Screenshot 1) -->
              <div>
                <div id="moderator-timer-digits" style="
                  font-family: var(--font-mono);
                  font-size: clamp(76px, 8.5vw, 130px);
                  font-weight: 900;
                  color: ${timerColor};
                  letter-spacing: -0.02em;
                  line-height: 0.95;
                  margin: 10px 0 20px;
                  font-variant-numeric: tabular-nums;
                  text-shadow: 0 0 35px ${timerColor}33;
                ">${formatted}</div>

                <!-- Progress Bar -->
                <div style="width: 100%; height: 8px; background: #181d2c; border-radius: 4px; overflow: hidden;">
                  <div id="moderator-elapsed-bar" style="
                    height: 100%;
                    width: ${elapsedPct}%;
                    background: ${timerColor};
                    border-radius: 4px;
                    transition: width 1s linear;
                  "></div>
                </div>
              </div>
            </div>

            <!-- CARD 2: NEXT UPCOMING SESSION -->
            <div style="
              background: #0c0f17;
              border: 1px solid #1e2436;
              border-left: 5px solid #0284c7;
              border-radius: 12px;
              padding: 34px 36px;
              display: flex;
              flex-direction: column;
              justify-content: flex-start;
              box-shadow: 0 16px 40px rgba(0,0,0,0.5);
            ">
              <!-- Next Upcoming Badge -->
              <div style="
                display: inline-flex;
                align-items: center;
                gap: 6px;
                background: rgba(2, 132, 199, 0.15);
                border: 1px solid rgba(2, 132, 199, 0.4);
                color: #38bdf8;
                font-family: var(--font-mono);
                font-size: 11px;
                font-weight: 900;
                letter-spacing: 0.08em;
                padding: 4px 12px;
                border-radius: 4px;
                margin-bottom: 18px;
                align-self: flex-start;
              ">
                <span class="material-symbols-outlined" style="font-size: 13px; color: #38bdf8;">upcoming</span>
                <span>NEXT UPCOMING SESSION</span>
              </div>

              ${nextAgenda ? `
                <h2 id="moderator-next-title" style="
                  font-family: var(--font-display);
                  font-size: clamp(24px, 2.8vw, 36px);
                  font-weight: 800;
                  color: #e2e8f0;
                  margin: 0 0 12px;
                  line-height: 1.2;
                  text-transform: uppercase;
                  letter-spacing: 0.02em;
                ">${nextAgenda.title}</h2>

                <div style="font-size: 17px; color: #94a3b8; font-weight: 600; margin-bottom: 16px;">
                  Presenter: <b id="moderator-next-speaker" style="color: #ffffff;">${nextAgenda.speaker}</b>
                </div>

                <div style="display: inline-flex; align-items: center; gap: 12px; background: #141724; border: 1px solid #232a3d; padding: 12px 18px; border-radius: 8px; margin-top: 14px; align-self: flex-start;">
                  <span style="font-size: 13.5px; color: #94a3b8;">Alokasi Durasi:</span>
                  <span id="moderator-next-duration" style="font-family: var(--font-mono); font-size: 16px; font-weight: 800; color: #38bdf8;">
                    ${nextAgenda.cueTime || this.formatTime(nextAgenda.durationSec)}
                  </span>
                </div>
              ` : `
                <div id="moderator-next-title" style="
                  font-size: 18px;
                  color: #64748b;
                  font-style: italic;
                  margin-top: 28px;
                  line-height: 1.6;
                ">
                  Ini adalah agenda sesi terakhir. Tidak ada sesi berikutnya.
                </div>
              `}
            </div>
          </div>

          ${this.renderAgendaDrawerMarkup()}
        </div>
      `;
    }

    // ── LAYOUT 2: STAGE & MESSAGES (2-COLUMN MESSAGES PANEL) ──────────────────
    return `
      <style>
        .moderator-ghost-btn {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 6px;
          color: #94a3b8;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .moderator-ghost-btn:hover {
          background: rgba(255, 255, 255, 0.2);
          color: #ffffff;
        }
        .moderator-fmt-btn {
          background: transparent;
          border: none;
          padding: 2px 4px;
          cursor: pointer;
          font-weight: 800;
          font-size: 13px;
          line-height: 1;
        }
      </style>

      <div id="stagetimer-moderator-container" style="
        background: #141416;
        width: 100vw;
        height: 100vh;
        display: flex;
        flex-direction: column;
        position: fixed;
        top: 0;
        left: 0;
        z-index: 99999;
        box-sizing: border-box;
        overflow: hidden;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Inter', sans-serif;
        color: #ffffff;
      ">
        ${topBarHtml}

        <!-- MAIN SPLIT CONTENT: Left (Timer & Agenda) | Right (Messages Panel) -->
        <div style="
          flex: 1;
          display: grid;
          grid-template-columns: 42% 58%;
          gap: 32px;
          padding: 12px 36px 24px;
          box-sizing: border-box;
          overflow: hidden;
        ">

          <!-- LEFT COLUMN: Live Speaker Display Preview + Agenda List -->
          <div style="display: flex; flex-direction: column; overflow: hidden;">
            
            <!-- Live Speaker Preview Card -->
            <div style="
              background: transparent;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              padding: 4px 0 16px;
              flex-shrink: 0;
            ">
              <!-- Session Title (Cyan) -->
              <div id="moderator-stage-title" style="
                font-size: clamp(16px, 1.8vw, 24px);
                font-weight: 800;
                color: #38bdf8;
                text-transform: uppercase;
                letter-spacing: 0.04em;
                margin-bottom: 2px;
                text-align: center;
              ">
                ${curAgenda.title}
              </div>

              <!-- Giant Timer Digits -->
              <div id="speaker-timer-digits" style="
                font-size: clamp(56px, 6.8vw, 92px);
                font-weight: 800;
                color: ${timerColor};
                letter-spacing: -0.03em;
                line-height: 0.95;
                margin: 4px 0 6px;
                font-variant-numeric: tabular-nums;
                text-align: center;
              ">
                ${formatted}
              </div>

              <!-- Message Text -->
              <div id="speaker-message-text" style="
                font-size: clamp(28px, 4.0vw, 62px);
                font-weight: ${isMsgBold ? '900' : '800'};
                color: ${msgColor};
                text-transform: ${isMsgUpper ? 'uppercase' : 'none'};
                letter-spacing: 0.02em;
                line-height: 1.0;
                margin-bottom: 16px;
                text-align: center;
                display: ${hasActiveMsg ? 'block' : 'none'};
              ">
                ${msgText}
              </div>

              <!-- Segmented Progress Bar with Playhead Inverted Triangle Marker -->
              <div style="
                width: 100%;
                height: 16px;
                background: #0e1015;
                border-radius: 3px;
                position: relative;
                overflow: visible;
                display: flex;
              ">
                <div style="flex: 0.95; background: #22c55e; border-radius: 3px 0 0 3px;"></div>
                <div style="flex: 0.025; background: #eab308;"></div>
                <div style="flex: 0.025; background: #ef4444; border-radius: 0 3px 3px 0;"></div>

                <!-- Playhead Downward Triangle Marker -->
                <div id="moderator-playhead-marker" style="
                  position: absolute;
                  top: -13px;
                  left: ${elapsedPct}%;
                  transform: translateX(-50%);
                  color: #ffffff;
                  font-size: 14px;
                  line-height: 1;
                  pointer-events: none;
                  transition: left 1s linear;
                ">▼</div>
              </div>
            </div>

            <!-- Agenda List Items -->
            <div style="
              flex: 1;
              display: flex;
              flex-direction: column;
              gap: 10px;
              overflow-y: auto;
              padding-right: 6px;
              margin-top: 12px;
            ">
              ${this.agendaList.map((ag, idx) => {
                const isActive = idx === this.activeAgendaIndex;
                const durMin = Math.round(ag.durationSec / 60);
                return `
                  <div onclick="StageTimerView.jumpToAgenda(${idx})" style="
                    background: ${isActive ? '#2563eb' : '#181a20'};
                    border: 1px solid ${isActive ? '#3b82f6' : '#262938'};
                    border-radius: 6px;
                    display: flex;
                    align-items: center;
                    cursor: pointer;
                    transition: all 0.15s ease;
                    overflow: hidden;
                  " onmouseover="if(!${isActive}) this.style.background='#1f222c'" onmouseout="if(!${isActive}) this.style.background='#181a20'">
                    <!-- Number Badge -->
                    <div style="
                      background: ${isActive ? '#1d4ed8' : '#222532'};
                      border-right: 1px solid ${isActive ? '#3b82f6' : '#282c3d'};
                      width: 48px;
                      min-height: 52px;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                      font-size: 16px;
                      font-weight: 800;
                      color: ${isActive ? '#ffffff' : '#94a3b8'};
                      flex-shrink: 0;
                    ">
                      ${idx + 1}
                    </div>
                    <!-- Title & Duration -->
                    <div style="padding: 6px 16px; display: flex; flex-direction: column; flex: 1; overflow: hidden;">
                      <div style="
                        font-size: 14.5px;
                        font-weight: 800;
                        color: #ffffff;
                        text-transform: uppercase;
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                        letter-spacing: 0.02em;
                      ">
                        ${ag.title}
                      </div>
                      <div style="
                        font-size: 12px;
                        color: ${isActive ? '#bfdbfe' : '#64748b'};
                        font-weight: 600;
                        margin-top: 2px;
                      ">
                        ${durMin}m
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

          </div>

          <!-- RIGHT COLUMN: Messages Prompter Controller -->
          <div style="display: flex; flex-direction: column; overflow: hidden;">
            
            <!-- Messages Header (Title + On Air + Flash button) -->
            <div style="
              display: flex;
              align-items: center;
              justify-content: space-between;
              padding-bottom: 12px;
              flex-shrink: 0;
            ">
              <span style="font-size: 13.5px; font-weight: 700; color: #94a3b8;">Messages</span>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="font-size: 11.5px; font-weight: 700; color: ${this.isRunning ? '#22c55e' : '#94a3b8'};">On Air</span>
                <button onclick="StageTimerView.toggleFlashVisibility()" style="
                  background: #1e2029;
                  border: 1px solid #2e3244;
                  color: ${this.flashMessage.visible ? '#fbbf24' : '#94a3b8'};
                  border-radius: 5px;
                  padding: 4px 10px;
                  font-size: 11px;
                  font-weight: 700;
                  cursor: pointer;
                  display: flex;
                  align-items: center;
                  gap: 4px;
                " title="Flash active message to prompter">
                  ⚡ Flash
                </button>
              </div>
            </div>

            <!-- Messages Cards List with Drag and Drop Reordering -->
            <div style="
              flex: 1;
              display: flex;
              flex-direction: column;
              gap: 14px;
              overflow-y: auto;
              padding-right: 6px;
            ">
              ${(this.messagesList || []).map((msg, idx) => {
                const isLive = msg.visible;
                const textColor = msg.color === 'green' ? '#10b981' : (msg.color === 'amber' ? '#f59e0b' : (msg.color === 'white' ? '#ffffff' : (isLive ? '#ef4444' : '#e2e8f0')));
                return `
                  <div class="stagetimer-draggable-message"
                       data-idx="${idx}"
                       draggable="true"
                       ondragstart="StageTimerView.onMessageDragStart(event, ${idx})"
                       ondragover="StageTimerView.onMessageDragOver(event, ${idx})"
                       ondragleave="StageTimerView.onMessageDragLeave(event)"
                       ondrop="StageTimerView.onMessageDrop(event, ${idx})"
                       ondragend="StageTimerView.onMessageDragEnd(event)"
                       style="
                    background: ${isLive ? '#141416' : '#181a20'};
                    border: 1.5px solid ${isLive ? '#dc2626' : '#282c3d'};
                    border-radius: 6px;
                    overflow: hidden;
                    box-sizing: border-box;
                    transition: border 0.15s ease, opacity 0.15s ease;
                  ">
                    <!-- Text Row with Drag Handle & Number -->
                    <div style="display: flex; align-items: center; padding: 10px 14px 8px; gap: 8px;">
                      <div style="display: flex; align-items: center; gap: 4px; cursor: grab;" title="Tarik untuk memindahkan urutan pesan">
                        <span class="material-symbols-outlined" style="font-size: 16px; color: #64748b;">drag_indicator</span>
                        <span style="
                          font-size: 12px;
                          font-weight: 800;
                          color: ${isLive ? '#ef4444' : '#64748b'};
                          width: 14px;
                        ">${idx + 1}</span>
                      </div>
                      <input type="text" value="${msg.text && msg.text !== 'New message...' && msg.text !== 'Enter message ...' && msg.text !== 'New message' && msg.text !== 'Enter message...' ? msg.text : ''}" placeholder="Enter message ..." oninput="StageTimerView.updateMessageItemText(${idx}, this.value)" style="
                        flex: 1;
                        background: transparent;
                        border: none;
                        color: ${textColor};
                        font-size: 14px;
                        font-weight: ${msg.bold ? '800' : '600'};
                        text-transform: ${msg.size === 'uppercase' ? 'uppercase' : 'none'};
                        letter-spacing: 0.02em;
                        outline: none;
                      ">
                      <button onclick="StageTimerView.deleteMessageItem(${idx})" style="
                        background: transparent;
                        border: none;
                        color: #64748b;
                        cursor: pointer;
                        padding: 2px;
                        display: flex;
                        align-items: center;
                      " title="Hapus pesan" onmouseover="this.style.color='#ef4444'" onmouseout="this.style.color='#64748b'">
                        <span class="material-symbols-outlined" style="font-size: 16px;">close</span>
                      </button>
                    </div>

                    <!-- Bottom Bar: Colors & Tools (Left) | Eye / Fullscreen / Actions (Right) -->
                    <div style="
                      display: flex;
                      align-items: center;
                      justify-content: space-between;
                      padding: 6px 14px 8px;
                      background: rgba(0, 0, 0, 0.2);
                      border-top: 1px solid rgba(255, 255, 255, 0.04);
                    ">
                      <!-- Left: Color Pickers + Formatting Toggles -->
                      <div style="display: flex; align-items: center; gap: 6px;">
                        <button onclick="StageTimerView.setMessageColor(${idx}, 'red')" style="
                          width: 16px;
                          height: 16px;
                          border-radius: 50%;
                          background: #ef4444;
                          border: ${msg.color === 'red' || (!msg.color && isLive) ? '2px solid #ffffff' : 'none'};
                          cursor: pointer;
                        " title="Merah"></button>
                        <button onclick="StageTimerView.setMessageColor(${idx}, 'amber')" style="
                          width: 16px;
                          height: 16px;
                          border-radius: 50%;
                          background: #f59e0b;
                          border: ${msg.color === 'amber' ? '2px solid #ffffff' : 'none'};
                          cursor: pointer;
                        " title="Kuning"></button>
                        <button onclick="StageTimerView.setMessageColor(${idx}, 'green')" style="
                          width: 16px;
                          height: 16px;
                          border-radius: 50%;
                          background: #10b981;
                          border: ${msg.color === 'green' ? '2px solid #ffffff' : 'none'};
                          cursor: pointer;
                        " title="Hijau"></button>
                        <button onclick="StageTimerView.setMessageColor(${idx}, 'white')" style="
                          width: 16px;
                          height: 16px;
                          border-radius: 50%;
                          background: #ffffff;
                          border: ${msg.color === 'white' ? '2px solid #38bdf8' : 'none'};
                          cursor: pointer;
                        " title="Putih"></button>

                        <div style="width: 1px; height: 14px; background: #2e3244; margin: 0 4px;"></div>

                        <!-- Bold Toggle -->
                        <button class="moderator-fmt-btn" onclick="StageTimerView.toggleMessageBold(${idx})" style="color: ${msg.bold ? '#38bdf8' : '#64748b'};" title="Tebal (Bold)">
                          B
                        </button>
                        <!-- Uppercase Toggle -->
                        <button class="moderator-fmt-btn" onclick="StageTimerView.toggleMessageUppercase(${idx})" style="color: ${msg.size === 'uppercase' ? '#38bdf8' : '#64748b'}; font-size: 11px;" title="Huruf Besar (Uppercase)">
                          AA
                        </button>
                      </div>

                      <!-- Right: Eye Visibility Toggle + Fullscreen Takeover -->
                      <div style="display: flex; align-items: center; gap: 8px;">
                        <button onclick="StageTimerView.toggleMessageVisibility(${idx})" style="
                          background: ${isLive ? '#dc2626' : '#222532'};
                          border: 1px solid ${isLive ? '#ef4444' : '#2e3346'};
                          color: #ffffff;
                          border-radius: 4px;
                          padding: 4px 8px;
                          cursor: pointer;
                          display: flex;
                          align-items: center;
                          gap: 4px;
                          font-size: 11px;
                          font-weight: 700;
                        " title="${isLive ? 'Sembunyikan dari layar' : 'Tampilkan ke panggung'}">
                          <span class="material-symbols-outlined" style="font-size: 14px;">${isLive ? 'visibility' : 'visibility_off'}</span>
                          <span>${isLive ? 'ON AIR' : 'SHOW'}</span>
                        </button>

                        <button onclick="StageTimerView.showFullMessageOnViewer(${idx})" style="
                          background: ${this.isFullMessageOnViewer && this.fullMessageActiveIndex === idx ? '#0284c7' : '#1a1d26'};
                          border: 1px solid #282c3d;
                          color: ${this.isFullMessageOnViewer && this.fullMessageActiveIndex === idx ? '#ffffff' : '#94a3b8'};
                          border-radius: 4px;
                          padding: 4px 6px;
                          cursor: pointer;
                          display: flex;
                          align-items: center;
                        " title="Full Screen Takeover di Panggung">
                          <span class="material-symbols-outlined" style="font-size: 16px;">fullscreen</span>
                        </button>
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}

              <!-- + Add Message Button -->
              <div style="display: flex; justify-content: center; margin-top: 10px;">
                <button onclick="StageTimerView.addNewMessage()" style="
                  background: #181a22;
                  border: 1px solid #2e3244;
                  color: #cbd5e1;
                  border-radius: 6px;
                  padding: 8px 24px;
                  font-size: 13px;
                  font-weight: 700;
                  cursor: pointer;
                  display: flex;
                  align-items: center;
                  gap: 6px;
                  transition: all 0.15s ease;
                " onmouseover="this.style.background='#222634'" onmouseout="this.style.background='#181a22'">
                  + Add Message
                </button>
              </div>
            </div>

          </div>

        </div>

        ${this.renderAgendaDrawerMarkup()}
      </div>
    `;
  },

  // -------------------------------------------------------------------------
  // 4. AGENDA VIEW DISPLAY (MATCHING USER SCREENSHOT)
  // -------------------------------------------------------------------------
  renderAgendaView() {
    const now = new Date();
    const clockStr = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;

    return `
      <style>
        .agenda-ghost-btn {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 6px;
          color: #94a3b8;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .agenda-ghost-btn:hover {
          background: rgba(255, 255, 255, 0.2);
          color: #ffffff;
        }
      </style>

      <div id="stagetimer-agenda-container" style="
        background: #141416;
        width: 100vw;
        height: 100vh;
        display: flex;
        flex-direction: column;
        position: fixed;
        top: 0;
        left: 0;
        z-index: 99999;
        box-sizing: border-box;
        overflow: hidden;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Inter', sans-serif;
        color: #ffffff;
      ">

        <!-- TOP BAR: Logo (Left) | Room Title (Center) | Controls + Clock (Right) -->
        <div style="
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 14px 32px;
          width: 100%;
          box-sizing: border-box;
          flex-shrink: 0;
        ">
          <!-- Left: Studio OS Brand Logo -->
          <div style="display: flex; align-items: center; gap: 8px; width: 220px;">
            <div style="width: 26px; height: 26px; border-radius: 50%; background: linear-gradient(135deg, #06b6d4, #10b981); display: flex; align-items: center; justify-content: center; box-shadow: 0 0 10px rgba(6,182,212,0.35);">
              <span style="width: 9px; height: 9px; border-radius: 50%; background: #ffffff;"></span>
            </div>
            <span style="font-size: 19px; font-weight: 800; color: #ffffff; letter-spacing: -0.02em;">Studio<span style="color: #38bdf8;">OS</span></span>
          </div>

          <div style="
            font-size: 26px;
            font-weight: 800;
            color: #ffffff;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            text-align: center;
            flex: 1;
          ">
            ${this.roomTitle || 'Room 1'}
          </div>

          <!-- Right: Ghost Icon Controls + Big Real-Time Clock -->
          <div style="display: flex; align-items: center; justify-content: flex-end; gap: 8px; width: 220px;">
            <button class="agenda-ghost-btn" onclick="StageTimerView.setView('cockpit')" title="Daftar Agenda">
              <span class="material-symbols-outlined" style="font-size: 16px;">grid_view</span>
            </button>
            <button class="agenda-ghost-btn" onclick="StageTimerView.setView('cockpit')" title="Kembali ke Controller">
              <span class="material-symbols-outlined" style="font-size: 16px;">tune</span>
            </button>
            <button class="agenda-ghost-btn" onclick="StageTimerView.toggleMirror()" title="Flip / Mirror Display">
              <span class="material-symbols-outlined" style="font-size: 16px;">flip</span>
            </button>
            <button class="agenda-ghost-btn" onclick="StageTimerView.toggleFullscreen()" title="Layar Penuh (Fullscreen)">
              <span class="material-symbols-outlined" style="font-size: 16px;">fullscreen</span>
            </button>
            <span id="agenda-realtime-clock" style="
              font-size: 28px;
              font-weight: 800;
              color: #ffffff;
              margin-left: 14px;
              letter-spacing: -0.02em;
              font-variant-numeric: tabular-nums;
            ">${clockStr}</span>
          </div>
        </div>

        <!-- MAIN FULL-WIDTH AGENDA LIST (Exact match to reference) -->
        <div style="
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 14px;
          padding: 24px 36px;
          box-sizing: border-box;
          overflow-y: auto;
        ">
          ${this.agendaList.map((ag, idx) => {
            const isActive = idx === this.activeAgendaIndex;
            const durMin = Math.round(ag.durationSec / 60);
            return `
              <div onclick="StageTimerView.jumpToAgenda(${idx})" style="
                background: ${isActive ? '#2563eb' : '#1e212b'};
                border-radius: 6px;
                display: flex;
                align-items: center;
                min-height: 76px;
                padding: 0 24px;
                cursor: pointer;
                transition: all 0.15s ease;
                box-shadow: ${isActive ? '0 4px 20px rgba(37, 99, 235, 0.3)' : 'none'};
              " onmouseover="if(!${isActive}) this.style.background='#282c39'" onmouseout="if(!${isActive}) this.style.background='#1e212b'">
                <!-- Left Number -->
                <div style="
                  width: 44px;
                  font-size: 20px;
                  font-weight: 800;
                  color: ${isActive ? '#ffffff' : '#94a3b8'};
                  flex-shrink: 0;
                ">
                  ${idx + 1}
                </div>
                <!-- Right Title & Duration (Duration above title per reference) -->
                <div style="
                  display: flex;
                  flex-direction: column;
                  justify-content: center;
                  flex: 1;
                  overflow: hidden;
                ">
                  <div style="
                    font-size: 13px;
                    color: ${isActive ? '#bfdbfe' : '#94a3b8'};
                    font-weight: 600;
                    margin-bottom: 3px;
                  ">
                    ${durMin}m
                  </div>
                  <div style="
                    font-size: 17px;
                    font-weight: 800;
                    color: #ffffff;
                    text-transform: uppercase;
                    letter-spacing: 0.03em;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                  ">
                    ${ag.title}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- BOTTOM TIMELINE SCRUBBER (Matching Reference 1:1) -->
        <div style="
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 16px 36px 22px 36px;
          background: transparent;
          flex-shrink: 0;
          box-sizing: border-box;
        ">
          <!-- Left Elapsed -->
          <div style="font-family:var(--font-mono); font-size:14px; font-weight:700; color:#ffffff; min-width:44px;">
            0:00
          </div>

          <!-- Scrub Track with Multi-Segment Dividers -->
          <div style="position:relative; flex:1; height:4px; background:#475569; border-radius:2px; display:flex; align-items:center;">
            <!-- Segment Dividers -->
            ${(() => {
              const list = Array.isArray(this.agendaList) ? this.agendaList : [];
              let cumulative = 0;
              let totalSecAll = list.reduce((acc, it) => acc + ((it && it.durationSec) || 0), 0) || 5100;
              return list.slice(0, -1).map(it => {
                cumulative += ((it && it.durationSec) || 0);
                const pct = ((cumulative / totalSecAll) * 100).toFixed(2);
                return `<div style="position:absolute; left:${pct}%; top:-3px; width:2px; height:10px; background:#141416; z-index:2;"></div>`;
              }).join('');
            })()}

            <!-- Elapsed Bar -->
            ${(() => {
              const list = Array.isArray(this.agendaList) ? this.agendaList : [];
              let totalSecAll = list.reduce((acc, it) => acc + ((it && it.durationSec) || 0), 0) || 5100;
              let elapsedSecAll = 0;
              for (let i = 0; i < list.length; i++) {
                const d = (list[i] && list[i].durationSec) || 0;
                if (i < this.activeAgendaIndex) elapsedSecAll += d;
                else if (i === this.activeAgendaIndex) elapsedSecAll += Math.max(0, d - (this.remainingSeconds || 0));
              }
              const pct = ((elapsedSecAll / totalSecAll) * 100).toFixed(2);
              return `
                <div style="position:absolute; left:0; top:0; height:100%; width:${pct}%; background:#2563eb; border-radius:2px;"></div>
                <div style="position:absolute; left:${pct}%; width:14px; height:14px; border-radius:50%; background:#2563eb; border:2px solid #ffffff; transform:translateX(-50%); box-shadow:0 0 6px rgba(0,0,0,0.5); z-index:3;"></div>
              `;
            })()}
          </div>

          <!-- Right Total Remaining -->
          <div style="font-family:var(--font-mono); font-size:14px; font-weight:700; color:#ffffff; min-width:70px; text-align:right;">
            ${(() => {
              const list = Array.isArray(this.agendaList) ? this.agendaList : [];
              let totalSecAll = list.reduce((acc, it) => acc + ((it && it.durationSec) || 0), 0) || 5100;
              let elapsedSecAll = 0;
              for (let i = 0; i < list.length; i++) {
                const d = (list[i] && list[i].durationSec) || 0;
                if (i < this.activeAgendaIndex) elapsedSecAll += d;
                else if (i === this.activeAgendaIndex) elapsedSecAll += Math.max(0, d - (this.remainingSeconds || 0));
              }
              const rem = Math.max(0, totalSecAll - elapsedSecAll);
              const hh = Math.floor(rem / 3600);
              const mm = String(Math.floor((rem % 3600) / 60)).padStart(2, '0');
              const ss = String(rem % 60).padStart(2, '0');
              return `-${hh}:${mm}:${ss}`;
            })()}
          </div>

          <!-- Fullscreen Toggle -->
          <button onclick="StageTimerView.toggleFullscreen()" style="background:none; border:none; color:#888899; cursor:pointer; padding:4px; display:flex; align-items:center;" title="Fullscreen">
            <span class="material-symbols-outlined" style="font-size:18px;">fullscreen</span>
          </button>
        </div>

      </div>
    `;
  },

  // -------------------------------------------------------------------------
  // 5. OBS TRANSPARENT OVERLAY DISPLAY
  // -------------------------------------------------------------------------
  renderObsOverlay() {
    const formatted = this.formatTime(this.remainingSeconds);
    const curAgenda = this.agendaList[this.activeAgendaIndex] || this.agendaList[0];

    return `
      <div style="background:transparent; width:100vw; height:100vh; position:fixed; top:0; left:0; z-index:99999; display:flex; align-items:flex-end; justify-content:flex-end; padding:32px; box-sizing:border-box;">
        <div style="background:rgba(8, 10, 15, 0.88); backdrop-filter:blur(12px); border:1px solid rgba(255,255,255,0.15); border-radius:12px; padding:16px 24px; display:flex; align-items:center; gap:20px; box-shadow:0 12px 40px rgba(0,0,0,0.6);">
          <div style="border-right:1px solid rgba(255,255,255,0.15); padding-right:20px;">
            <div style="font-family:var(--font-mono); font-size:10px; color:var(--accent-cyan); font-weight:800; text-transform:uppercase;">
              LIVE STAGE TIMER
            </div>
            <div style="font-weight:700; font-size:14px; color:#ffffff; max-width:220px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
              ${curAgenda.title}
            </div>
          </div>
          <div id="obs-timer-digits" style="font-family:var(--font-mono); font-size:42px; font-weight:900; color:var(--sync-emerald); letter-spacing:0.04em;">
            ${formatted}
          </div>
        </div>
      </div>
    `;
  },

  // -------------------------------------------------------------------------
  // TIMER TICKER & LOGIC
  // -------------------------------------------------------------------------
  startLocalTicker() {
    this.initKeyboardShortcuts();
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      // Update TOD Clock
      const now = new Date();
      const nowStr = now.toLocaleTimeString('id-ID');
      const clockStr = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
      let h12 = now.getHours();
      const ampm = h12 >= 12 ? 'PM' : 'AM';
      h12 = h12 % 12 || 12;
      const h12ClockStr = `${h12}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')} ${ampm}`;

      const todEl = document.getElementById('tod-clock');
      if (todEl) todEl.innerHTML = `🕒 ${nowStr} <span style="font-size:9px; color:#555566;">Asia/Jakarta (WIB)</span>`;
      const todSpeaker = document.getElementById('tod-clock-speaker');
      if (todSpeaker) todSpeaker.innerText = `CLOCK: ${nowStr}`;
      const modClock = document.getElementById('moderator-realtime-clock');
      if (modClock) modClock.innerText = clockStr;
      const agendaClock = document.getElementById('agenda-realtime-clock');
      if (agendaClock) agendaClock.innerText = clockStr;
      const opTopClock = document.getElementById('operator-top-clock');
      if (opTopClock) opTopClock.innerText = h12ClockStr;

      const curAgenda = this.agendaList[this.activeAgendaIndex] || { durationSec: 2700 };
      const totalSec = this.totalSeconds || curAgenda.durationSec || 2700;

      // Update operator digits when stopped if appearance is TOD
      if (!this.isRunning && (this.operatorAppearanceMode === 'tod' || this.operatorAppearanceMode === 'countdown_tod' || this.operatorAppearanceMode === 'countup_tod')) {
        const opDigits = document.getElementById('operator-timer-digits');
        if (opDigits) opDigits.innerHTML = this.getOperatorDisplayDigits(totalSec);
      }

      if (this.isRunning) {
        // Fallback local decrement if WebSocket is not connected
        const isWsLive = window.AppWebSocket && window.AppWebSocket.readyState === WebSocket.OPEN;
        if (!isWsLive) {
          this.remainingSeconds--;
        }

        this.updateAllViewDigits();

        // Sound Chimes
        if (this.remainingSeconds === 60) {
          this.playChimeSound(660, 0.2);
        } else if (this.remainingSeconds === 0) {
          this.playChimeSound(880, 0.4);
          const _curAg = this.agendaList[this.activeAgendaIndex];
          if (_curAg && _curAg.autoNext && this.activeAgendaIndex < this.agendaList.length - 1) {
            setTimeout(() => { this.nextAgenda(); }, 2000);
          }
        }
      }
    }, 1000);
  },

  updateAllViewDigits() {
    const formatted = this.formatTime(this.remainingSeconds);
    const curAgenda = this.agendaList[this.activeAgendaIndex] || this.agendaList[0] || { durationSec: 2700 };
    const totalSec = this.totalSeconds || curAgenda.durationSec || 2700;
    const elapsed = Math.max(0, totalSec - this.remainingSeconds);
    const elapsedPct = Math.max(0, Math.min(100, (elapsed / totalSec) * 100)).toFixed(2);
    const isOvertime = this.remainingSeconds < 0;

    let timerColor = '#10b981';
    if (this.remainingSeconds <= 300 && this.remainingSeconds > 60) timerColor = '#f59e0b';
    else if (this.remainingSeconds <= 60 || isOvertime) timerColor = '#ef4444';

    // 1. Controller Cockpit Main Digits
    const digits = document.getElementById('stagetimer-digits');
    if (digits) {
      digits.innerText = formatted;
      digits.style.color = timerColor;
    }

    // 2. Controller Scrubber Timeline
    const scrubLine = document.getElementById('scrubber-cursor-line');
    const scrubHandle = document.getElementById('scrubber-cursor-handle');
    const scrubTime = document.getElementById('scrubber-time-display');
    const scrubBadge = document.getElementById('scrubber-status-badge');
    const pct = this.getScrubberPercent();
    if (scrubLine) scrubLine.style.left = `${pct}%`;
    if (scrubHandle) scrubHandle.style.left = `${pct}%`;
    if (scrubTime) scrubTime.innerText = this.formatTimeWithTenths(this.remainingSeconds);
    if (scrubBadge) {
      scrubBadge.innerText = this.isRunning ? 'ON AIR' : 'PAUSED';
      scrubBadge.style.background = this.isRunning ? '#ef4444' : '#f59e0b';
    }

    // 3. Mini Live Preview in Controller Cockpit (Viewer, Moderator, Agenda, Customize)
    const miniDigits = document.getElementById('mini-preview-digits');
    if (miniDigits) {
      miniDigits.innerText = formatted;
      miniDigits.style.color = timerColor;
    }
    const miniModDigits = document.getElementById('mini-moderator-digits');
    if (miniModDigits) {
      miniModDigits.innerText = formatted;
      miniModDigits.style.color = timerColor;
    }
    const miniAgendaCue = document.getElementById('mini-agenda-active-cue');
    if (miniAgendaCue) {
      miniAgendaCue.innerText = formatted;
      miniAgendaCue.style.color = timerColor;
    }
    const miniFullMsgDigits = document.getElementById('mini-full-msg-digits');
    if (miniFullMsgDigits) {
      miniFullMsgDigits.innerText = formatted;
    }
    const miniBar = document.getElementById('mini-preview-bar');
    if (miniBar) {
      miniBar.style.width = `${elapsedPct}%`;
      miniBar.style.background = timerColor;
    }
    const miniBadge = document.getElementById('mini-preview-status-badge');
    if (miniBadge) {
      miniBadge.innerText = this.isRunning ? 'ON AIR' : 'PAUSED';
      miniBadge.style.background = this.isRunning ? '#ef4444' : '#f59e0b';
    }
    const miniModBadge = document.getElementById('mini-moderator-status-badge');
    if (miniModBadge) {
      miniModBadge.innerText = this.isRunning ? 'ON AIR' : 'PAUSED';
      miniModBadge.style.background = this.isRunning ? '#ef4444' : '#f59e0b';
    }
    const miniTitle = document.getElementById('mini-viewer-title');
    if (miniTitle && curAgenda) {
      miniTitle.innerText = curAgenda.title;
    }
    const custTimer = document.getElementById('cust-preview-timer');
    if (custTimer) {
      custTimer.innerText = formatted;
      custTimer.style.color = timerColor;
    }
    const custTitle = document.getElementById('cust-preview-title');
    if (custTitle && curAgenda) {
      custTitle.innerText = curAgenda.title;
    }
    const custSpeaker = document.getElementById('cust-preview-speaker');
    if (custSpeaker && curAgenda) {
      custSpeaker.innerText = curAgenda.speaker || 'Tim Pemateri';
    }

    // 4. Moderator View (Cue Monitor & Messages Layouts)
    const modDigits = document.getElementById('moderator-timer-digits');
    if (modDigits) {
      modDigits.innerText = formatted;
      modDigits.style.color = timerColor;
    }
    const modBar = document.getElementById('moderator-elapsed-bar');
    if (modBar) {
      modBar.style.width = `${elapsedPct}%`;
      modBar.style.background = timerColor;
    }
    const modPlayhead = document.getElementById('moderator-playhead-marker');
    if (modPlayhead) modPlayhead.style.left = `${elapsedPct}%`;

    // 5. Speaker / Viewer Display
    const spk = document.getElementById('speaker-timer-digits');
    if (spk) {
      spk.innerText = formatted;
      if (isOvertime) {
        spk.style.color = '#ef4444';
        spk.style.animation = 'overtimePulse 0.85s infinite';
      } else {
        spk.style.color = timerColor;
        spk.style.animation = 'none';
      }
    }
    const vCover = document.getElementById('viewer-elapsed-cover');
    const vOvertimeBar = document.getElementById('viewer-overtime-bar');
    if (vCover) {
      vCover.style.width = `${elapsedPct}%`;
      vCover.style.display = isOvertime ? 'none' : 'block';
    }
    if (vOvertimeBar) {
      vOvertimeBar.style.display = isOvertime ? 'block' : 'none';
    }

    // Speaker Message Check
    const spkMsg = document.getElementById('speaker-message-text');
    if (spkMsg) {
      const activeMsg = this.messagesList ? this.messagesList.find(m => m.visible) : null;
      const flashMsg = this.flashMessage && this.flashMessage.visible ? this.flashMessage : null;
      const displayMsg = activeMsg || flashMsg;
      if (displayMsg && displayMsg.text) {
        spkMsg.innerText = displayMsg.text;
        spkMsg.style.display = 'block';
        if (displayMsg.style === 'danger' || displayMsg.text === 'WAKTU HABIS') {
          spkMsg.style.color = '#f87171';
        } else if (displayMsg.style === 'amber') {
          spkMsg.style.color = '#fbbf24';
        } else if (displayMsg.style === 'success') {
          spkMsg.style.color = '#34d399';
        } else if (displayMsg.style === 'info') {
          spkMsg.style.color = '#38bdf8';
        } else {
          spkMsg.style.color = '#f87171';
        }
      } else if (isOvertime) {
        spkMsg.innerText = 'WAKTU HABIS';
        spkMsg.style.color = '#f87171';
        spkMsg.style.display = 'block';
      } else {
        spkMsg.style.display = 'none';
      }
    }

    // 6. Operator View Digits & Bars
    const opDigits = document.getElementById('operator-timer-digits');
    if (opDigits) opDigits.innerHTML = this.getOperatorDisplayDigits(totalSec);
    const opDeckDigits = document.getElementById('operator-current-deck-digits');
    if (opDeckDigits) {
      opDeckDigits.innerText = formatted;
      opDeckDigits.style.color = timerColor;
    }
    const opElapsedDigits = document.getElementById('operator-elapsed-digits');
    if (opElapsedDigits) opElapsedDigits.innerText = this.formatTimeWithTenths(elapsed);
    const opElapsedBar = document.getElementById('operator-elapsed-bar');
    if (opElapsedBar) opElapsedBar.style.width = `${elapsedPct}%`;

    // 7. Agenda View Digits & Bar
    const agendaCurCue = document.getElementById('agenda-cur-cue-digits');
    if (agendaCurCue) {
      agendaCurCue.innerText = formatted;
      agendaCurCue.style.color = timerColor;
    }
    const agendaElapsedBar = document.getElementById('agenda-elapsed-bar');
    if (agendaElapsedBar) agendaElapsedBar.style.width = `${elapsedPct}%`;

    // 8. OBS Transparent Overlay
    const obsDigits = document.getElementById('obs-timer-digits');
    if (obsDigits) {
      obsDigits.innerText = formatted;
      obsDigits.style.color = timerColor;
    }

    // 9. Real-Time Text Appearance Across All Views (Titles, Presenters, Up Next, Messages)
    const nextAgenda = this.agendaList[this.activeAgendaIndex + 1] || null;

    // A. Viewer / Speaker Display Session Title
    const spkTitle = document.getElementById('speaker-session-title');
    if (spkTitle && curAgenda) spkTitle.innerText = curAgenda.title;

    // B. Moderator View (Layout 1: Cue Monitor - Card 1 Active)
    const modActTitle = document.getElementById('moderator-active-title');
    if (modActTitle && curAgenda) modActTitle.innerText = curAgenda.title;
    const modActSpk = document.getElementById('moderator-active-speaker');
    if (modActSpk && curAgenda) modActSpk.innerText = curAgenda.speaker || 'Tim Pemateri';

    // Moderator View (Layout 1: Cue Monitor - Card 2 Up Next)
    const modNextTitle = document.getElementById('moderator-next-title');
    if (modNextTitle) {
      modNextTitle.innerText = nextAgenda ? nextAgenda.title : 'Ini adalah agenda sesi terakhir. Tidak ada sesi berikutnya.';
    }
    const modNextSpk = document.getElementById('moderator-next-speaker');
    if (modNextSpk && nextAgenda) modNextSpk.innerText = nextAgenda.speaker;
    const modNextDur = document.getElementById('moderator-next-duration');
    if (modNextDur && nextAgenda) modNextDur.innerText = nextAgenda.cueTime || this.formatTime(nextAgenda.durationSec);

    // C. Moderator View (Layout 2: Stage & Messages)
    const modStageTitle = document.getElementById('moderator-stage-title');
    if (modStageTitle && curAgenda) modStageTitle.innerText = curAgenda.title;

    // D. Mini Moderator Preview in Controller Cockpit
    const miniModCurTitle = document.getElementById('mini-moderator-cur-title');
    if (miniModCurTitle && curAgenda) miniModCurTitle.innerText = curAgenda.title;
    const miniModCurSpk = document.getElementById('mini-moderator-cur-speaker');
    if (miniModCurSpk && curAgenda) miniModCurSpk.innerText = curAgenda.speaker || 'Tim Pemateri';
    const miniModNextTitle = document.getElementById('mini-moderator-next-title');
    if (miniModNextTitle) {
      miniModNextTitle.innerText = nextAgenda ? nextAgenda.title : 'Ini adalah agenda sesi terakhir. Tidak ada sesi berikutnya.';
    }
    const miniModNextSpk = document.getElementById('mini-moderator-next-speaker');
    if (miniModNextSpk && nextAgenda) {
      miniModNextSpk.innerText = `${nextAgenda.speaker} · ${this.formatTime(nextAgenda.durationSec)}`;
    }

    // E. Operator View Decks
    const opActTitle = document.getElementById('operator-active-title');
    if (opActTitle && curAgenda) opActTitle.innerText = curAgenda.title;

    // F. Transport Play Icons across Cockpit & Operator
    const transportPlayIcon = document.getElementById('transport-play-icon');
    if (transportPlayIcon) transportPlayIcon.innerText = this.isRunning ? 'pause' : 'play_arrow';
    const operatorDeckPlayIcon = document.getElementById('operator-deck-play-icon');
    if (operatorDeckPlayIcon) operatorDeckPlayIcon.innerText = this.isRunning ? 'pause' : 'play_arrow';
  },

  handleTimerTick(data) {
    if (!data) return;
    this.remainingSeconds = data.remainingSeconds;
    if (typeof data.totalSeconds !== 'undefined') this.totalSeconds = data.totalSeconds;
    this.isRunning = data.isRunning;
    if (typeof data.activeAgendaIndex !== 'undefined' && data.activeAgendaIndex !== this.activeAgendaIndex) {
      this.activeAgendaIndex = data.activeAgendaIndex;
      App.render();
      return;
    }
    this.updateAllViewDigits();
  },

  toggleTimer() {
    this.togglePlay();
  },

  formatTime(sec) {
    const sign = sec < 0 ? '+' : '';
    const abs = Math.abs(sec);
    const m = Math.floor(abs / 60);
    const s = abs % 60;
    return `${sign}${String(m).padStart(1, '0')}:${String(s).padStart(2, '0')}`;
  },

  formatTimeWithTenths(sec) {
    const sign = sec < 0 ? '+' : '';
    const abs = Math.abs(sec);
    const m = Math.floor(abs / 60);
    const s = abs % 60;
    return `${sign}${String(m)}:${String(s).padStart(2, '0')}.0`;
  },

  getScrubberPercent() {
    const curAg = this.agendaList[this.activeAgendaIndex] || this.agendaList[0];
    const total = this.totalSeconds || (curAg ? curAg.durationSec : 600) || 600;
    const elapsed = total - this.remainingSeconds;
    const pct = Math.max(0, Math.min(100, (elapsed / total) * 100));
    return pct.toFixed(1);
  },

  renderScrubberTicks() {
    const curAg = this.agendaList[this.activeAgendaIndex] || this.agendaList[0];
    const total = this.totalSeconds || (curAg ? curAg.durationSec : 2700) || 2700;
    // Generate 9 steps descending: e.g. 45:00 down to 5:00
    const step = total / 9;
    const ticks = [];
    for (let i = 9; i >= 1; i--) {
      const sec = Math.round(i * step);
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      ticks.push(`${m}:${String(s).padStart(2, '0')}`);
    }
    return ticks.map((t, idx) => {
      const isLast = idx === ticks.length - 1;
      return `
        <div style="flex:1; border-right:1px solid #232838; padding:3px 4px; font-family:var(--font-mono); font-size:9px; color:#64748b; font-weight:700; display:flex; align-items:flex-start; justify-content:flex-start; position:relative; overflow:hidden;">
          ${t}
          ${isLast ? `
            <div style="position:absolute; top:2px; right:2px; width:4px; height:8px; background:#ef4444; border-radius:1px;"></div>
          ` : ''}
        </div>
      `;
    }).join('');
  },

  showScrubberHoverPreview(e) {
    // Don't show preview if currently dragging
    if (this._scrubbing) return;
    const track = document.getElementById('scrubber-track');
    const ghost = document.getElementById('scrubber-ghost-line');
    const tooltip = document.getElementById('scrubber-hover-tooltip');
    if (!track || !ghost || !tooltip) return;

    const rect = track.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const pct = (ratio * 100).toFixed(1);

    const curAg = this.agendaList[this.activeAgendaIndex] || this.agendaList[0];
    const total = this.totalSeconds || (curAg ? curAg.durationSec : 600) || 600;
    const previewRemaining = Math.round(total - ratio * total);
    const previewTime = this.formatTime(previewRemaining);

    ghost.style.display = 'block';
    ghost.style.left = `${pct}%`;

    tooltip.style.display = 'block';
    tooltip.style.left = `${pct}%`;
    tooltip.innerText = previewTime;
  },

  hideScrubberHoverPreview() {
    const ghost = document.getElementById('scrubber-ghost-line');
    const tooltip = document.getElementById('scrubber-hover-tooltip');
    if (ghost) ghost.style.display = 'none';
    if (tooltip) tooltip.style.display = 'none';
  },

  startScrubbing(e) {
    const track = document.getElementById('scrubber-track');
    if (!track) return;

    this._scrubbing = false;
    this._scrubStartX = e.clientX;
    this.hideScrubberHoverPreview();

    const getPos = (evt) => {
      const rect = track.getBoundingClientRect();
      const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
      return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    };

    const applySeek = (ratio) => {
      const curAg = this.agendaList[this.activeAgendaIndex] || this.agendaList[0];
      const total = this.totalSeconds || (curAg ? curAg.durationSec : 600) || 600;
      const elapsed = ratio * total;
      this.remainingSeconds = Math.round(total - elapsed);

      const pct = (ratio * 100).toFixed(1);
      const line = document.getElementById('scrubber-cursor-line');
      const handle = document.getElementById('scrubber-cursor-handle');
      const timeDisp = document.getElementById('scrubber-time-display');
      if (line) line.style.left = `${pct}%`;
      if (handle) handle.style.left = `${pct}%`;
      if (timeDisp) timeDisp.innerText = this.formatTimeWithTenths(this.remainingSeconds);

      const formatted = this.formatTime(this.remainingSeconds);
      const digits = document.getElementById('stagetimer-digits');
      if (digits) digits.innerText = formatted;
      const obsDigits = document.getElementById('obs-timer-digits');
      if (obsDigits) obsDigits.innerText = formatted;
      const previewBox = document.getElementById('cockpit-live-preview');
      if (previewBox) previewBox.innerHTML = this.renderMiniPreview();

      this.broadcastTimerState();
    };

    const onMove = (evt) => {
      evt.preventDefault();
      const dx = Math.abs((evt.touches ? evt.touches[0].clientX : evt.clientX) - this._scrubStartX);
      if (dx > 4) this._scrubbing = true; // threshold to distinguish drag from click
      if (this._scrubbing) {
        applySeek(getPos(evt));
      }
    };

    const onEnd = (evt) => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      // If mouse was released without dragging (it's a click), seek to that position
      if (!this._scrubbing) {
        applySeek(getPos(e));
      }
      this._scrubbing = false;
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
  },

  broadcastTimerState() {
    const stateObj = {
      remainingSeconds: this.remainingSeconds,
      totalSeconds: this.totalSeconds,
      isRunning: this.isRunning,
      activeAgendaIndex: this.activeAgendaIndex,
      agendaList: this.agendaList,
      flashMessage: this.flashMessage,
      messagesList: this.messagesList,
      isFlashing: this.isFlashing,
      isBlackout: this.isBlackout,
      isFullMessageOnViewer: this.isFullMessageOnViewer,
      fullMessageText: this.fullMessageText,
      fullMessageStyle: this.fullMessageStyle,
      fullMessageActiveIndex: this.fullMessageActiveIndex,
      roomTitle: this.roomTitle
    };

    if (window.AppWebSocket && window.AppWebSocket.readyState === WebSocket.OPEN) {
      window.AppWebSocket.send(JSON.stringify({
        type: 'TIMER_STATE',
        state: stateObj
      }));
    }

    if (this.syncChannel) {
      try {
        this.syncChannel.postMessage({
          type: 'TIMER_SYNC_LOCAL',
          state: stateObj
        });
      } catch(e) {}
    }
  },

  handleRemoteSync(state, isSilent) {
    if (!state) return;
    const oldIndex = this.activeAgendaIndex;
    if (typeof state.remainingSeconds !== 'undefined') this.remainingSeconds = state.remainingSeconds;
    if (typeof state.totalSeconds !== 'undefined') this.totalSeconds = state.totalSeconds;
    if (typeof state.isRunning !== 'undefined') this.isRunning = state.isRunning;
    if (typeof state.activeAgendaIndex !== 'undefined') this.activeAgendaIndex = state.activeAgendaIndex;
    if (state.agendaList) this.agendaList = state.agendaList;
    if (state.messagesList) this.messagesList = state.messagesList;
    if (state.flashMessage) this.flashMessage = state.flashMessage;
    if (typeof state.isFlashing !== 'undefined') this.isFlashing = state.isFlashing;
    if (typeof state.isBlackout !== 'undefined') this.isBlackout = state.isBlackout;
    if (typeof state.isFullMessageOnViewer !== 'undefined') this.isFullMessageOnViewer = state.isFullMessageOnViewer;
    if (typeof state.fullMessageText !== 'undefined') this.fullMessageText = state.fullMessageText;
    if (typeof state.fullMessageStyle !== 'undefined') this.fullMessageStyle = state.fullMessageStyle;
    if (typeof state.fullMessageActiveIndex !== 'undefined') this.fullMessageActiveIndex = state.fullMessageActiveIndex;
    if (state.roomTitle) this.roomTitle = state.roomTitle;
    
    this.updateAllViewDigits();

    const activeEl = document.activeElement;
    const isTyping = activeEl && ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName);
    if ((oldIndex !== this.activeAgendaIndex || !isSilent) && !isTyping) {
      App.render();
    }
  },

  togglePlay() {
    this.isRunning = !this.isRunning;
    this.broadcastTimerState();
    Toast.show(`Stagetimer ${this.isRunning ? 'DIMULAI' : 'DIHENTIKAN'}`, this.isRunning ? 'success' : 'amber');
    App.render();
  },

  adjustTime(sec) {
    this.remainingSeconds += sec;
    this.broadcastTimerState();
    Toast.show(`Time adjusted ${sec > 0 ? '+' : ''}${sec}s`, 'cyan');
    App.render();
  },

  nudge(sec) {
    this.remainingSeconds += sec;
    this.broadcastTimerState();
    const _fmt = this.formatTime(this.remainingSeconds);
    ['stagetimer-digits','speaker-timer-digits','moderator-timer-digits','obs-timer-digits','operator-timer-digits','operator-current-deck-digits'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerText = _fmt;
    });
    Toast.show(`Nudge ${sec > 0 ? '+' : ''}${sec}s`, 'cyan');
  },

  initKeyboardShortcuts() {
    if (this._kbInitialized) return;
    this._kbInitialized = true;
    document.addEventListener('keydown', (e) => {
      if (['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)) return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      switch(e.key) {
        case ' ': e.preventDefault(); this.toggleTimer(); break;
        case 'n': case 'N': e.preventDefault(); this.nextAgenda(); break;
        case 'p': case 'P': e.preventDefault(); this.prevAgenda(); break;
        case 'r': case 'R': e.preventDefault(); this.resetTimer(); break;
        case 'ArrowRight': e.preventDefault(); this.nudge(30); break;
        case 'ArrowLeft':  e.preventDefault(); this.nudge(-30); break;
        case 'ArrowUp':    e.preventDefault(); this.nudge(60); break;
        case 'ArrowDown':  e.preventDefault(); this.nudge(-60); break;
      }
    });
  },

  resetTimer() {
    const cur = this.agendaList[this.activeAgendaIndex];
    this.remainingSeconds = cur ? cur.durationSec : 1800;
    this.totalSeconds = this.remainingSeconds;
    this.isRunning = false;
    this.broadcastTimerState();
    Toast.show('Timer direset ke durasi awal agenda', 'amber');
    App.render();
  },

  jumpToAgenda(idx) {
    if (idx >= 0 && idx < this.agendaList.length) {
      this.activeAgendaIndex = idx;
      const ag = this.agendaList[idx];
      this.remainingSeconds = ag.durationSec;
      this.totalSeconds = ag.durationSec;
      this.broadcastTimerState();
      Toast.show(`Beralih ke Agenda #${idx+1}: "${ag.title}"`, 'success');
      App.render();
    }
  },

  nextAgenda() {
    if (this.activeAgendaIndex < this.agendaList.length - 1) {
      this.jumpToAgenda(this.activeAgendaIndex + 1);
    } else {
      Toast.show('Sudah berada di agenda terakhir', 'info');
    }
  },

  prevAgenda() {
    if (this.activeAgendaIndex > 0) {
      this.jumpToAgenda(this.activeAgendaIndex - 1);
    }
  },

  deleteAgendaItem(idx) {
    if (this.agendaList.length <= 1) {
      Toast.show('Minimal 1 agenda wajib ada', 'warning');
      return;
    }
    this.agendaList.splice(idx, 1);
    if (this.activeAgendaIndex >= this.agendaList.length) {
      this.activeAgendaIndex = this.agendaList.length - 1;
    }
    this.broadcastTimerState();
    Toast.show('Agenda berhasil dihapus', 'warning');
    App.render();
  },

    // ── CUE & TIMING CALCULATIONS ──────────────────────────────────────────
  getCueFinishTime() {
    try {
      const now = new Date();
      const remain = Math.max(0, this.remainingSeconds || 0);
      const finishDate = new Date(now.getTime() + remain * 1000);
      const h = String(finishDate.getHours()).padStart(2, '0');
      const m = String(finishDate.getMinutes()).padStart(2, '0');
      const s = String(finishDate.getSeconds()).padStart(2, '0');
      return `${h}:${m}:${s}`;
    } catch(e) {
      return '--:--:--';
    }
  },

  getOverUnderFormatted() {
    try {
      if (this.remainingSeconds < 0) {
        const overtimeSec = Math.abs(this.remainingSeconds);
        return `<span style="color:#ef4444; font-weight:800; text-shadow:0 0 8px rgba(239,68,68,0.4);">+${this.formatTime(overtimeSec)} OVER</span>`;
      }
      return `<span style="color:#10b981; font-weight:800;">ON TIME</span>`;
    } catch(e) {
      return `<span style="color:#10b981; font-weight:800;">ON TIME</span>`;
    }
  },

  getSessionFinishTime() {
    try {
      const now = new Date();
      const list = Array.isArray(this.agendaList) ? this.agendaList : [];
      let totalRemainSec = Math.max(0, this.remainingSeconds || 0);
      for (let i = (this.activeAgendaIndex || 0) + 1; i < list.length; i++) {
        totalRemainSec += ((list[i] && list[i].durationSec) || 0);
      }
      const finishDate = new Date(now.getTime() + totalRemainSec * 1000);
      const h = String(finishDate.getHours()).padStart(2, '0');
      const m = String(finishDate.getMinutes()).padStart(2, '0');
      return `${h}:${m}`;
    } catch(e) {
      return '--:--';
    }
  },

  toggleCueDetails() {
    const card = document.getElementById('st-cue-details-card');
    const arrow = document.getElementById('st-cue-arrow');
    if (!card) return;
    const isShown = card.style.display !== 'none';
    card.style.display = isShown ? 'none' : 'block';
    if (arrow) arrow.style.transform = isShown ? 'rotate(0deg)' : 'rotate(180deg)';
  },

  // ── TIMERS 3-DOTS MORE MENU & BATCH CONTROLS ─────────────────────────────
  toggleTimersMoreMenu(event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById('st-timers-more-menu');
    if (!menu) return;
    const isShown = menu.style.display !== 'none';
    this.closeAllDropdowns();
    menu.style.display = isShown ? 'none' : 'block';
  },

  resetAllTimers() {
    this.closeAllDropdowns();
    if (this.agendaList[this.activeAgendaIndex]) {
      this.remainingSeconds = this.agendaList[this.activeAgendaIndex].durationSec;
      this.totalSeconds = this.agendaList[this.activeAgendaIndex].durationSec;
    }
    this.isRunning = false;
    this.broadcastTimerState();
    Toast.show('Semua timer direset ke durasi awal', 'amber');
    App.render();
  },

  adjustAllTimers(seconds) {
    this.closeAllDropdowns();
    this.agendaList.forEach(item => {
      item.durationSec = Math.max(10, (item.durationSec || 60) + seconds);
      item.cueTime = this.formatTime(item.durationSec);
    });
    if (this.agendaList[this.activeAgendaIndex]) {
      this.totalSeconds = this.agendaList[this.activeAgendaIndex].durationSec;
      this.remainingSeconds = Math.max(0, (this.remainingSeconds || 0) + seconds);
    }
    this.broadcastTimerState();
    const label = seconds > 0 ? `+${seconds / 60}m` : `${seconds / 60}m`;
    Toast.show(`${label} diterapkan ke semua timer`, 'info');
    App.render();
  },

  clearAllTimers() {
    this.closeAllDropdowns();
    if (!confirm('Apakah Anda yakin ingin membersihkan daftar timer dan memulai ulang?')) return;
    this.agendaList = [{
      id: 'AG-1',
      title: 'SESI BARU',
      speaker: 'Presenter',
      durationSec: 300,
      cueTime: '05:00',
      type: 'countdown'
    }];
    this.activeAgendaIndex = 0;
    this.remainingSeconds = 300;
    this.totalSeconds = 300;
    this.isRunning = false;
    this.broadcastTimerState();
    Toast.show('Daftar timer dibersihkan & disetel ulang', 'warning');
    App.render();
  },

  cycleTimerType(idx) {
    if (!this.agendaList[idx]) return;
    const types = ['countdown', 'countup', 'tod'];
    const cur = this.agendaList[idx].type || 'countdown';
    const next = types[(types.indexOf(cur) + 1) % types.length];
    this.agendaList[idx].type = next;
    this.broadcastTimerState();
    Toast.show(`Tipe Timer #${idx + 1} diubah ke: ${next.toUpperCase()}`, 'info');
    App.render();
  },

  // ── GLOBAL SESSION SCRUBBER ─────────────────────────────────────────────
  getGlobalTotalSeconds() {
    const list = Array.isArray(this.agendaList) ? this.agendaList : [];
    return list.reduce((acc, item) => acc + ((item && item.durationSec) || 0), 0) || 1;
  },

  getGlobalElapsedSeconds() {
    let elapsed = 0;
    const list = Array.isArray(this.agendaList) ? this.agendaList : [];
    const maxIdx = Math.min(Math.max(0, this.activeAgendaIndex || 0), list.length);
    for (let i = 0; i < maxIdx; i++) {
      if (list[i]) {
        elapsed += (list[i].durationSec || 0);
      }
    }
    const curIdx = Math.min(Math.max(0, this.activeAgendaIndex || 0), Math.max(0, list.length - 1));
    const curItem = list[curIdx] || null;
    const curTotal = (curItem && curItem.durationSec) || 1;
    const curElapsed = Math.max(0, curTotal - Math.max(0, this.remainingSeconds || 0));
    return elapsed + curElapsed;
  },

  getGlobalProgressPercent() {
    const total = this.getGlobalTotalSeconds();
    const elapsed = this.getGlobalElapsedSeconds();
    return Math.min(100, Math.max(0, (elapsed / total) * 100)).toFixed(1);
  },

  getGlobalElapsedFormatted() {
    return this.formatTime(this.getGlobalElapsedSeconds());
  },

  getGlobalRemainingFormatted() {
    const remain = Math.max(0, this.getGlobalTotalSeconds() - this.getGlobalElapsedSeconds());
    return this.formatTime(remain);
  },

  handleGlobalScrub(event) {
    if (!event) return;
    const list = Array.isArray(this.agendaList) ? this.agendaList : [];
    if (!list.length) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const fraction = Math.min(1, Math.max(0, clickX / rect.width));
    const targetGlobalSec = fraction * this.getGlobalTotalSeconds();

    let accum = 0;
    for (let i = 0; i < list.length; i++) {
      const dur = (list[i] && list[i].durationSec) || 0;
      if (accum + dur >= targetGlobalSec || i === list.length - 1) {
        this.activeAgendaIndex = i;
        const offsetInAgenda = targetGlobalSec - accum;
        this.totalSeconds = dur;
        this.remainingSeconds = Math.max(0, Math.round(dur - offsetInAgenda));
        break;
      }
      accum += dur;
    }
    this.broadcastTimerState();
    Toast.show(`Scrubbing session ke posisi: ${this.getGlobalProgressPercent()}%`, 'cyan');
    App.render();
  },

  // ── MISSING MESSAGE HANDLERS (MODERATOR & LIST VIEW) ──────────────────────
  deleteMessageItem(idx) {
    return this.deleteMessage(idx);
  },

  toggleMessageUppercase(idx) {
    return this.toggleMessageCase(idx);
  },

  toggleMessageVisibility(idx) {
    return this.toggleMessageItemVisibility(idx);
  },

  showFullMessageOnViewer(idx) {
    return this.toggleFullMessageOnViewer(idx);
  },

  // ── LIVE CONNECTIONS ACTIONS ────────────────────────────────────────────
  toggleClientOptions(event, clientId, clientName) {
    if (event) event.stopPropagation();
    const targetId = 'st-conn-ctx-' + clientId;
    const isShown = document.getElementById(targetId) && document.getElementById(targetId).style.display === 'block';
    document.querySelectorAll('.st-conn-dropdown').forEach(d => d.style.display = 'none');
    const target = document.getElementById(targetId);
    if (target) target.style.display = isShown ? 'none' : 'block';
  },

  pingClient(clientId, clientName) {
    document.querySelectorAll('.st-conn-dropdown').forEach(d => d.style.display = 'none');
    if (window.AppWebSocket && window.AppWebSocket.readyState === 1) {
      window.AppWebSocket.send(JSON.stringify({
        type: 'PING_CLIENT',
        targetClientId: clientId,
        sender: 'Controller'
      }));
    }
    Toast.show(`⚡ Ping terkirim ke "${clientName}"`, 'warning');
  },

  reloadSingleClient(clientId, clientName) {
    document.querySelectorAll('.st-conn-dropdown').forEach(d => d.style.display = 'none');
    if (window.AppWebSocket && window.AppWebSocket.readyState === 1) {
      window.AppWebSocket.send(JSON.stringify({
        type: 'FORCE_RELOAD',
        targetClientId: clientId
      }));
    }
    Toast.show(`Perintah reload dikirim ke "${clientName}"`, 'cyan');
  },

  copyClientId(clientId) {
    document.querySelectorAll('.st-conn-dropdown').forEach(d => d.style.display = 'none');
    navigator.clipboard.writeText(clientId).then(() => {
      Toast.show(`Client ID disalin: ${clientId}`, 'success');
    }).catch(() => {
      Toast.show(`Client ID: ${clientId}`, 'info');
    });
  },

  kickSingleClient(clientId, clientName) {
    document.querySelectorAll('.st-conn-dropdown').forEach(d => d.style.display = 'none');
    if (this.liveClients) {
      this.liveClients = this.liveClients.filter(c => c.id !== clientId);
    }
    if (window.AppWebSocket && window.AppWebSocket.readyState === 1) {
      window.AppWebSocket.send(JSON.stringify({
        type: 'DISCONNECT_CLIENT',
        targetClientId: clientId
      }));
    }
    Toast.show(`Koneksi "${clientName}" telah diputus`, 'warning');
    const modal = document.getElementById('stagetimer-live-connections-modal');
    if (modal) {
      modal.innerHTML = this.renderLiveConnectionsModal();
    }
  },

  // ── SHARE LINKS PRIVACY & DOCS ──────────────────────────────────────────
  toggleLinkPrivacy(idx) {
    if (window._slTypes && window._slTypes[idx]) {
      const item = window._slTypes[idx];
      item.isPrivate = !item.isPrivate;
      const origin = window.location.origin;
      const roomId = this.roomId || 'ROOM-1';
      if (item.isPrivate) {
        const sig = Math.random().toString(36).substring(2, 10) + Math.random().toString(36).substring(2, 18);
        item.url = `${origin}/r/${roomId}/${item.id === 'viewer' ? '' : item.id + '/'}?key=${sig}`;
        Toast.show(`Link ${item.label} sekarang PRIVATE (Protected Token)`, 'success');
      } else {
        item.url = `${origin}/r/${roomId}/${item.id === 'viewer' ? '' : item.id + '/'}`;
        Toast.show(`Link ${item.label} sekarang PUBLIK (Dapat diakses siapa saja)`, 'info');
      }
      const modal = document.getElementById('stagetimer-share-modal');
      if (modal && window._slRender) {
        modal.innerHTML = window._slRender(idx);
      }
    }
  },

  openLinkTypeDocs(label) {
    const existing = document.getElementById('stagetimer-link-docs-modal');
    if (existing) existing.remove();

    const descriptions = {
      'VIEWER': {
        title: 'Viewer Screen Documentation',
        desc: 'Viewer Screen adalah tampilan layar penuh (confidence monitor) untuk panggung dan talent.',
        features: [
          'Tampilan timer kontras tinggi dengan perubahan warna otomatis (Hijau -> Kuning -> Merah)',
          'Pesan prompter / cue panggung live dari operator',
          'Mendukung mode mirror horizontal/vertical untuk teleprompter kaca'
        ]
      },
      'CONTROLLER': {
        title: 'Controller Cockpit Documentation',
        desc: 'Controller link memberikan kontrol master atas timer, agenda, dan seluruh layar panggung.',
        features: [
          'Kontrol timer presisi: Play, Pause, Reset, Jump +/- 1m, Nudge, Flash, Blackout',
          'Manajemen agenda multi-sesi, drag-and-drop, dan batch controls',
          'Sinkronisasi instan ke seluruh layar terhubung via WebSocket'
        ]
      },
      'MODERATOR': {
        title: 'Moderator Screen Documentation',
        desc: 'Moderator view dirancang untuk tim panggung/floor manager untuk mengirim pesan ke presenter.',
        features: [
          'Melihat countdown aktif tanpa tombol pause/reset yang berisiko tertekan',
          'Membuat pesan cepat dengan format warna dan huruf tebal',
          'Mengaktifkan banner full-screen message di layar panggung'
        ]
      },
      'AGENDA': {
        title: 'Public Agenda Documentation',
        desc: 'Agenda view menampilkan rundown acara dinamis untuk penonton atau kru teknis.',
        features: [
          'Jadwal rundown otomatis dengan durasi dan estimasi waktu selesai',
          'Highlight otomatis pada agenda yang sedang berlangsung',
          'Responsif di ponsel, tablet, dan komputer'
        ]
      },
      'OPERATOR': {
        title: 'Touch Operator Documentation',
        desc: 'Antarmuka kontrol layar sentuh ramah tablet dengan tombol ekstra besar.',
        features: [
          'Tombol sentuh besar untuk live show callers',
          'Navigasi cue panggung cepat',
          'Ultra-low latency connection'
        ]
      }
    };

    const doc = descriptions[label] || descriptions['VIEWER'];

    const overlay = document.createElement('div');
    overlay.id = 'stagetimer-link-docs-modal';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:1000000; background:rgba(0,0,0,0.85); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:16px; box-sizing:border-box; font-family:var(--font-sans);';
    overlay.innerHTML = `
      <div style="background:#161924; border:1px solid #282c3d; border-radius:12px; width:520px; max-width:94vw; box-shadow:0 24px 60px rgba(0,0,0,0.9); overflow:hidden; display:flex; flex-direction:column; color:#ffffff;">
        <div style="display:flex; justify-content:space-between; align-items:center; padding:14px 18px; border-bottom:1px solid #232838; background:#11131a;">
          <div style="display:flex; align-items:center; gap:8px; font-weight:800; font-size:14px;">
            <span class="material-symbols-outlined" style="font-size:18px; color:#38bdf8;">menu_book</span>
            <span>${doc.title}</span>
          </div>
          <button onclick="document.getElementById('stagetimer-link-docs-modal').remove()" style="background:none; border:none; color:#64748b; font-size:18px; cursor:pointer;">✕</button>
        </div>
        <div style="padding:18px; font-size:12px; color:#94a3b8; line-height:1.6; display:flex; flex-direction:column; gap:12px;">
          <p style="margin:0; color:#cbd5e1;">${doc.desc}</p>
          <div style="font-size:11px; font-weight:700; color:#38bdf8; text-transform:uppercase; letter-spacing:0.06em;">Fitur Utama:</div>
          <ul style="margin:0; padding-left:20px; display:flex; flex-direction:column; gap:6px; color:#cbd5e1;">
            ${doc.features.map(f => `<li>${f}</li>`).join('')}
          </ul>
        </div>
        <div style="padding:12px 18px; border-top:1px solid #232838; background:#11131a; display:flex; justify-content:flex-end;">
          <button onclick="document.getElementById('stagetimer-link-docs-modal').remove()" class="btn btn-primary btn-sm" style="background:#2563eb; border:none; color:#ffffff; font-weight:700; padding:6px 16px; border-radius:5px; cursor:pointer;">Tutup</button>
        </div>
      </div>
    `;
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  },

  // ── AUDIO CHIME SYNTHESIZER (WEB AUDIO API) ──────────────────────────────
  playTestChime() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const now = ctx.currentTime;

      // Tone 1: 587.33 Hz (D5)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now);
      gain1.gain.setValueAtTime(0, now);
      gain1.gain.linearRampToValueAtTime(0.3, now + 0.04);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.45);

      // Tone 2: 880 Hz (A5)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880, now + 0.12);
      gain2.gain.setValueAtTime(0, now + 0.12);
      gain2.gain.linearRampToValueAtTime(0.35, now + 0.16);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.8);

      Toast.show('🔔 Audio Chime diputar!', 'success');
    } catch(e) {
      Toast.show('Audio notification aktif', 'info');
    }
  },

  // ── LOGS MODAL LOAD MORE ────────────────────────────────────────────────
  loadMoreLogs() {
    const terminal = document.getElementById('st-logs-terminal');
    if (!terminal) return;
    const olderLogs = [
      `<div><span style="color:#10b981;">${new Date().toLocaleTimeString()}</span> <span style="color:#38bdf8;">Server Engine</span> Room ${this.roomId || 'ROOM-1'} active and synced</div>`,
      `<div><span style="color:#10b981;">${new Date().toLocaleTimeString()}</span> <span style="color:#a855f7;">Controller</span> Connected via WebSocket session</div>`,
      `<div><span style="color:#10b981;">${new Date().toLocaleTimeString()}</span> <span style="color:#10b981;">Audio Engine</span> Ready for timer cues and alerts</div>`
    ];
    const wrapper = document.createElement('div');
    wrapper.innerHTML = olderLogs.join('');
    terminal.insertBefore(wrapper, terminal.firstChild);
    Toast.show('Log sesi sebelumnya dimuat', 'info');
  },

toggleTimerContextMenu(idx) {
    // Close all other open menus first
    document.querySelectorAll('[id^="st-ctx-menu-"]').forEach(el => {
      if (el.id !== `st-ctx-menu-${idx}`) el.style.display = 'none';
    });
    const menu = document.getElementById(`st-ctx-menu-${idx}`);
    if (menu) {
      menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
    }
    // Close on outside click
    if (menu && menu.style.display === 'block') {
      setTimeout(() => {
        const closeOnOutside = (e) => {
          if (!menu.contains(e.target)) {
            menu.style.display = 'none';
            document.removeEventListener('click', closeOnOutside);
          }
        };
        document.addEventListener('click', closeOnOutside);
      }, 10);
    }
  },

  addAgendaAbove(idx) {
    const newItem = {
      id: 'AG-' + Date.now(),
      title: 'AGENDA BARU',
      speaker: '',
      durationSec: 600,
      cueTime: '10:00',
      type: 'countdown'
    };
    this.agendaList.splice(idx, 0, newItem);
    if (this.activeAgendaIndex >= idx) this.activeAgendaIndex++;
    this.broadcastTimerState();
    Toast.show(`Timer baru ditambahkan di atas #${idx + 1}`, 'success');
    App.render();
  },

  addAgendaBelow(idx) {
    const newItem = {
      id: 'AG-' + Date.now(),
      title: 'AGENDA BARU',
      speaker: '',
      durationSec: 600,
      cueTime: '10:00',
      type: 'countdown'
    };
    this.agendaList.splice(idx + 1, 0, newItem);
    this.broadcastTimerState();
    Toast.show(`Timer baru ditambahkan di bawah #${idx + 1}`, 'success');
    App.render();
  },

  cloneAgenda(idx) {
    const src = this.agendaList[idx];
    if (!src) return;
    const cloned = Object.assign({}, src, {
      id: 'AG-' + Date.now(),
      title: src.title + ' (Copy)'
    });
    this.agendaList.splice(idx + 1, 0, cloned);
    this.broadcastTimerState();
    Toast.show(`Timer "${src.title}" berhasil di-clone`, 'success');
    App.render();
  },

  openEditAgendaModal(idx) {
    const ag = this.agendaList[idx];
    if (!ag) return;
    const overlay = document.createElement('div');
    overlay.id = 'st-edit-agenda-modal';
    overlay.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.75); z-index:1000000; display:flex; align-items:center; justify-content:center;';
    const mins = Math.floor((ag.durationSec || 0) / 60);
    const secs = (ag.durationSec || 0) % 60;
    overlay.innerHTML = `
      <div style="background:#1a1e2b; border:1px solid #334155; border-radius:10px; padding:28px 32px; width:420px; max-width:95vw; box-shadow:0 20px 60px rgba(0,0,0,0.6);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
          <h3 style="font-size:15px; font-weight:800; color:#ffffff; margin:0;">⚙ Settings for Timer #${idx + 1}</h3>
          <button onclick="document.getElementById('st-edit-agenda-modal').remove()" style="background:none; border:none; color:#94a3b8; cursor:pointer; font-size:18px;">✕</button>
        </div>
        <div style="display:flex; flex-direction:column; gap:14px;">
          <div>
            <label style="font-size:11px; color:#94a3b8; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; display:block; margin-bottom:4px;">Title</label>
            <input id="edit-ag-title" value="${ag.title || ''}" style="width:100%; background:#0f1117; border:1px solid #334155; border-radius:6px; padding:9px 12px; color:#ffffff; font-size:13px; font-weight:600; box-sizing:border-box;" placeholder="Nama agenda...">
          </div>
          <div>
            <label style="font-size:11px; color:#94a3b8; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; display:block; margin-bottom:4px;">Speaker (opsional)</label>
            <input id="edit-ag-speaker" value="${ag.speaker || ''}" style="width:100%; background:#0f1117; border:1px solid #334155; border-radius:6px; padding:9px 12px; color:#ffffff; font-size:13px; box-sizing:border-box;" placeholder="Nama pembicara...">
          </div>
          <div>
            <label style="font-size:11px; color:#94a3b8; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; display:block; margin-bottom:6px;">Duration</label>
            <div style="display:flex; align-items:center; gap:8px;">
              <input id="edit-ag-mins" type="number" min="0" max="999" value="${mins}" style="width:70px; background:#0f1117; border:1px solid #334155; border-radius:6px; padding:9px 10px; color:#ffffff; font-size:14px; font-weight:700; font-family:var(--font-mono); text-align:center; box-sizing:border-box;">
              <span style="color:#64748b; font-size:14px; font-weight:700;">min</span>
              <input id="edit-ag-secs" type="number" min="0" max="59" value="${String(secs).padStart(2,'0')}" style="width:70px; background:#0f1117; border:1px solid #334155; border-radius:6px; padding:9px 10px; color:#ffffff; font-size:14px; font-weight:700; font-family:var(--font-mono); text-align:center; box-sizing:border-box;">
              <span style="color:#64748b; font-size:14px; font-weight:700;">sec</span>
            </div>
          </div>
        </div>
        <div style="display:flex; gap:10px; margin-top:24px; justify-content:flex-end;">
          <button onclick="document.getElementById('st-edit-agenda-modal').remove()" style="background:#1e293b; border:1px solid #334155; color:#94a3b8; padding:9px 20px; border-radius:6px; font-weight:700; cursor:pointer; font-size:13px;">Cancel</button>
          <button onclick="StageTimerView.saveEditAgenda(${idx})" style="background:#2563eb; border:none; color:#ffffff; padding:9px 24px; border-radius:6px; font-weight:700; cursor:pointer; font-size:13px;">Save</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    setTimeout(() => document.getElementById('edit-ag-title')?.focus(), 100);
  },

  saveEditAgenda(idx) {
    const title = document.getElementById('edit-ag-title')?.value.trim();
    const speaker = document.getElementById('edit-ag-speaker')?.value.trim();
    const mins = parseInt(document.getElementById('edit-ag-mins')?.value) || 0;
    const secs = parseInt(document.getElementById('edit-ag-secs')?.value) || 0;
    if (!title) { Toast.show('Judul tidak boleh kosong', 'warning'); return; }
    const total = (mins * 60) + secs;
    if (total <= 0) { Toast.show('Durasi harus lebih dari 0', 'warning'); return; }
    this.agendaList[idx] = Object.assign({}, this.agendaList[idx], {
      title: title.toUpperCase(),
      speaker: speaker || '',
      durationSec: total,
      cueTime: this.formatTime(total)
    });
    if (idx === this.activeAgendaIndex) {
      this.remainingSeconds = total;
      this.totalSeconds = total;
    }
    this.broadcastTimerState();
    document.getElementById('st-edit-agenda-modal')?.remove();
    Toast.show(`Timer #${idx + 1} berhasil diperbarui`, 'success');
    App.render();
  },

  triggerVisualFlash() {
    this.isFlashing = !this.isFlashing;
    if (this.isFlashing) {
      this.playChimeSound(880, 0.4);
    }
    this.broadcastTimerState();
    Toast.show(`⚡ Flash Kedip: ${this.isFlashing ? 'ON (MENGEDIP)' : 'OFF'}`, this.isFlashing ? 'danger' : 'amber');
    App.render();
  },

  openModeInNewTab(mode) {
    const origin = window.location.origin;
    const targetUrl = `${origin}/?view=stagetimer&mode=${mode}`;
    window.open(targetUrl, '_blank');
    Toast.show(`🚀 Membuka layar ${mode.toUpperCase()} di tab baru...`, 'cyan');
  },

  toggleBlackout() {
    this.isBlackout = !this.isBlackout;
    this.broadcastTimerState();
    Toast.show(`Layar Panggung: ${this.isBlackout ? 'BLACKOUT (HITAM)' : 'NORMAL'}`, this.isBlackout ? 'amber' : 'success');
    App.render();
  },

  addNewMessage() {
    this.messagesList.push({
      id: 'MSG-' + Date.now(),
      text: '',
      style: 'info',
      visible: false,
      color: '#3b82f6'
    });
    Toast.show('Message added', 'success');
    this.broadcastTimerState();
    App.render();
  },

  setMessageStyle(idx, style) {
    const msg = this.messagesList[idx];
    if (!msg) return;
    msg.style = style;
    const colorMap = { danger:'#ef4444', amber:'#f59e0b', success:'#10b981', info:'#3b82f6', white:'#ffffff' };
    msg.color = colorMap[style] || '#3b82f6';
    this.broadcastTimerState();
    App.render();
  },

  showToAllViewers(idx) {
    this.messagesList.forEach((m, i) => { m.visible = i === idx; });
    const msg = this.messagesList[idx];
    if (msg) this.flashMessage = { visible: true, text: msg.text, style: msg.style || 'info' };
    this.broadcastTimerState();
    App.render();
  },

  hideAllMessages() {
    this.messagesList.forEach(m => { m.visible = false; });
    this.flashMessage = { visible: false, text: '', style: 'info' };
    this.broadcastTimerState();
    App.render();
    Toast.show('All messages hidden', 'info');
  },

  deleteMessage(idx) {
    if (this.messagesList.length <= 1) {
      Toast.show('Minimal 1 pesan prompter tersisa', 'warning');
      return;
    }
    this.messagesList.splice(idx, 1);
    Toast.show('Pesan prompter dihapus', 'amber');
    App.render();
  },

  toggleMessageItemVisibility(idx) {
    const msg = this.messagesList[idx];
    if (!msg) return;

    const wasVisible = msg.visible;

    // EXCLUSIVE SHOW: matikan semua pesan lain terlebih dahulu
    this.messagesList.forEach(m => { m.visible = false; });

    if (!wasVisible) {
      // Aktifkan pesan yang dipilih (exclusive ON)
      msg.visible = true;
      this.flashMessage.text = msg.text;
      this.flashMessage.style = msg.style || 'amber';
      this.flashMessage.visible = true;
      Toast.show(`● SHOW: "${msg.text.substring(0, 30)}${msg.text.length > 30 ? '...' : ''}"`, 'success');
    } else {
      // Pesan ini sedang aktif → matikan (toggle OFF)
      this.flashMessage.visible = false;
      this.flashMessage.text = '';
      Toast.show('Pesan disembunyikan', 'amber');
    }

    this.broadcastTimerState();
    App.render();
  },

  updateMessageItemText(idx, val) {
    const msg = this.messagesList[idx];
    if (!msg) return;
    msg.text = val;
    if (msg.visible) {
      this.flashMessage.text = val;
    }
    this.broadcastTimerState();
  },

  updateAgendaTitle(idx, val) {
    if (!this.agendaList[idx]) return;
    this.agendaList[idx].title = val;
    this.broadcastTimerState();
  },

  startEditingRoomTitle() {
    this.isEditingRoomTitle = true;
    App.render();
    setTimeout(() => {
      const inp = document.getElementById('st-room-title-input');
      if (inp) {
        inp.focus();
        inp.select();
      }
    }, 50);
  },

  cancelEditingRoomTitle() {
    this.isEditingRoomTitle = false;
    App.render();
  },

  saveRoomTitle() {
    const inp = document.getElementById('st-room-title-input');
    const newTitle = inp ? inp.value.trim() : '';
    if (newTitle) {
      this.roomTitle = newTitle;
      const rooms = this.getRooms();
      const current = rooms.find(r => r.id === this.roomId);
      if (current) {
        current.title = newTitle;
        current.updatedAt = 'Baru saja';
        this.saveRooms(rooms);
      }
      this.broadcastTimerState();
      Toast.show('Judul acara berhasil diperbarui', 'success');
    }
    this.isEditingRoomTitle = false;
    App.render();
  },

  updateAgendaSpeaker(idx, val) {
    if (!this.agendaList[idx]) return;
    this.agendaList[idx].speaker = val;
    this.broadcastTimerState();
  },

  setMessageItemStyle(idx, style) {
    const msg = this.messagesList[idx];
    if (!msg) return;
    msg.style = style;
    if (msg.visible) {
      this.flashMessage.style = style;
      this.broadcastTimerState();
      App.render();
    }
  },

  toggleFlashVisibility() {
    this.flashMessage.visible = !this.flashMessage.visible;
    this.broadcastTimerState();
    Toast.show(`Teks Prompter: ${this.flashMessage.visible ? 'TAMPIL DI SCREEN' : 'SEMBUNYI'}`, this.flashMessage.visible ? 'success' : 'amber');
    App.render();
  },

  getFlashStyleBg(style) {
    if (style === 'danger') return 'rgba(239, 68, 68, 0.9)';
    if (style === 'amber') return 'rgba(245, 158, 11, 0.9)';
    if (style === 'blackout') return '#000000';
    return 'rgba(56, 189, 248, 0.9)';
  },

  getFlashStyleBorder(style) {
    if (style === 'danger') return '#ef4444';
    if (style === 'amber') return '#f59e0b';
    if (style === 'blackout') return '#ffffff';
    return '#38bdf8';
  },

  playChimeSound(freq = 660, duration = 0.3) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch(e) {}
  },

  // ── LIVE MINI PREVIEW (Real-time output view in dashboard) ──────────────
  setPreviewMode(mode) {
    this.previewMode = mode;
    const previewBox = document.getElementById('cockpit-live-preview');
    if (previewBox) {
      previewBox.innerHTML = this.renderMiniPreview();
    }
  },

  openPreviewFullscreen() {
    const modeMap = { viewer: 'speaker', agenda: 'agenda', moderator: 'moderator' };
    const targetMode = modeMap[this.previewMode] || 'speaker';
    const origin = window.location.origin;
    const targetUrl = `${origin}/?view=stagetimer&mode=${targetMode}`;
    window.open(targetUrl, '_blank');
    Toast.show(`🚀 Layar ${this.previewMode.toUpperCase()} dibuka di tab baru...`, 'cyan');
  },

  renderMiniPreview() {
    const curAgenda = this.agendaList[this.activeAgendaIndex] || this.agendaList[0];
    const nextAgenda = this.agendaList[this.activeAgendaIndex + 1] || null;
    const formatted = this.formatTime(this.remainingSeconds);

    // Timer color
    let timerColor = '#10b981';
    if (this.remainingSeconds <= 300 && this.remainingSeconds > 60) timerColor = '#f59e0b';
    else if (this.remainingSeconds <= 60 || this.remainingSeconds <= 0) timerColor = '#ef4444';

    // Blackout state
    if (this.isBlackout) {
      return `
        <div style="background:#000000; width:100%; aspect-ratio:16/10; display:flex; justify-content:center; align-items:center;">
          <div style="text-align:center;">
            <span class="material-symbols-outlined" style="font-size:28px; color:#222;">visibility_off</span>
            <div style="font-family:var(--font-mono); font-size:10px; color:#222; text-transform:uppercase; letter-spacing:0.15em; margin-top:4px;">BLACKOUT</div>
          </div>
        </div>
      `;
    }

    // Full Message Takeover on Viewer Preview (media_1789488339126.png)
    if (this.isFullMessageOnViewer && this.fullMessageText) {
      let msgColor = '#ffffff';
      let msgBorder = '#38bdf8';
      let msgBg = 'rgba(56,189,248,0.15)';
      if (this.fullMessageStyle === 'danger') {
        msgColor = '#ef4444';
        msgBorder = '#ef4444';
        msgBg = 'rgba(239,68,68,0.2)';
      } else if (this.fullMessageStyle === 'amber') {
        msgColor = '#f59e0b';
        msgBorder = '#f59e0b';
        msgBg = 'rgba(245,158,11,0.2)';
      }

      return `
        <div style="background:#05070c; width:100%; aspect-ratio:16/10; display:flex; flex-direction:column; justify-content:center; align-items:center; padding:12px; box-sizing:border-box; border:2px solid ${msgBorder}; text-align:center; position:relative;">
          <div style="position:absolute; top:6px; left:8px; display:flex; align-items:center; gap:4px;">
            <span style="font-family:var(--font-mono); font-size:7px; font-weight:800; background:${msgBg}; color:${msgColor}; padding:1px 4px; border-radius:2px;">
              FULL TEXT VIEWER
            </span>
          </div>
          <div style="font-family:var(--font-display); font-size:17px; font-weight:900; line-height:1.2; color:${msgColor}; text-shadow:0 0 15px ${msgColor}99; word-break:break-word; max-width:90%; max-height:80px; overflow:hidden;">
            ${this.fullMessageText}
          </div>
          <div style="position:absolute; bottom:6px; font-family:var(--font-mono); font-size:9px; color:#555566; font-weight:700;">
            ${formatted}
          </div>
        </div>
      `;
    }

    // Flash strobe state
    const isFlashActive = this.isFlashing;
    const flashAnim = isFlashActive ? 'animation: miniStrobePreview 0.3s infinite;' : '';
    const flashOverlay = isFlashActive ? `
      <div style="position:absolute; top:0; left:0; width:100%; background:#ffffff; color:#000; font-family:var(--font-mono); font-size:7px; font-weight:900; padding:4px 6px; text-align:center; z-index:10; box-shadow:0 0 15px rgba(255,255,255,0.8);">
        ⚡ PERHATIAN PEMBICARA ⚡
      </div>
    ` : '';

    // Background color based on time
    let bgColor = '#030509';
    if (this.remainingSeconds <= 300 && this.remainingSeconds > 60) bgColor = '#120d03';
    else if (this.remainingSeconds <= 60 && this.remainingSeconds > 0) bgColor = '#240808';
    else if (this.remainingSeconds <= 0) bgColor = '#3b0707';

    // Active flash message
    const flashMsg = (this.flashMessage.visible && this.flashMessage.text) ? this.flashMessage.text : '';
    const flashMsgStyle = this.flashMessage.style || 'info';
    const flashMsgBg = flashMsgStyle === 'danger' ? 'rgba(239,68,68,0.15)' : flashMsgStyle === 'amber' ? 'rgba(245,158,11,0.15)' : 'rgba(37,99,235,0.15)';
    const flashMsgBorder = flashMsgStyle === 'danger' ? '#ef4444' : flashMsgStyle === 'amber' ? '#f59e0b' : '#2563eb';

    if (this.previewMode === 'viewer') {
      // ── VIEWER LIVE PREVIEW (Synchronized to Customize Output) ──────────
      const cust = this.getCustomizerSettings('viewer');
      const imgEl = (cust.elements && cust.elements.find(e => e.id === 'img')) || { visible: true };
      const txt1El = (cust.elements && cust.elements.find(e => e.id === 'txt1')) || { visible: true, color: '#38bdf8' };
      const onairEl = cust.elements && cust.elements.find(e => e.id === 'onair');
      const progEl = (cust.elements && cust.elements.find(e => e.id === 'progress')) || { visible: true };

      let miniBgStyle = `background:${cust.bgColor || '#030509'};`;
      if (cust.bgImage) {
        miniBgStyle = `background-image:url('${cust.bgImage}'); background-size:cover; background-position:center;`;
      } else if (cust.bgType === 'gradient') {
        miniBgStyle = `background:${cust.bgGradient || 'linear-gradient(135deg,#0f172a,#1e3a5f,#0f172a)'};`;
      } else if (cust.bgType === 'grid') {
        miniBgStyle = `background-color:${cust.bgColor || '#0a0b10'}; background-image:url("data:image/svg+xml,%3Csvg width='14' height='14' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M7 4v6M4 7h6' stroke='%2332384e' stroke-width='0.8'/%3E%3C/svg%3E");`;
      }

      return `
        <style>
          @keyframes miniStrobePreview {
            0% { background: #ef4444; }
            25% { background: #ffffff; }
            50% { background: #f59e0b; }
            75% { background: #ffffff; }
            100% { background: #ef4444; }
          }
        </style>
        <div style="${flashAnim} ${isFlashActive ? '' : miniBgStyle} width:100%; aspect-ratio:16/10; display:flex; flex-direction:column; justify-content:space-between; align-items:center; padding:10px 12px; box-sizing:border-box; position:relative; overflow:hidden;">
          ${flashOverlay}

          <!-- Status Badge & Custom Logo -->
          <div style="display:flex; justify-content:space-between; align-items:center; width:100%; margin-top:${isFlashActive ? '16px' : '0'}; z-index:2;">
            ${imgEl.visible !== false ? (
              imgEl.logoDataUrl ? `<img src="${imgEl.logoDataUrl}" style="max-height:16px; max-width:64px; object-fit:contain;" alt="Logo">` :
              `<span style="font-family:var(--font-mono); font-size:8px; color:#10b981; background:rgba(16,185,129,0.12); padding:2px 5px; border-radius:3px; font-weight:700;">Studio OS</span>`
            ) : '<div></div>'}

            <div style="display:flex; align-items:center; gap:4px;">
              ${onairEl && onairEl.visible ? `<span style="background:rgba(34,197,94,0.2); border:1px solid #166534; color:#22c55e; font-size:7px; font-weight:800; padding:1px 4px; border-radius:2px;">ON AIR</span>` : ''}
              <span id="mini-preview-status-badge" style="background:${this.isRunning ? '#ef4444' : '#f59e0b'}; color:#fff; font-family:var(--font-mono); font-size:7px; font-weight:900; padding:1px 5px; border-radius:2px;">
                ${this.isRunning ? 'ON AIR' : 'PAUSED'}
              </span>
            </div>
          </div>

          <!-- Title with customized color -->
          ${txt1El.visible !== false ? `
            <div id="mini-viewer-title" style="font-family:var(--font-display); font-size:10px; font-weight:800; color:${isFlashActive ? '#000' : (txt1El.color || '#ffffff')}; text-align:center; line-height:1.2; margin-top:2px; z-index:2;">
              ${curAgenda.title}
            </div>
          ` : '<div style="height:4px;"></div>'}

          <!-- HUGE TIMER with custom font -->
          <div id="mini-preview-digits" style="font-family:'${cust.fontFamily || 'IBM Plex Mono'}', monospace; font-size:44px; font-weight:900; color:${isFlashActive ? '#000' : timerColor}; text-align:center; letter-spacing:0.02em; line-height:1; text-shadow:0 0 20px ${timerColor}33; z-index:2;">
            ${formatted}
          </div>

          <!-- Progress Bar -->
          ${progEl.visible !== false ? `
            <div style="width:90%; height:4px; background:#11141d; border-radius:2px; overflow:hidden; margin:4px 0 2px; z-index:2;">
              <div id="mini-preview-bar" style="height:100%; width:${Math.max(0, Math.min(100, (this.remainingSeconds / this.totalSeconds) * 100))}%; background:linear-gradient(90deg, ${timerColor}, ${timerColor}aa); border-radius:2px; transition:width 1s linear;"></div>
            </div>
          ` : '<div style="height:4px;"></div>'}

          <!-- Flash Message Banner (mini) -->
          ${flashMsg ? `
            <div style="background:${flashMsgBg}; border:1px solid ${flashMsgBorder}; border-radius:4px; padding:3px 8px; width:90%; text-align:center; margin-bottom:2px; z-index:2;">
              <div style="font-family:var(--font-mono); font-size:8px; font-weight:800; color:#ffffff;">${flashMsg}</div>
            </div>
          ` : '<div style="height:6px;"></div>'}

          <!-- Speaker name -->
          <div style="font-size:8px; color:${isFlashActive ? '#000' : '#f59e0b'}; font-weight:600; margin-bottom:2px; z-index:2;">
            ${curAgenda.speaker}
          </div>
        </div>
      `;
    } else if (this.previewMode === 'agenda') {
      // ── MINI AGENDA PREVIEW (Exact match to user controller screenshot) ─
      return `
        <div style="background:#090b10; width:100%; aspect-ratio:16/9.5; display:flex; flex-direction:column; padding:8px 10px; box-sizing:border-box; overflow:hidden; gap:5px;">
          <!-- Top Accent Line -->
          <div style="height:2px; background:#2563eb; width:100%; border-radius:1px; margin-bottom:2px;"></div>

          <!-- Mini Agenda Sequence Cards -->
          ${this.agendaList.map((ag, i) => {
            const isActive = i === this.activeAgendaIndex;
            return `
              <div style="display:flex; align-items:center; gap:8px; padding:6px 8px; background:${isActive ? '#2563eb' : '#14161f'}; border:1px solid ${isActive ? '#3b82f6' : '#222636'}; border-radius:4px;">
                <span style="font-family:var(--font-mono); font-size:9px; font-weight:800; color:${isActive ? '#ffffff' : '#64748b'}; width:12px;">${i + 1}</span>
                <span style="font-size:9.5px; font-weight:700; color:${isActive ? '#ffffff' : '#94a3b8'}; text-transform:uppercase; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; flex:1;">${ag.title}</span>
                <span ${isActive ? 'id="mini-agenda-active-cue"' : ''} style="font-family:var(--font-mono); font-size:9px; font-weight:800; color:${isActive ? '#ffffff' : '#64748b'};">${isActive ? formatted : (ag.cueTime || this.formatTime(ag.durationSec))}</span>
              </div>
            `;
          }).join('')}
        </div>
      `;

    } else {
      // ── MODERATOR VIEW MINI PREVIEW (Exact match to Cue Monitor Card) ──
      return `
        <div style="background:#05070c; width:100%; aspect-ratio:16/10; display:flex; flex-direction:column; padding:10px 12px; box-sizing:border-box; overflow:hidden; border:1px solid #1a1d28; border-radius:6px;">
          <!-- Header -->
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; padding-bottom:4px; border-bottom:1px solid #1a1d28;">
            <span style="font-family:var(--font-mono); font-size:8px; font-weight:800; color:var(--accent-cyan, #38bdf8);">MODERATOR CUE</span>
            <span id="mini-moderator-status-badge" style="background:${this.isRunning ? '#ef4444' : '#f59e0b'}; color:#fff; font-family:var(--font-mono); font-size:7px; font-weight:900; padding:1px 5px; border-radius:2px;">
              ${this.isRunning ? 'ON AIR' : 'PAUSED'}
            </span>
          </div>

          <!-- Current Session (Matches Left Card of Cue Monitor) -->
          <div style="background:rgba(37,99,235,0.08); border-left:2px solid #2563eb; border-radius:2px; padding:4px 8px; margin-bottom:4px;">
            <div style="font-size:7px; font-weight:700; color:#2563eb; text-transform:uppercase;">NOW PLAYING</div>
            <div id="mini-moderator-cur-title" style="font-size:9.5px; font-weight:800; color:#ffffff; margin-top:1px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${curAgenda.title}</div>
            <div id="mini-moderator-cur-speaker" style="font-size:7.5px; color:#f59e0b;">${curAgenda.speaker}</div>
          </div>

          <!-- BIG TIMER with id="mini-moderator-digits" for live sync -->
          <div id="mini-moderator-digits" style="font-family:var(--font-mono); font-size:32px; font-weight:900; color:${timerColor}; text-align:center; letter-spacing:0.02em; line-height:1; margin:4px 0; text-shadow:0 0 15px ${timerColor}33;">
            ${formatted}
          </div>

          <!-- Next Session (Matches Right Card of Cue Monitor) -->
          ${nextAgenda ? `
            <div style="background:rgba(16,185,129,0.06); border-left:2px solid #10b981; border-radius:2px; padding:4px 8px; margin-top:auto;">
              <div style="font-size:7px; font-weight:700; color:#10b981; text-transform:uppercase;">UP NEXT</div>
              <div id="mini-moderator-next-title" style="font-size:8.5px; font-weight:700; color:#ffffff; margin-top:1px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${nextAgenda.title}</div>
              <div id="mini-moderator-next-speaker" style="font-size:7px; color:#888899;">${nextAgenda.speaker} · ${this.formatTime(nextAgenda.durationSec)}</div>
            </div>
          ` : `
            <div id="mini-moderator-next-title" style="margin-top:auto; text-align:center; font-size:7.5px; color:#555666; font-style:italic;">Ini adalah agenda sesi terakhir. Tidak ada sesi berikutnya.</div>
          `}
        </div>
      `;
    }
  },

  // ── SELECTION MODES (Timers & Messages) ───────────────────────────
  enterAgendaSelectMode() {
    this.isAgendaSelectMode = true;
    this.selectedAgendaIds = [];
    App.render();
  },

  exitAgendaSelectMode() {
    this.isAgendaSelectMode = false;
    this.selectedAgendaIds = [];
    App.render();
  },

  toggleAgendaSelection(id) {
    if (this.selectedAgendaIds.includes(id)) {
      this.selectedAgendaIds = this.selectedAgendaIds.filter(x => x !== id);
    } else {
      this.selectedAgendaIds.push(id);
    }
    App.render();
  },

  toggleSelectAllAgenda() {
    if (this.selectedAgendaIds.length === this.agendaList.length) {
      this.selectedAgendaIds = [];
    } else {
      this.selectedAgendaIds = this.agendaList.map(a => a.id);
    }
    App.render();
  },

  deleteSelectedAgenda() {
    if (this.selectedAgendaIds.length === 0) {
      Toast.show('Pilih timer terlebih dahulu', 'warning');
      return;
    }
    if (this.agendaList.length - this.selectedAgendaIds.length < 1) {
      Toast.show('Minimal 1 timer wajib ada', 'warning');
      return;
    }
    this.agendaList = this.agendaList.filter(a => !this.selectedAgendaIds.includes(a.id));
    this.selectedAgendaIds = [];
    if (this.activeAgendaIndex >= this.agendaList.length) {
      this.activeAgendaIndex = this.agendaList.length - 1;
    }
    Toast.show('Timer yang dipilih berhasil dihapus', 'warning');
    this.broadcastTimerState();
    App.render();
  },

  duplicateSelectedAgenda() {
    if (this.selectedAgendaIds.length === 0) {
      Toast.show('Pilih timer untuk diduplikat', 'warning');
      return;
    }
    const toDup = this.agendaList.filter(a => this.selectedAgendaIds.includes(a.id));
    toDup.forEach(item => {
      this.agendaList.push({
        ...item,
        id: 'AG-' + (Date.now() + Math.floor(Math.random() * 1000)),
        title: item.title + ' (Copy)'
      });
    });
    this.selectedAgendaIds = [];
    Toast.show(`${toDup.length} timer berhasil diduplikat!`, 'success');
    this.broadcastTimerState();
    App.render();
  },

  enterMessagesSelectMode() {
    this.isMessagesSelectMode = true;
    this.selectedMessageIds = [];
    App.render();
  },

  exitMessagesSelectMode() {
    this.isMessagesSelectMode = false;
    this.selectedMessageIds = [];
    App.render();
  },

  toggleMessageSelection(id) {
    if (this.selectedMessageIds.includes(id)) {
      this.selectedMessageIds = this.selectedMessageIds.filter(x => x !== id);
    } else {
      this.selectedMessageIds.push(id);
    }
    App.render();
  },

  toggleSelectAllMessages() {
    if (this.selectedMessageIds.length === this.messagesList.length) {
      this.selectedMessageIds = [];
    } else {
      this.selectedMessageIds = this.messagesList.map(m => m.id);
    }
    App.render();
  },

  deleteSelectedMessages() {
    if (this.selectedMessageIds.length === 0) {
      Toast.show('Pilih pesan terlebih dahulu', 'warning');
      return;
    }
    if (this.messagesList.length - this.selectedMessageIds.length < 1) {
      Toast.show('Minimal 1 pesan wajib ada', 'warning');
      return;
    }
    this.messagesList = this.messagesList.filter(m => !this.selectedMessageIds.includes(m.id));
    this.selectedMessageIds = [];
    Toast.show('Pesan yang dipilih berhasil dihapus', 'warning');
    this.broadcastTimerState();
    App.render();
  },

  duplicateSelectedMessages() {
    if (this.selectedMessageIds.length === 0) {
      Toast.show('Pilih pesan untuk diduplikat', 'warning');
      return;
    }
    const toDup = this.messagesList.filter(m => this.selectedMessageIds.includes(m.id));
    toDup.forEach(item => {
      this.messagesList.push({
        ...item,
        id: 'MSG-' + (Date.now() + Math.floor(Math.random() * 1000)),
        text: item.text + ' (Copy)'
      });
    });
    this.selectedMessageIds = [];
    Toast.show(`${toDup.length} pesan berhasil diduplikat!`, 'success');
    this.broadcastTimerState();
    App.render();
  },

  // ── FULLSCREEN MESSAGE ON VIEWER (media_1789488339126.png) ──────────
  toggleFullMessageOnViewer(idx) {
    if (idx === null || (this.isFullMessageOnViewer && this.fullMessageActiveIndex === idx)) {
      this.isFullMessageOnViewer = false;
      this.fullMessageText = '';
      this.fullMessageActiveIndex = null;
      Toast.show('📺 Layar Viewer kembali ke tampilan timer normal', 'info');
    } else {
      const msg = this.messagesList[idx];
      if (!msg) return;
      this.isFullMessageOnViewer = true;
      this.fullMessageText = msg.text;
      this.fullMessageStyle = msg.style || 'danger';
      this.fullMessageActiveIndex = idx;
      Toast.show(`📺 Full Teks "${msg.text}" AKTIF di layar Viewer!`, 'cyan');
    }

    this.broadcastTimerState();

    // Update live mini preview in cockpit immediately
    const previewBox = document.getElementById('cockpit-live-preview');
    if (previewBox) {
      previewBox.innerHTML = this.renderMiniPreview();
    }

    // Re-render controller cockpit so the icon highlights active/inactive
    App.render();
  },

  // ── LIVE CONNECTIONS PRESENCE & MODAL (media_1789488400191.png) ─────
  initLiveConnectionsSync() {
    if (!window._stCustomizerStorageListener) {
      window._stCustomizerStorageListener = true;
      window.addEventListener('storage', (e) => {
        if (e.key && e.key.startsWith('mose_st_customizer')) {
          App.render();
        }
      });
    }

    if (this._syncInitialized) return;
    this._syncInitialized = true;

    // Immediately fetch master server timer state on view load for real-time consistency
    fetch('/api/stagetimer/state')
      .then(res => res.json())
      .then(data => {
        if (data && data.ok && data.state) {
          this.handleRemoteSync(data.state, true);
        }
      })
      .catch(err => console.warn('[StageTimer] Failed to fetch initial state:', err));

    try {
      this.syncChannel = new BroadcastChannel('mose_stagetimer_clients');
      this.syncChannel.onmessage = (e) => {
        const data = e.data;
        if (!data) return;
        if (data.type === 'STAGE_CUSTOMIZER_UPDATED') {
          if (data.state && data.target) {
            try {
              localStorage.setItem('mose_st_customizer_' + data.target.toLowerCase(), JSON.stringify(data.state));
            } catch(err) {}
            App.render();
          }
        } else if (data.type === 'TIMER_SYNC_LOCAL' && data.state) {
          this.handleRemoteSync(data.state, true);
        } else if (data.type === 'ANNOUNCE') {
          if (data.client && data.client.id !== window._stClientId) {
            const exists = this.remoteClients.find(c => c.id === data.client.id);
            if (!exists) {
              this.remoteClients.push(data.client);
              this.handleStageClientsUpdate(this.remoteClients);
            }
            try {
              this.syncChannel.postMessage({
                type: 'PRESENCE_REPLY',
                client: this.getLocalClientInfo()
              });
            } catch(err) {}
          }
        } else if (data.type === 'PRESENCE_REPLY') {
          if (data.client && data.client.id !== window._stClientId) {
            const exists = this.remoteClients.find(c => c.id === data.client.id);
            if (!exists) {
              this.remoteClients.push(data.client);
              this.handleStageClientsUpdate(this.remoteClients);
            }
          }
        } else if (data.type === 'LEAVE') {
          if (data.clientId) {
            this.remoteClients = this.remoteClients.filter(c => c.id !== data.clientId);
            this.handleStageClientsUpdate(this.remoteClients);
          }
        } else if (data.type === 'RELOAD_ALL') {
          if (this.activeView !== 'cockpit') {
            window.location.reload();
          }
        } else if (data.type === 'KICK_ALL') {
          if (this.activeView !== 'cockpit') {
            Toast.show('Koneksi Anda telah diputus oleh Controller', 'warning');
          }
        }
      };
    } catch(e) {}

    // Announce our presence
    this.announcePresence();

    window.addEventListener('beforeunload', () => {
      this.leavePresence();
    });

    // Heartbeat every 3 seconds
    setInterval(() => {
      this.announcePresence();
    }, 3000);
  },

  getLocalClientInfo() {
    if (!window._stClientId) {
      window._stClientId = Math.random().toString(16).substring(2, 10);
    }
    if (!window._stConnectedAt) {
      window._stConnectedAt = Date.now();
    }

    const ua = navigator.userAgent;
    let browser = 'Chrome';
    if (ua.includes('Edg/')) browser = 'Edge';
    else if (ua.includes('Chrome/')) browser = 'Chrome';
    else if (ua.includes('Safari/') && !ua.includes('Chrome')) browser = 'Safari';
    else if (ua.includes('Firefox/')) browser = 'Firefox';

    let os = 'Windows';
    if (ua.includes('Windows')) os = 'Windows';
    else if (ua.includes('Macintosh') || ua.includes('Mac OS')) os = 'macOS';
    else if (ua.includes('iPhone')) os = 'iPhone';
    else if (ua.includes('iPad')) os = 'iPad';
    else if (ua.includes('Android')) os = 'Android';
    else if (ua.includes('Linux')) os = 'Linux';

    const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);

    let role = 'Viewer';
    let roleLabel = 'Viewer';
    let displayName = `${isMobile ? 'Mobile' : 'Desktop'} Display (${browser} · ${os})`;

    if (this.activeView === 'cockpit') {
      role = 'Controller';
      roleLabel = 'Controller';
      displayName = `Stage Controller (${isMobile ? 'Mobile' : 'Desktop'} · ${browser})`;
    } else if (this.activeView === 'speaker' || this.activeView === 'viewer') {
      role = 'Viewer';
      roleLabel = 'Viewer';
      displayName = `Viewer Screen (${browser} · ${os})`;
    } else if (this.activeView === 'agenda') {
      role = 'Agenda';
      roleLabel = 'Agenda';
      displayName = `Agenda Screen (${browser} · ${os})`;
    } else if (this.activeView === 'moderator') {
      role = 'Moderator';
      roleLabel = 'Moderator';
      displayName = `Moderator Cue (${browser} · ${os})`;
    } else if (this.activeView === 'obs') {
      role = 'OBS Overlay';
      roleLabel = 'OBS Overlay';
      displayName = `OBS Overlay (${browser} · ${os})`;
    }

    return {
      id: window._stClientId,
      role,
      roleLabel,
      displayName,
      device: `${isMobile ? 'Mobile' : 'Desktop'} (${browser} · ${os})`,
      browser,
      os,
      isController: role === 'Controller',
      connectedAt: window._stConnectedAt,
      transport: 'websocket'
    };
  },

  getAllActiveClients() {
    const myClient = this.getLocalClientInfo();
    const map = new Map();
    // Current local client always present
    map.set(myClient.id, myClient);

    if (Array.isArray(this.remoteClients)) {
      this.remoteClients.forEach(c => {
        if (c && c.id) {
          if (c.id === myClient.id) {
            map.set(myClient.id, { ...c, ...myClient });
          } else {
            map.set(c.id, c);
          }
        }
      });
    }

    return Array.from(map.values()).slice(0, this.maxLiveConnections);
  },

  getLiveConnectionsCount() {
    return Math.min(this.maxLiveConnections, Math.max(1, this.getAllActiveClients().length));
  },

  formatElapsedConnectionTime(timestamp) {
    if (!timestamp) return '1s';
    const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
    if (diffSec < 60) return `${diffSec}s`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m`;
    const diffHours = Math.floor(diffMin / 60);
    const remMin = diffMin % 60;
    return `${diffHours}h ${remMin}m`;
  },

  announcePresence() {
    const myClient = this.getLocalClientInfo();
    if (window.AppWebSocket && window.AppWebSocket.readyState === 1) {
      window.AppWebSocket.send(JSON.stringify({
        type: 'STAGE_CLIENT_ANNOUNCE',
        client: myClient
      }));
    }
    if (this.syncChannel) {
      try {
        this.syncChannel.postMessage({
          type: 'ANNOUNCE',
          client: myClient
        });
      } catch(e) {}
    }
  },

  leavePresence() {
    if (window._stClientId) {
      if (window.AppWebSocket && window.AppWebSocket.readyState === 1) {
        window.AppWebSocket.send(JSON.stringify({
          type: 'STAGE_CLIENT_LEAVE',
          clientId: window._stClientId
        }));
      }
      if (this.syncChannel) {
        try {
          this.syncChannel.postMessage({
            type: 'LEAVE',
            clientId: window._stClientId
          });
        } catch(e) {}
      }
    }
  },

  handleStageClientsUpdate(clients) {
    if (Array.isArray(clients)) {
      this.remoteClients = clients;
    }
    const count = this.getLiveConnectionsCount();
    this.liveConnectionsCount = count;

    // Update Cockpit button label
    const cockpitBtn = document.getElementById('live-connections-cockpit-label');
    if (cockpitBtn) {
      cockpitBtn.innerText = `Live Connections (${count}/${this.maxLiveConnections})`;
    }

    // Update modal if open
    const modalEl = document.getElementById('stagetimer-live-connections-modal');
    if (modalEl) {
      modalEl.innerHTML = this.renderLiveConnectionsModalContent();
    }
  },

  openLiveConnectionsModal() {
    const existing = document.getElementById('stagetimer-live-connections-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'stagetimer-live-connections-modal';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:100000; background:rgba(0,0,0,0.75); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:16px; box-sizing:border-box; font-family:var(--font-sans);';

    overlay.innerHTML = this.renderLiveConnectionsModalContent();
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);

    if (window._connTimeTicker) clearInterval(window._connTimeTicker);
    window._connTimeTicker = setInterval(() => {
      StageTimerView.updateModalConnectionTimes();
    }, 1000);
  },

  closeLiveConnectionsModal() {
    if (window._connTimeTicker) {
      clearInterval(window._connTimeTicker);
      window._connTimeTicker = null;
    }
    const m = document.getElementById('stagetimer-live-connections-modal');
    if (m) m.remove();
  },

  updateModalConnectionTimes() {
    const timeSpans = document.querySelectorAll('[data-client-conn-time]');
    timeSpans.forEach(span => {
      const connAt = parseInt(span.getAttribute('data-connected-at'), 10);
      if (connAt) {
        span.innerText = `connected ${this.formatElapsedConnectionTime(connAt)}`;
      }
    });
  },

  renderLiveConnectionsModalContent() {
    const clients = this.getAllActiveClients();
    const count = this.getLiveConnectionsCount();
    const roleOrder = ['Controller', 'Viewer', 'Agenda', 'Moderator', 'OBS Overlay'];
    const grouped = {};
    clients.forEach(c => {
      const r = c.role || 'Viewer';
      if (!grouped[r]) grouped[r] = [];
      grouped[r].push(c);
    });

    let overallIdx = 1;
    let listHtml = '';

    roleOrder.forEach(r => {
      const items = grouped[r];
      if (items && items.length > 0) {
        listHtml += `
          <div style="font-size:11px; font-weight:700; color:#888899; margin-top:4px;">
            ${r} (${items.length})
          </div>
        `;

        items.forEach(cl => {
          const itemIdx = overallIdx++;
          const isMe = cl.id === (window._stClientId || this.getLocalClientInfo().id);
          const elapsed = this.formatElapsedConnectionTime(cl.connectedAt);

          listHtml += `
            <div style="background:#0c0e14; border:1px solid #1a1e2b; border-radius:8px; padding:12px 14px; display:flex; justify-content:space-between; align-items:center;">
              <div style="display:flex; align-items:center; gap:10px;">
                <span style="font-family:var(--font-mono); font-size:12px; color:#555566; font-weight:700; width:20px;">#${itemIdx}</span>
                <span style="width:8px; height:8px; border-radius:50%; background:#10b981; box-shadow:0 0 8px #10b981; display:inline-block;"></span>
                <div>
                  <div style="display:flex; align-items:center; gap:6px;">
                    <span style="font-size:13px; font-weight:800; color:#ffffff;">${cl.displayName}</span>
                    ${cl.isController ? `<span style="color:#f59e0b; font-size:12px;">👑</span>` : ''}
                    ${isMe ? `
                      <span style="background:#1e2333; color:#94a3b8; font-size:10px; font-weight:700; padding:1px 6px; border-radius:3px;">You</span>
                    ` : `
                      <span style="background:#132338; color:#38bdf8; font-size:10px; font-weight:700; padding:1px 6px; border-radius:3px;">${cl.roleLabel || cl.role}</span>
                    `}
                  </div>
                  <div style="font-family:var(--font-mono); font-size:11px; color:#64748b; margin-top:2px;">
                    ID: ${cl.id} · ${cl.transport || 'websocket'} · <span data-client-conn-time="${cl.id}" data-connected-at="${cl.connectedAt}">connected ${elapsed}</span>
                  </div>
                </div>
              </div>

              <!-- More Options -->
              <!-- More Options -->
              <div style="position:relative;" id="st-conn-wrap-${cl.id}">
                <button class="btn btn-secondary btn-sm" onclick="event.stopPropagation(); StageTimerView.toggleClientOptions(event, '${cl.id}', '${(cl.displayName || '').replace(/['"\\]/g, '')}')" style="background:#161924; border:1px solid #232838; color:#94a3b8; padding:4px 8px; cursor:pointer;" title="Opsi Client">
                  •••
                </button>
                <div id="st-conn-ctx-${cl.id}" class="st-conn-dropdown" style="display:none; position:absolute; right:0; top:calc(100% + 4px); background:#1e2433; border:1px solid #334155; border-radius:6px; z-index:99999; min-width:160px; box-shadow:0 8px 24px rgba(0,0,0,0.6); overflow:hidden;">
                  <div onclick="event.stopPropagation(); StageTimerView.pingClient('${cl.id}', '${(cl.displayName || '').replace(/['"\\]/g, '')}')" style="padding:8px 12px; font-size:11px; color:#e2e8f0; cursor:pointer; display:flex; align-items:center; gap:8px;" onmouseover="this.style.background='#283146'" onmouseout="this.style.background='transparent'">
                    <span class="material-symbols-outlined" style="font-size:14px; color:#f59e0b;">notifications_active</span> Ping Layar
                  </div>
                  <div onclick="event.stopPropagation(); StageTimerView.reloadSingleClient('${cl.id}', '${(cl.displayName || '').replace(/['"\\]/g, '')}')" style="padding:8px 12px; font-size:11px; color:#e2e8f0; cursor:pointer; display:flex; align-items:center; gap:8px;" onmouseover="this.style.background='#283146'" onmouseout="this.style.background='transparent'">
                    <span class="material-symbols-outlined" style="font-size:14px; color:#38bdf8;">refresh</span> Reload Client
                  </div>
                  <div onclick="event.stopPropagation(); StageTimerView.copyClientId('${cl.id}')" style="padding:8px 12px; font-size:11px; color:#e2e8f0; cursor:pointer; display:flex; align-items:center; gap:8px;" onmouseover="this.style.background='#283146'" onmouseout="this.style.background='transparent'">
                    <span class="material-symbols-outlined" style="font-size:14px; color:#a3e635;">content_copy</span> Copy Client ID
                  </div>
                  ${!isMe ? `
                  <div onclick="event.stopPropagation(); StageTimerView.kickSingleClient('${cl.id}', '${(cl.displayName || '').replace(/['"\\]/g, '')}')" style="padding:8px 12px; font-size:11px; color:#ef4444; cursor:pointer; display:flex; align-items:center; gap:8px; border-top:1px solid #283146;" onmouseover="this.style.background='rgba(239,68,68,0.15)'" onmouseout="this.style.background='transparent'">
                    <span class="material-symbols-outlined" style="font-size:14px; color:#ef4444;">logout</span> Disconnect Client
                  </div>
                  ` : ''}
                </div>
              </div>
            </div>
          `;
        });
      }
    });

    return `
      <div style="background:#12141c; border:1px solid #202433; border-radius:12px; width:580px; max-width:96vw; box-shadow:0 24px 60px rgba(0,0,0,0.85); overflow:hidden; display:flex; flex-direction:column; color:#ffffff;">
        
        <!-- MODAL HEADER (media_1789488400191.png) -->
        <div style="display:flex; justify-content:space-between; align-items:center; padding:16px 20px; border-bottom:1px solid #1a1d28;">
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:28px; height:28px; border-radius:6px; background:#1a1f2e; display:flex; align-items:center; justify-content:center; border:1px solid #252b3e;">
              <span class="material-symbols-outlined" style="font-size:18px; color:#ffffff;">hub</span>
            </div>
            <div id="live-conn-modal-header-title" style="font-size:14px; font-weight:800; color:#ffffff;">
              Live Connections (${count}/${this.maxLiveConnections})
            </div>
          </div>
          <button onclick="StageTimerView.closeLiveConnectionsModal()" style="background:none; border:none; color:#64748b; font-size:16px; cursor:pointer; padding:4px;">
            ✕
          </button>
        </div>

        <!-- MODAL BODY -->
        <div id="live-conn-modal-body" style="padding:20px; display:flex; flex-direction:column; gap:14px; min-height:160px; max-height:60vh; overflow-y:auto;">
          ${listHtml}

          <div style="font-size:11px; color:#555566; font-style:italic; margin-top:4px;">
            Maksimal 10 live connections diperbolehkan secara bersamaan untuk controller, viewer, moderator, dan OBS overlay.
          </div>
        </div>

        <!-- MODAL FOOTER (media_1789488400191.png) -->
        <div style="display:flex; justify-content:space-between; align-items:center; padding:14px 20px; border-top:1px solid #1a1d28; background:#0e1017;">
          <div style="display:flex; gap:16px;">
            <button onclick="StageTimerView.kickAllConnections()" style="background:none; border:none; color:#64748b; font-size:12px; cursor:pointer; padding:0; text-decoration:none;" onmouseover="this.style.color='#ef4444'" onmouseout="this.style.color='#64748b'">
              Kick all
            </button>
            <button onclick="StageTimerView.forceReloadAll()" style="background:none; border:none; color:#64748b; font-size:12px; cursor:pointer; padding:0; text-decoration:none;" onmouseover="this.style.color='#38bdf8'" onmouseout="this.style.color='#64748b'">
              Force reload all
            </button>
          </div>
          <button onclick="StageTimerView.closeLiveConnectionsModal()" class="btn btn-secondary btn-md" style="background:#1e2333; border:1px solid #2a3147; color:#ffffff; font-size:12px; font-weight:700; padding:6px 18px; border-radius:6px; cursor:pointer;">
            Close
          </button>
        </div>

      </div>
    `;
  },

  kickAllConnections() {
    if (window.AppWebSocket && window.AppWebSocket.readyState === 1) {
      window.AppWebSocket.send(JSON.stringify({ type: 'STAGE_KICK_ALL' }));
    }
    if (this.syncChannel) {
      try { this.syncChannel.postMessage({ type: 'KICK_ALL' }); } catch(e) {}
    }
    this.remoteClients = [];
    this.liveConnectionsCount = 1;
    Toast.show('Semua koneksi remote telah diputus', 'warning');
    const modalEl = document.getElementById('stagetimer-live-connections-modal');
    if (modalEl) {
      modalEl.innerHTML = this.renderLiveConnectionsModalContent();
    }
    const cockpitBtn = document.getElementById('live-connections-cockpit-label');
    if (cockpitBtn) {
      cockpitBtn.innerText = `Live Connections (1/${this.maxLiveConnections})`;
    }
  },

  forceReloadAll() {
    if (window.AppWebSocket && window.AppWebSocket.readyState === 1) {
      window.AppWebSocket.send(JSON.stringify({ type: 'STAGE_RELOAD_ALL' }));
    }
    if (this.syncChannel) {
      try { this.syncChannel.postMessage({ type: 'RELOAD_ALL' }); } catch(e) {}
    }
    Toast.show('Perintah Force Reload dikirim ke semua client', 'cyan');
  },

  copyShareLink(url, label) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        Toast.show(`📋 Link ${label} Berhasil Disalin!`, 'success');
      }).catch(() => {
        Toast.show(`Link: ${url}`, 'info');
      });
    } else {
      Toast.show(`Link: ${url}`, 'info');
    }
  },

  showQRCodeModal(url, label) {
    // Remove existing QR modal if any
    const existingQR = document.getElementById('st-qr-overlay');
    if (existingQR) existingQR.remove();

    // Create overlay
    const overlay = document.createElement('div');
    overlay.id = 'st-qr-overlay';
    overlay.style.cssText = `
      position:fixed; top:0; left:0; width:100vw; height:100vh;
      background:rgba(0,0,0,0.85); backdrop-filter:blur(8px);
      z-index:999999; display:flex; align-items:center; justify-content:center;
    `;
    overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

    overlay.innerHTML = `
      <div style="background:#131720; border:1px solid #1e2332; border-radius:16px; padding:28px 32px; width:340px; box-shadow:0 24px 80px rgba(0,0,0,0.7); display:flex; flex-direction:column; align-items:center; gap:16px; position:relative;">
        <button onclick="document.getElementById('st-qr-overlay').remove()" style="position:absolute;top:12px;right:14px;background:transparent;border:none;color:#64748b;font-size:20px;cursor:pointer;line-height:1;">✕</button>
        <div style="font-family:var(--font-mono);font-size:10px;color:#64748b;letter-spacing:0.12em;text-transform:uppercase;">QR Code</div>
        <div style="font-size:15px;font-weight:700;color:#ffffff;text-align:center;">${label}</div>
        <div style="background:#ffffff;padding:16px;border-radius:10px;">
          <div id="st-qr-canvas"></div>
        </div>
        <div style="font-size:10px;color:#475569;font-family:var(--font-mono);text-align:center;word-break:break-all;max-width:270px;">${url}</div>
        <div style="display:flex;gap:8px;width:100%;">
          <button onclick="StageTimerView.copyShareLink('${url.replace(/'/g, "\\'").replace(/"/g, '&quot;')}','${label}')" style="flex:1;background:#1e2332;border:1px solid #282c3d;border-radius:8px;color:#94a3b8;padding:9px;font-size:12px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:5px;">
            <span class="material-symbols-outlined" style="font-size:15px;">content_copy</span> Copy Link
          </button>
          <button id="st-qr-download" style="flex:1;background:#10b981;border:none;border-radius:8px;color:#000;padding:9px;font-size:12px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:5px;">
            <span class="material-symbols-outlined" style="font-size:15px;">download</span> Download
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    // Generate QR code using qrcode.js library
    try {
      const qrContainer = document.getElementById('st-qr-canvas');
      if (typeof QRCode !== 'undefined') {
        const qr = new QRCode(qrContainer, {
          text: url,
          width: 200,
          height: 200,
          colorDark: '#000000',
          colorLight: '#ffffff',
          correctLevel: QRCode.CorrectLevel.M
        });

        // Wire download button
        const dlBtn = document.getElementById('st-qr-download');
        if (dlBtn) {
          dlBtn.onclick = () => {
            setTimeout(() => {
              const canvas = qrContainer.querySelector('canvas');
              if (canvas) {
                const a = document.createElement('a');
                a.download = `qr-${label.replace(/\s+/g,'-').toLowerCase()}.png`;
                a.href = canvas.toDataURL('image/png');
                a.click();
                Toast.show('QR Code downloaded!', 'success');
              } else {
                const img = qrContainer.querySelector('img');
                if (img) {
                  const a = document.createElement('a');
                  a.download = `qr-${label.replace(/\s+/g,'-').toLowerCase()}.png`;
                  a.href = img.src;
                  a.click();
                  Toast.show('QR Code downloaded!', 'success');
                }
              }
            }, 200);
          };
        }
      } else {
        // Fallback: use Google Charts API for QR
        const encodedUrl = encodeURIComponent(url);
        qrContainer.innerHTML = `<img src="https://chart.googleapis.com/chart?cht=qr&chs=200x200&chl=${encodedUrl}&choe=UTF-8" style="width:200px;height:200px;border-radius:4px;" alt="QR Code">`;
        const dlBtn = document.getElementById('st-qr-download');
        if (dlBtn) {
          dlBtn.onclick = () => {
            const a = document.createElement('a');
            a.download = `qr-${label.replace(/\s+/g,'-').toLowerCase()}.png`;
            a.href = `https://chart.googleapis.com/chart?cht=qr&chs=400x400&chl=${encodedUrl}&choe=UTF-8`;
            a.target = '_blank';
            a.click();
          };
        }
      }
    } catch(err) {
      console.error('QR generation error:', err);
      const encodedUrl = encodeURIComponent(url);
      document.getElementById('st-qr-canvas').innerHTML =
        `<img src="https://chart.googleapis.com/chart?cht=qr&chs=200x200&chl=${encodedUrl}&choe=UTF-8" style="width:200px;height:200px;" alt="QR Code">`;
    }
  },


  openShareLinksModal() {
    this.closeAllDropdowns();
    const existing = document.getElementById('stagetimer-share-modal');
    if (existing) existing.remove();

    const origin = window.location.origin;
    const roomId = this.roomId || 'ROOM-XXXX';
    const sig = () => Math.random().toString(36).substring(2,10) + Math.random().toString(36).substring(2,18) + Math.random().toString(36).substring(2,10) + Math.random().toString(36).substring(2,10);

    // Define all 5 link types matching the reference screenshots
    const linkTypes = [
      {
        id: 'viewer', label: 'VIEWER', isPrivate: false,
        locked: false,
        url: `${origin}/r/${roomId}/`,
        thumbBg: '#111217',
        thumbContent: `<div style="font-family:'IBM Plex Mono',monospace;font-size:14px;font-weight:900;color:#10b981;text-align:center;line-height:1;">10:00</div><div style="width:80%;height:3px;background:linear-gradient(to right,#10b981 50%,#f59e0b 75%,#ef4444);border-radius:2px;margin:3px auto 0;"></div>`,
        description: 'A fullscreen display of timers, messages, and other selected elements for presenters. Intended to be used as a confidence monitor for talents on stage who need visual timing cues without access to controls.',
        permissions: [
          {label:'View active timer', enabled:true},
          {label:'View active message', enabled:true},
          {label:'View all messages', enabled:false},
          {label:'Edit timers', enabled:false},
          {label:'Edit messages', enabled:false}
        ],
        options: [
          {type:'text', id:'sl-viewer-name', label:'Name', placeholder:'Enter device name (optional)'},
          {type:'select', id:'sl-viewer-mirror', label:'Mirror', options:['Not mirrored','Mirrored horizontally','Mirrored vertically']},
          {type:'select', id:'sl-viewer-notable', label:'Notable', options:['None','Speaker','Title','Both']},
          {type:'checkbox', id:'sl-viewer-hide', label:'Hide', checkLabel:'Hide controls overlay'},
          {type:'checkbox', id:'sl-viewer-notes', label:'Notes', checkLabel:'Show timer notes'},
          {type:'number', id:'sl-viewer-delay', label:'Delay', value:'0'},
          {type:'select', id:'sl-viewer-bg', label:'Background', options:['Default','Dark','Light','Corporate','Galaxy']},
          {type:'customizer', label:'Customize'}
        ]
      },
      {
        id: 'controller', label: 'CONTROLLER', isPrivate: true,
        locked: true,
        url: `${origin}/r/${roomId}/controller/?signature-${sig()}`,
        thumbBg: '#0d1017',
        thumbContent: `<div style="width:100%;display:flex;flex-direction:column;gap:2px;padding:2px;">
          <div style="display:flex;gap:2px;"><div style="flex:1;height:5px;background:#1e2332;border-radius:1px;"></div><div style="flex:3;height:5px;background:#2563eb;border-radius:1px;"></div></div>
          <div style="display:flex;gap:1px;"><div style="flex:1;height:8px;background:#1e2332;border-radius:1px;"></div><div style="flex:1;height:8px;background:#1e2332;border-radius:1px;"></div><div style="flex:1;height:8px;background:#1e2332;border-radius:1px;"></div></div>
          <div style="display:flex;gap:1px;"><div style="flex:2;height:4px;background:#ef4444;border-radius:1px;"></div><div style="flex:1;height:4px;background:#10b981;border-radius:1px;"></div></div>
        </div>`,
        description: 'Complete access to add and run timers, create messages, and manage all connected devices. Designed for production staff and collaborators who need full control over the event timing.',
        permissions: [
          {label:'View active timer', enabled:true},
          {label:'View active message', enabled:true},
          {label:'View all timers', enabled:true},
          {label:'View all messages', enabled:true},
          {label:'Edit timers', enabled:true},
          {label:'Edit messages', enabled:true}
        ],
        options: [
          {type:'text', id:'sl-ctrl-name', label:'Name', placeholder:'Enter device name (optional)'}
        ]
      },
      {
        id: 'agenda', label: 'AGENDA', isPrivate: false,
        locked: false,
        url: `${origin}/r/${roomId}/agenda/`,
        thumbBg: '#0d1017',
        thumbContent: `<div style="width:100%;display:flex;flex-direction:column;gap:2px;padding:2px;">
          <div style="display:flex;gap:2px;"><div style="flex:1;height:3px;background:#2563eb;border-radius:1px;"></div><div style="flex:2;height:3px;background:#282c3d;border-radius:1px;"></div></div>
          <div style="display:flex;gap:1px;"><div style="flex:3;height:3px;background:#282c3d;border-radius:1px;"></div><div style="flex:1;height:3px;background:#282c3d;border-radius:1px;"></div></div>
          <div style="display:flex;gap:1px;"><div style="flex:2;height:3px;background:#282c3d;border-radius:1px;"></div><div style="flex:2;height:3px;background:#282c3d;border-radius:1px;"></div></div>
          <div style="height:3px;background:#1a1d28;border-radius:1px;"></div>
        </div>`,
        description: 'A dynamic program schedule with start times, durations, titles, and speakers for each segment. Useful for keeping both staff and audience informed about the event timeline.',
        permissions: [
          {label:'View active timer', enabled:true},
          {label:'View all timers', enabled:true},
          {label:'View active message', enabled:false},
          {label:'View all messages', enabled:false},
          {label:'Edit timers', enabled:false},
          {label:'Edit messages', enabled:false}
        ],
        options: [
          {type:'text', id:'sl-agenda-name', label:'Name', placeholder:'Enter device name (optional)'},
          {type:'checkbox', id:'sl-agenda-notes', label:'Notes', checkLabel:'Show timer notes'},
          {type:'checkbox', id:'sl-agenda-labels', label:'Labels', checkLabel:'Show timer labels'},
          {type:'checkbox', id:'sl-agenda-footer', label:'Footer', checkLabel:'Hide room progress bar'},
          {type:'number', id:'sl-agenda-delay', label:'Delay', value:'0'}
        ]
      },
      {
        id: 'moderator', label: 'MODERATOR', isPrivate: false,
        locked: false,
        url: `${origin}/r/${roomId}/moderator/`,
        thumbBg: '#0d1017',
        thumbContent: `<div style="width:100%;display:flex;flex-direction:column;gap:2px;padding:2px;">
          <div style="font-family:'IBM Plex Mono',monospace;font-size:8px;font-weight:900;color:#10b981;text-align:center;">30:00</div>
          <div style="display:flex;gap:1px;"><div style="flex:2;height:3px;background:#282c3d;border-radius:1px;"></div><div style="flex:1;height:3px;background:#282c3d;border-radius:1px;"></div></div>
          <div style="height:2px;background:#2563eb;border-radius:1px;"></div>
          <div style="display:flex;gap:1px;"><div style="flex:1;height:2px;background:#1a1d28;border-radius:1px;"></div><div style="flex:2;height:2px;background:#1a1d28;border-radius:1px;"></div></div>
        </div>`,
        description: 'Shows the event agenda while allowing users to create and display messages to presenters. Ideal for staff members who need to communicate with speakers without requiring access to timer controls.',
        permissions: [
          {label:'View active timer', enabled:true},
          {label:'View active message', enabled:true},
          {label:'View all timers', enabled:true},
          {label:'View all messages', enabled:true},
          {label:'Edit messages', enabled:true},
          {label:'Edit timers', enabled:false}
        ],
        options: [
          {type:'text', id:'sl-mod-name', label:'Name', placeholder:'Enter device name (optional)'},
          {type:'checkbox', id:'sl-mod-notes', label:'Notes', checkLabel:'Show timer notes'},
          {type:'checkbox', id:'sl-mod-labels', label:'Labels', checkLabel:'Show timer labels'},
          {type:'checkbox', id:'sl-mod-footer', label:'Footer', checkLabel:'Hide room progress bar'},
          {type:'select', id:'sl-mod-layout', label:'Layout', options:['Agenda | Messages','Timer | Messages','Messages only']}
        ]
      },
      {
        id: 'operator', label: 'OPERATOR', isPrivate: true,
        locked: true,
        url: `${origin}/r/${roomId}/operator/?signature-${sig()}`,
        thumbBg: '#0d1017',
        thumbContent: `<div style="width:100%;display:flex;flex-direction:column;gap:2px;padding:2px;">
          <div style="display:flex;gap:2px;"><div style="flex:1;height:6px;background:#2563eb;border-radius:1px;"></div><div style="flex:1;height:6px;background:#282c3d;border-radius:1px;"></div></div>
          <div style="display:flex;gap:1px;"><div style="flex:1;height:10px;background:#1a1d28;border-radius:1px;"></div></div>
          <div style="display:flex;gap:1px;"><div style="flex:1;height:4px;background:#1a1d28;border-radius:1px;"></div><div style="flex:1;height:4px;background:#1a1d28;border-radius:1px;"></div></div>
        </div>`,
        description: 'A streamlined interface with large buttons for timing controls. Designed specifically for tablets and optimized for show callers and technical directors during live productions.',
        permissions: [
          {label:'View active timer', enabled:true},
          {label:'View active message', enabled:false},
          {label:'View all timers', enabled:false},
          {label:'View all messages', enabled:false},
          {label:'Edit timers', enabled:true},
          {label:'Edit messages', enabled:false}
        ],
        options: [
          {type:'text', id:'sl-op-name', label:'Name', placeholder:'Enter device name (optional)'},
          {type:'experimental'}
        ]
      }
    ];

    const overlay = document.createElement('div');
    overlay.id = 'stagetimer-share-modal';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:100000; background:rgba(0,0,0,0.75); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:16px; box-sizing:border-box; font-family:var(--font-sans);';

    const renderModal = (activeIdx) => {
      const lt = linkTypes[activeIdx];
      const isBig = lt.options && lt.options.length > 4;

      const optionHtml = (lt.options || []).map(opt => {
        if (opt.type === 'text') return `
          <div style="display:grid;grid-template-columns:90px 1fr;align-items:center;gap:10px;margin-bottom:10px;">
            <label style="font-size:11px;color:#64748b;display:flex;align-items:center;gap:4px;">${opt.label} <span title="Info" style="font-size:10px;cursor:help;">ⓘ</span></label>
            <input type="text" id="${opt.id}" placeholder="${opt.placeholder||''}" style="background:#0d1017;border:1px solid #282c3d;border-radius:5px;color:#fff;padding:6px 10px;font-size:11px;outline:none;width:100%;box-sizing:border-box;">
          </div>`;
        if (opt.type === 'select') return `
          <div style="display:grid;grid-template-columns:90px 1fr;align-items:center;gap:10px;margin-bottom:10px;">
            <label style="font-size:11px;color:#64748b;display:flex;align-items:center;gap:4px;">${opt.label} <span title="Info" style="font-size:10px;cursor:help;">ⓘ</span></label>
            <select id="${opt.id}" style="background:#0d1017;border:1px solid #282c3d;border-radius:5px;color:#fff;padding:6px 8px;font-size:11px;outline:none;width:100%;box-sizing:border-box;">
              ${(opt.options||[]).map(o=>`<option>${o}</option>`).join('')}
            </select>
          </div>`;
        if (opt.type === 'checkbox') return `
          <div style="display:grid;grid-template-columns:90px 1fr;align-items:center;gap:10px;margin-bottom:10px;">
            <label style="font-size:11px;color:#64748b;display:flex;align-items:center;gap:4px;">${opt.label} <span title="Info" style="font-size:10px;cursor:help;">ⓘ</span></label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
              <input type="checkbox" id="${opt.id}" style="accent-color:#2563eb;width:13px;height:13px;">
              <span style="font-size:11px;color:#94a3b8;">${opt.checkLabel||''}</span>
            </label>
          </div>`;
        if (opt.type === 'number') return `
          <div style="display:grid;grid-template-columns:90px 1fr;align-items:center;gap:10px;margin-bottom:10px;">
            <label style="font-size:11px;color:#64748b;display:flex;align-items:center;gap:4px;">${opt.label} <span title="Info" style="font-size:10px;cursor:help;">ⓘ</span></label>
            <input type="number" id="${opt.id}" value="${opt.value||0}" style="background:#0d1017;border:1px solid #282c3d;border-radius:5px;color:#fff;padding:6px 10px;font-size:11px;outline:none;width:60px;">
          </div>`;
        if (opt.type === 'customizer') return `
          <div style="display:grid;grid-template-columns:90px 1fr;align-items:center;gap:10px;margin-bottom:10px;">
            <label style="font-size:11px;color:#64748b;">Customize <span style="font-size:10px;cursor:help;">ⓘ</span></label>
            <button onclick="StageTimerView.openCustomizeOutputModal('${lt.label || 'Viewer'}')" style="background:#1a1d28;border:1px solid #282c3d;border-radius:5px;color:#cbd5e1;padding:6px 12px;font-size:11px;font-weight:700;cursor:pointer;text-align:left;">Open Customizer</button>
          </div>`;
        if (opt.type === 'experimental') return `
          <div style="background:#1a1d28;border:1px solid #2563eb;border-radius:6px;padding:8px 10px;margin-top:4px;font-size:10px;color:#93c5fd;display:flex;gap:6px;">
            <span style="font-size:13px;color:#60a5fa;">●</span>
            <div><strong>Feature:</strong> Operator control page. Touch-friendly interface for tablet and stage control.</div>
          </div>`;
        return '';
      }).join('');

      const permHtml = lt.permissions.map(p => `
        <div style="display:flex;align-items:center;gap:8px;font-size:12px;${p.enabled?'color:#cbd5e1':'color:#374151;text-decoration:line-through;opacity:0.4'};">
          <span style="color:${p.enabled?'#10b981':'#374151'};font-size:14px;font-weight:900;">${p.enabled?'✓':'✓'}</span>
          ${p.label}
        </div>`).join('');

      const tabsHtml = linkTypes.map((t, i) => {
        const isActive = i === activeIdx;
        return `
          <div onclick="StageTimerView._slSwitchTab(${i})" style="cursor:pointer;text-align:center;padding:6px 8px;border-radius:8px;border:2px solid ${isActive?'#2563eb':'transparent'};background:${isActive?'rgba(37,99,235,0.08)':'transparent'};flex:1;min-width:74px;max-width:90px;transition:border-color 0.15s;" onmouseover="this.style.borderColor='${isActive?'#2563eb':'#38bdf8'}'" onmouseout="this.style.borderColor='${isActive?'#2563eb':'transparent'}'">
            <div style="width:100%;height:50px;background:${t.thumbBg};border:1px solid ${isActive?'#2563eb':'#282c3d'};border-radius:5px;display:flex;align-items:center;justify-content:center;overflow:hidden;margin-bottom:4px;padding:4px;box-sizing:border-box;">
              ${t.thumbContent}
            </div>
            <div style="font-size:10px;font-weight:800;color:${isActive?'#ffffff':'#64748b'};letter-spacing:0.04em;display:flex;align-items:center;justify-content:center;gap:3px;">
              ${t.label} ${t.locked?'<span style="font-size:9px;">🔒</span>':''}
            </div>
          </div>`;
      }).join('');

      const privacySection = lt.isPrivate
        ? `<div style="font-size:11px;color:#94a3b8;display:flex;align-items:center;gap:5px;margin-top:6px;">
            <span style="width:8px;height:8px;border-radius:50%;background:#10b981;display:inline-block;"></span>
            Permission: Only people with this private link can access it.
          </div>`
        : `<div style="font-size:11px;color:#94a3b8;display:flex;align-items:center;gap:5px;margin-top:6px;">
            <span style="width:8px;height:8px;border-radius:50%;background:#f59e0b;display:inline-block;"></span>
            Link Public: Everyone with the room ID can access it. Upgrade your license to limit access.
          </div>`;

      const privacyBtns = lt.isPrivate
        ? `<button style="background:#1a1d28;border:1px solid #10b981;border-radius:5px;color:#10b981;padding:5px 14px;font-size:11px;font-weight:700;cursor:pointer;">● Private</button>
           <button onclick="StageTimerView.toggleLinkPrivacy(${activeIdx})" style="background:none;border:none;color:#f59e0b;font-size:11px;font-weight:700;cursor:pointer;">Make public</button>`
        : `<button style="background:#1a1d28;border:1px solid #f59e0b;border-radius:5px;color:#f59e0b;padding:5px 14px;font-size:11px;font-weight:700;cursor:pointer;">● Public</button>
           <button onclick="StageTimerView.toggleLinkPrivacy(${activeIdx})" style="background:none;border:none;color:#94a3b8;font-size:11px;font-weight:700;cursor:pointer;">Make private</button>`;

      return `
        <div style="background:#1a1d28;border-radius:12px;width:560px;max-width:96vw;max-height:92vh;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 28px 80px rgba(0,0,0,0.9);border:1px solid #282c3d;color:#fff;">

          <!-- HEADER -->
          <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #1e2332;background:#131720;flex-shrink:0;">
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="material-symbols-outlined" style="font-size:17px;color:#94a3b8;">link</span>
              <span style="font-size:14px;font-weight:800;">Sharable Links</span>
            </div>
            <button onclick="document.getElementById('stagetimer-share-modal').remove()" style="background:none;border:none;color:#64748b;cursor:pointer;font-size:18px;line-height:1;padding:2px 6px;">&#10005;</button>
          </div>

          <!-- LEGACY NOTICE -->
          <div style="background:#1e3a5f;border-bottom:1px solid #2563eb;padding:7px 16px;font-size:11px;color:#93c5fd;display:flex;align-items:center;gap:6px;flex-shrink:0;">
            <strong>Legacy Feature:</strong>&nbsp;This function will be removed at the end of 2026. Please use "Output Links" instead.
          </div>

          <!-- SCROLLABLE BODY -->
          <div style="overflow-y:auto;flex:1;">

            <!-- TABS ROW -->
            <div style="display:flex;gap:6px;padding:12px 14px 10px;border-bottom:1px solid #1e2332;overflow-x:auto;">
              ${tabsHtml}
            </div>

            <!-- BODY: DESC LEFT + OPTIONS RIGHT -->
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:0;min-height:260px;">

              <!-- LEFT: Description + Permissions -->
              <div style="padding:14px 16px;border-right:1px solid #1e2332;">
                <div style="font-size:12px;font-weight:700;color:#cbd5e1;margin-bottom:8px;">Description</div>
                <p style="font-size:11px;color:#64748b;margin:0 0 14px;line-height:1.55;">${lt.description}</p>
                <div style="font-size:11px;color:#64748b;margin-bottom:8px;">People with the ${lt.label.charAt(0)+lt.label.slice(1).toLowerCase()} link can:</div>
                <div style="display:flex;flex-direction:column;gap:5px;background:#131720;border-radius:6px;padding:10px;">
                  ${permHtml}
                </div>
              </div>

              <!-- RIGHT: Options + Docs link -->
              <div style="padding:14px 16px;">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
                  <div style="font-size:12px;font-weight:700;color:#cbd5e1;">Options</div>
                  <a href="javascript:void(0)" onclick="StageTimerView.openLinkTypeDocs('${lt.label}')" style="font-size:11px;color:#38bdf8;text-decoration:none;display:flex;align-items:center;gap:3px;">Docs <span style="font-size:12px;">↗</span></a>
                </div>
                ${optionHtml}
              </div>
            </div>

            <!-- COPY LINK SECTION -->
            <div style="border-top:1px solid #1e2332;padding:12px 16px;background:#131720;">
              <div style="font-size:11px;color:#64748b;margin-bottom:8px;font-weight:600;">Copy Link</div>
              <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;">
                <input type="text" readonly value="${lt.url}" style="flex:1;background:#0d1017;border:1px solid #282c3d;border-radius:5px;color:#94a3b8;padding:8px 10px;font-size:11px;font-family:'IBM Plex Mono',monospace;outline:none;min-width:0;">
                <a href="${lt.url}" target="_blank" style="color:#64748b;display:flex;align-items:center;text-decoration:none;" title="Open in new tab">
                  <span class="material-symbols-outlined" style="font-size:18px;">open_in_new</span>
                </a>
              </div>
              ${privacySection}
              <div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px;">
                <div style="display:flex;align-items:center;gap:4px;">
                  ${privacyBtns}
                </div>
                <div style="display:flex;gap:8px;">
                  <button onclick="StageTimerView.showQRCodeModal('${lt.url}','${lt.label}')" style="background:#1a1d28;border:1px solid #282c3d;border-radius:6px;color:#cbd5e1;padding:6px 14px;font-size:11px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:5px;">
                    <span class="material-symbols-outlined" style="font-size:15px;">qr_code</span> QR Code
                  </button>
                  <button onclick="StageTimerView.copyShareLink('${lt.url}','${lt.label}')" style="background:#10b981;border:none;border-radius:6px;color:#000;padding:6px 18px;font-size:11px;font-weight:800;cursor:pointer;display:flex;align-items:center;gap:5px;box-shadow:0 4px 12px rgba(16,185,129,0.4);">
                    <span class="material-symbols-outlined" style="font-size:15px;">content_copy</span> Copy
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      `;
    };

    overlay.innerHTML = renderModal(0);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);

    window._slRender = renderModal;
    window._slTypes = linkTypes;
  },

  _slSwitchTab(idx) {
    const modal = document.getElementById('stagetimer-share-modal');
    if (modal && window._slRender) {
      modal.innerHTML = window._slRender(idx);
    }
  },


  switchOutputTab(idx) { this._slSwitchTab(idx); },
  addNewOutputTab() {
    const name = prompt('Masukkan nama preset output baru (contoh: Downstage, OBS Key, Prompter Mirror):');
    if (!name || !name.trim()) return;
    this.openCustomizeOutputModal(name.trim());
    Toast.show(`Output layout baru "${name.trim()}" dibuat!`, 'success');
  },



  openAddAgendaModal() {
    const existing = document.getElementById('stagetimer-add-agenda-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'stagetimer-add-agenda-modal';
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: 1000000;
      background: rgba(0, 0, 0, 0.82);
      backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      box-sizing: border-box;
      font-family: var(--font-sans);
    `;

    overlay.onclick = (e) => {
      if (e.target === overlay) overlay.remove();
    };

    overlay.innerHTML = `
      <div style="background: #131722; border: 1px solid #282c3d; border-radius: 12px; width: 480px; max-width: 95vw; box-shadow: 0 24px 80px rgba(0,0,0,0.9); overflow: hidden; display: flex; flex-direction: column; color: #ffffff;">
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 14px 20px; border-bottom: 1px solid #1e2332; background: #0e111a;">
          <div style="display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 800;">
            <span class="material-symbols-outlined" style="font-size: 20px; color: #38bdf8;">add_alarm</span>
            <span>Tambah Timer Agenda Baru</span>
          </div>
          <button onclick="document.getElementById('stagetimer-add-agenda-modal').remove()" style="background: none; border: none; color: #64748b; font-size: 18px; cursor: pointer; padding: 4px; line-height: 1;" onmouseover="this.style.color='#fff'" onmouseout="this.style.color='#64748b'">✕</button>
        </div>

        <form onsubmit="StageTimerView.handleSaveAgenda(event)" style="padding: 20px; display: flex; flex-direction: column; gap: 16px;">
          <div>
            <label style="display: block; font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 6px;">
              Judul Agenda / Sesi <span style="color: #ef4444;">*</span>
            </label>
            <input type="text" id="st-ag-title" placeholder="Contoh: Q&A Session & Audience Slido" required autofocus style="width: 100%; box-sizing: border-box; background: #0d1017; border: 1px solid #282c3d; border-radius: 6px; padding: 10px 12px; color: #ffffff; font-size: 13px; outline: none;">
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
            <div>
              <label style="display: block; font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 6px;">
                Pembicara / Presenter
              </label>
              <input type="text" id="st-ag-speaker" placeholder="Nama Narasumber / MC" style="width: 100%; box-sizing: border-box; background: #0d1017; border: 1px solid #282c3d; border-radius: 6px; padding: 10px 12px; color: #ffffff; font-size: 13px; outline: none;">
            </div>
            <div>
              <label style="display: block; font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 6px;">
                Durasi Waktu (Menit) <span style="color: #ef4444;">*</span>
              </label>
              <input type="number" id="st-ag-dur" value="15" min="1" max="600" required style="width: 100%; box-sizing: border-box; background: #0d1017; border: 1px solid #282c3d; border-radius: 6px; padding: 10px 12px; color: #ffffff; font-size: 13px; outline: none;">
            </div>
          </div>

          <div>
            <label style="display: block; font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 6px;">
              Tipe Hitungan
            </label>
            <select id="st-ag-type" style="width: 100%; box-sizing: border-box; background: #0d1017; border: 1px solid #282c3d; border-radius: 6px; padding: 10px 12px; color: #ffffff; font-size: 13px; outline: none;">
              <option value="countdown">Countdown (Hitung Mundur)</option>
              <option value="countup">Count Up (Hitung Maju)</option>
              <option value="tod">Time of Day (Waktu Riil)</option>
            </select>
          </div>

          <!-- Quick Presets -->
          <div>
            <div style="font-size: 11px; color: #64748b; margin-bottom: 6px;">Pilihan Cepat Durasi:</div>
            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
              <button type="button" onclick="document.getElementById('st-ag-dur').value=5" style="background:#1a1e2b; border:1px solid #282c3d; border-radius:4px; color:#cbd5e1; font-size:11px; padding:4px 10px; cursor:pointer;">5 Menit</button>
              <button type="button" onclick="document.getElementById('st-ag-dur').value=10" style="background:#1a1e2b; border:1px solid #282c3d; border-radius:4px; color:#cbd5e1; font-size:11px; padding:4px 10px; cursor:pointer;">10 Menit</button>
              <button type="button" onclick="document.getElementById('st-ag-dur').value=15" style="background:#1a1e2b; border:1px solid #282c3d; border-radius:4px; color:#cbd5e1; font-size:11px; padding:4px 10px; cursor:pointer;">15 Menit</button>
              <button type="button" onclick="document.getElementById('st-ag-dur').value=30" style="background:#1a1e2b; border:1px solid #282c3d; border-radius:4px; color:#cbd5e1; font-size:11px; padding:4px 10px; cursor:pointer;">30 Menit</button>
              <button type="button" onclick="document.getElementById('st-ag-dur').value=45" style="background:#1a1e2b; border:1px solid #282c3d; border-radius:4px; color:#cbd5e1; font-size:11px; padding:4px 10px; cursor:pointer;">45 Menit</button>
            </div>
          </div>

          <!-- Actions -->
          <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 6px; padding-top: 14px; border-top: 1px solid #1e2332;">
            <button type="button" onclick="document.getElementById('stagetimer-add-agenda-modal').remove()" style="background: #1a1e2b; border: 1px solid #282c3d; color: #cbd5e1; font-weight: 700; font-size: 12px; padding: 8px 18px; border-radius: 6px; cursor: pointer;">
              Batal
            </button>
            <button type="submit" style="background: #2563eb; border: none; color: #ffffff; font-weight: 800; font-size: 12px; padding: 8px 22px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 6px; box-shadow: 0 4px 14px rgba(37,99,235,0.4);">
              <span class="material-symbols-outlined" style="font-size: 16px;">add_circle</span>
              <span>+ Tambahkan Timer</span>
            </button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(overlay);
  },

  handleSaveAgenda(e) {
    if (e && e.preventDefault) e.preventDefault();
    const titleInput = document.getElementById('st-ag-title');
    const speakerInput = document.getElementById('st-ag-speaker');
    const durInput = document.getElementById('st-ag-dur');
    const typeInput = document.getElementById('st-ag-type');

    const title = (titleInput && titleInput.value.trim()) || 'SESI BARU';
    const speaker = (speakerInput && speakerInput.value.trim()) || 'Pembicara';
    const durMin = parseInt(durInput && durInput.value) || 15;
    const type = (typeInput && typeInput.value) || 'countdown';

    const newItem = {
      id: 'AG-' + (this.agendaList.length + 1),
      title: title.toUpperCase(),
      speaker: speaker,
      durationSec: durMin * 60,
      cueTime: `${durMin}:00`,
      type: type,
      status: 'UPCOMING'
    };

    this.agendaList.push(newItem);

    // Persist to room storage
    const rooms = this.getRooms();
    const curRoom = rooms.find(r => r.id === this.roomId);
    if (curRoom) {
      curRoom.agendaList = JSON.parse(JSON.stringify(this.agendaList));
      this.saveRooms(rooms);
    }

    // Real-time broadcast to server & all displays
    this.broadcastTimerState();

    const modal = document.getElementById('stagetimer-add-agenda-modal');
    if (modal) modal.remove();

    Toast.show(`✓ Timer baru "${newItem.title}" (${durMin}m) berhasil ditambahkan!`, 'success');
    App.render();
  },

  // ── ROOM & AVATAR DROPDOWN HANDLERS (Screenshots 1, 2, 5) ─────────────
  toggleRoomDropdown(e) {
    if (e) e.stopPropagation();
    const menu = document.getElementById('st-room-dropdown-menu');
    const avatarMenu = document.getElementById('st-avatar-dropdown-menu');
    if (avatarMenu) avatarMenu.style.display = 'none';
    if (menu) {
      menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
    }
  },

  toggleAvatarDropdown(e) {
    if (e) e.stopPropagation();
    const menu = document.getElementById('st-avatar-dropdown-menu');
    const roomMenu = document.getElementById('st-room-dropdown-menu');
    if (roomMenu) roomMenu.style.display = 'none';
    if (menu) {
      menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
    }
  },

  showSubmenu(type) {
    const sub = document.getElementById(`st-submenu-${type}`);
    if (sub) sub.style.display = 'block';
  },

  hideSubmenu(type) {
    const sub = document.getElementById(`st-submenu-${type}`);
    if (sub) sub.style.display = 'none';
  },

  openDashboard() {
    this.activeView = 'dashboard';
    if (window.AppState) {
      window.AppState.currentView = 'stagetimer';
    }
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '/#/stagetimer?mode=dashboard');
    }
    if (window.App && typeof window.App.render === 'function') {
      window.App.render();
    }
  },

  closeAllDropdowns() {
    const dashMenu = document.getElementById('st-dashboard-dropdown-menu');
    const roomMenu = document.getElementById('st-room-dropdown-menu');
    const avatarMenu = document.getElementById('st-avatar-dropdown-menu');
    if (dashMenu) dashMenu.style.display = 'none';
    if (roomMenu) roomMenu.style.display = 'none';
    if (avatarMenu) avatarMenu.style.display = 'none';
    document.querySelectorAll('[id^="st-submenu-"], [id^="st-ctx-menu-"], .st-action-popup').forEach(m => {
      m.style.display = 'none';
    });
  },

  isAccessedFromAccount() {
    try {
      const token = localStorage.getItem('studio_auth_token') || localStorage.getItem('mose_token') || sessionStorage.getItem('mose_token');
      const userStr = localStorage.getItem('mose_user') || sessionStorage.getItem('mose_user');
      const user = window.AppState && window.AppState.currentUser;
      if (token || userStr) return true;
      if (user && user.id && user.id !== 'guest_operator') return true;
      if (!window.location.pathname.startsWith('/output/')) return true;
      return false;
    } catch (e) {
      return true;
    }
  },

  goToStudioDashboard() {
    this.closeAllDropdowns();
    const target = (window.AppState && window.AppState.currentUser) ? 'dashboard' : 'landing';
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '/#/' + target);
    }

    if (window.App && typeof window.App.navigate === 'function') {
      window.App.navigate(target);
    } else {
      window.location.href = '/#/' + target;
    }
  },

  initClickOutsideListener() {
    if (window._stClickOutsideListenerActive) return;
    window._stClickOutsideListenerActive = true;

    // Handle clicks outside dropdowns, popups, and modal dialogs
    document.addEventListener('click', (e) => {
      // 1. Room Dropdown
      const roomMenu = document.getElementById('st-room-dropdown-menu');
      const roomBtn = document.getElementById('st-room-menu-btn');
      if (roomMenu && roomMenu.style.display === 'block') {
        if (!roomMenu.contains(e.target) && (!roomBtn || !roomBtn.contains(e.target))) {
          roomMenu.style.display = 'none';
        }
      }

      // 2. Dashboard Dropdown
      const dashMenu = document.getElementById('st-dashboard-dropdown-menu');
      const dashBtn = document.getElementById('st-dashboard-menu-btn');
      if (dashMenu && dashMenu.style.display === 'block') {
        if (!dashMenu.contains(e.target) && (!dashBtn || !dashBtn.contains(e.target))) {
          dashMenu.style.display = 'none';
        }
      }

      // 3. Avatar Dropdown
      const avatarMenu = document.getElementById('st-avatar-dropdown-menu');
      const avatarBtn = document.getElementById('st-avatar-menu-btn');
      if (avatarMenu && avatarMenu.style.display === 'block') {
        if (!avatarMenu.contains(e.target) && (!avatarBtn || !avatarBtn.contains(e.target))) {
          avatarMenu.style.display = 'none';
        }
      }

      // 4. Submenus (e.g. Import submenu in Room dropdown)
      document.querySelectorAll('[id^="st-submenu-"]').forEach(sub => {
        if (sub && sub.style.display === 'block' && !sub.contains(e.target)) {
          sub.style.display = 'none';
        }
      });

      // Timers More Menu (•••)
      const timersMenu = document.getElementById('st-timers-more-menu');
      const timersBtn = document.getElementById('st-timers-more-btn');
      if (timersMenu && timersMenu.style.display === 'block') {
        if (!timersMenu.contains(e.target) && (!timersBtn || !timersBtn.contains(e.target))) {
          timersMenu.style.display = 'none';
        }
      }

      // Live connections client dropdowns
      document.querySelectorAll('.st-conn-dropdown').forEach(cd => {
        if (cd && cd.style.display === 'block' && !cd.contains(e.target)) {
          const wrap = cd.parentElement;
          if (!wrap || !wrap.contains(e.target)) {
            cd.style.display = 'none';
          }
        }
      });

      // 5. Timer context 3-dots menus
      document.querySelectorAll('[id^="st-ctx-menu-"]').forEach(ctx => {
        if (ctx && ctx.style.display === 'block') {
          const wrap = ctx.parentElement;
          if (!ctx.contains(e.target) && (!wrap || !wrap.contains(e.target))) {
            ctx.style.display = 'none';
          }
        }
      });

      // 6. Generic floating popups
      document.querySelectorAll('.st-action-popup, .st-dropdown-menu').forEach(p => {
        if (p && p.style.display !== 'none' && !p.contains(e.target)) {
          p.style.display = 'none';
        }
      });

      // 7. Modal overlay backdrops - if user clicks on the darkened backdrop outside the card
      if (e.target && e.target.nodeType === 1) {
        const id = e.target.id || '';
        const style = e.target.style;
        const isModalOverlay = (
          id.startsWith('stagetimer-') ||
          id.startsWith('st-')
        ) && (
          id.includes('modal') ||
          id.includes('picker') ||
          id.includes('dialog')
        ) && style && style.position === 'fixed';

        if (isModalOverlay && e.target.parentElement) {
          e.target.remove();
        }
      }
    });

    // Handle Escape key to close open popups / modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        // Dropdowns
        const roomMenu = document.getElementById('st-room-dropdown-menu');
        if (roomMenu && roomMenu.style.display === 'block') { roomMenu.style.display = 'none'; return; }
        const dashMenu = document.getElementById('st-dashboard-dropdown-menu');
        if (dashMenu && dashMenu.style.display === 'block') { dashMenu.style.display = 'none'; return; }

        // Submenus
        const submenus = document.querySelectorAll('[id^="st-submenu-"]');
        for (const sub of submenus) {
          if (sub.style.display === 'block') { sub.style.display = 'none'; return; }
        }

        // Context menus
        const ctxMenus = document.querySelectorAll('[id^="st-ctx-menu-"]');
        for (const ctx of ctxMenus) {
          if (ctx.style.display === 'block') { ctx.style.display = 'none'; return; }
        }

        // Modals (close topmost)
        const overlays = document.querySelectorAll('[id*="modal"], [id*="picker"]');
        if (overlays.length > 0) {
          const topOverlay = overlays[overlays.length - 1];
          topOverlay.remove();
        }
      }
    });
  },

  toggleDashboardDropdown(e) {
    if (e) e.stopPropagation();
    const menu = document.getElementById('st-dashboard-dropdown-menu');
    const roomMenu = document.getElementById('st-room-dropdown-menu');
    const avatarMenu = document.getElementById('st-avatar-dropdown-menu');
    if (roomMenu) roomMenu.style.display = 'none';
    if (avatarMenu) avatarMenu.style.display = 'none';
    if (menu) {
      menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
    }
  },

  // ── 7. CUSTOMIZE OUTPUT MODAL (Authentic 1:1 Matching User Screenshot) ────
  openCustomizeOutputModal(targetOutput = 'Viewer') {
    this.closeAllDropdowns();
    const existing = document.getElementById('stagetimer-customizer-modal');
    if (existing) existing.remove();

    const currentTitle = (this.agendaList[this.activeAgendaIndex] && this.agendaList[this.activeAgendaIndex].title) || (this.roomTitle || 'Room 1');
    const currentTimerVal = this.formatTime(this.remainingSeconds || 2700);

    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem('mose_st_customizer_' + (targetOutput.toLowerCase())) || 'null');
    } catch(e) {}

    this.customizerState = saved || {
      target: targetOutput,
      aspectRatio: '16:9',
      bgColor: '#0a0b10',
      bgType: 'grid',
      blackoutColor: '#000000',
      fontFamily: 'IBM Plex Mono',
      activeElementId: 'combo',
      elements: [
        { id: 'img', type: 'image', label: 'Image', visible: true, text: 'STUDIO OS' },
        { id: 'txt1', type: 'text', label: 'Text', visible: true, text: currentTitle, color: '#38bdf8' },
        { id: 'onair', type: 'onair', label: 'On Air Indicator', visible: false, text: 'ON AIR' },
        { id: 'txt2', type: 'text', label: 'Text', visible: false, text: 'Catatan / Sub-Judul' },
        { id: 'combo', type: 'combo', label: 'Timer/Message Combo', visible: true, timer: currentTimerVal, message: 'WAKTU HABIS', empty: '[empty]' },
        { id: 'progress', type: 'progress', label: 'Progress Bar', visible: true }
      ],
      lastSaved: 'Last saved 11 days ago'
    };

    const overlay = document.createElement('div');
    overlay.id = 'stagetimer-customizer-modal';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:100000; background:rgba(0,0,0,0.85); backdrop-filter:blur(8px); display:flex; align-items:center; justify-content:center; padding:16px; box-sizing:border-box; font-family:var(--font-sans);';

    overlay.innerHTML = this.renderCustomizerModalHtml();
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  },

  renderCustomizerModalHtml() {
    const s = this.customizerState;
    const is169 = s.aspectRatio === '16:9';
    const is43 = s.aspectRatio === '4:3';
    const is219 = s.aspectRatio === '21:9';
    const is916 = s.aspectRatio === '9:16';
    const aspectStyle = is43 ? 'aspect-ratio:4/3; max-width:640px;' : (is219 ? 'aspect-ratio:21/9; max-width:880px;' : (is916 ? 'aspect-ratio:9/16; max-width:320px;' : 'aspect-ratio:16/9; max-width:800px;'));

    // Canvas background
    const bgImage = s.bgImage ? `background-image:url(${s.bgImage}); background-size:cover; background-position:center;` : '';
    const bgPattern = bgImage ? bgImage
      : (s.bgType === 'grid'
        ? `background-color:${s.bgColor}; background-image:url("data:image/svg+xml,%3Csvg width='28' height='28' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M14 9v10M9 14h10' stroke='%2332384e' stroke-width='1.2'/%3E%3C/svg%3E");`
        : (s.bgType === 'gradient'
          ? `background:${s.bgGradient || 'linear-gradient(135deg,#0f172a,#1e3a5f,#0f172a)'};`
          : `background:${s.bgColor};`));

    // Elements finders
    const imgEl = s.elements.find(e => e.id === 'img');
    const txt1El = s.elements.find(e => e.id === 'txt1');
    const onairEl = s.elements.find(e => e.id === 'onair');
    const comboEl = s.elements.find(e => e.id === 'combo');
    const progEl = s.elements.find(e => e.id === 'progress');

    return `
      <div style="background:#11131a; border:1px solid #262a3c; border-radius:12px; width:1120px; max-width:96vw; max-height:92vh; box-shadow:0 24px 70px rgba(0,0,0,0.95); overflow:hidden; display:flex; flex-direction:column; color:#ffffff;">
        
        <!-- HEADER -->
        <div style="display:flex; align-items:center; justify-content:space-between; padding:12px 20px; border-bottom:1px solid #1e2230; background:#0d0f15; flex-shrink:0;">
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:26px; height:26px; border-radius:6px; background:#1e2330; border:1px solid #2e3447; display:flex; align-items:center; justify-content:center;">
              <span class="material-symbols-outlined" style="font-size:15px; color:#cbd5e1;">edit</span>
            </div>
            <span style="font-size:14px; font-weight:800; color:#ffffff; letter-spacing:0.02em;">Customize Output "${s.target}"</span>
          </div>
          <button onclick="document.getElementById('stagetimer-customizer-modal').remove()" style="background:none; border:none; color:#64748b; cursor:pointer; font-size:20px; line-height:1; padding:2px 8px;" title="Close">✕</button>
        </div>



        <!-- MAIN BODY: 2 COLUMNS -->
        <div style="display:flex; gap:20px; padding:20px; overflow-y:auto; flex:1; align-items:flex-start; background:#0b0c12;">
          
          <!-- LEFT: 16:9 CANVAS AREA -->
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; align-items:center; justify-content:center; background:#07080c; border:1px solid #1a1d28; border-radius:8px; padding:16px; min-height:460px;">
            <div id="cust-canvas-viewport" style="width:100%; ${aspectStyle} ${bgPattern} border:1px solid #202434; border-radius:6px; position:relative; overflow:hidden; display:flex; flex-direction:column; justify-content:space-between; padding:24px 28px; box-sizing:border-box; user-select:none; box-shadow:0 12px 36px rgba(0,0,0,0.8);">
              
              <!-- TOP ROW: LOGO & TITLE -->
              <div style="display:flex; justify-content:space-between; align-items:flex-start; width:100%; z-index:2;">
                <!-- Logo (custom upload or Studio OS branding) -->
                ${imgEl && imgEl.visible !== false ? `
                  <div onclick="StageTimerView.selectCustomizerElement('img')" style="display:flex; align-items:center; gap:8px; cursor:pointer; padding:4px 8px; border-radius:4px; border:1px dashed ${s.activeElementId === 'img' ? '#38bdf8' : 'transparent'}; background:${s.activeElementId === 'img' ? 'rgba(56,189,248,0.1)' : 'transparent'};">
                    ${imgEl.logoDataUrl ? `
                      <img src="${imgEl.logoDataUrl}" style="max-height:40px; max-width:120px; object-fit:contain;" alt="Logo">
                    ` : `
                      <div style="width:14px; height:14px; border-radius:50%; border:2.5px solid #10b981; background:transparent; display:inline-block; box-shadow:0 0 8px rgba(16,185,129,0.6);"></div>
                      <div style="font-family:var(--font-display); font-size:15px; font-weight:800; color:#e2e8f0; letter-spacing:0.04em;">
                        STUDIO<span style="color:#38bdf8;">OS</span>
                      </div>
                    `}
                  </div>
                ` : '<div></div>'}

                <!-- On Air Indicator (If active) -->
                ${onairEl && onairEl.visible ? `
                  <div onclick="StageTimerView.selectCustomizerElement('onair')" style="border:1px solid #166534; background:rgba(34,197,94,0.15); color:#22c55e; font-family:var(--font-mono); font-weight:800; font-size:11px; padding:3px 10px; border-radius:4px; letter-spacing:0.06em; cursor:pointer;">
                    ● ON AIR
                  </div>
                ` : ''}

                <!-- Top Title -->
                ${txt1El && txt1El.visible !== false ? `
                  <div onclick="StageTimerView.selectCustomizerElement('txt1')" style="font-family:var(--font-display); font-size:clamp(15px, 2.2vw, 24px); font-weight:800; color:${txt1El.color || '#38bdf8'}; text-transform:uppercase; letter-spacing:0.03em; cursor:pointer; padding:4px 10px; border-radius:4px; border:1px dashed ${s.activeElementId === 'txt1' ? '#38bdf8' : 'transparent'}; background:${s.activeElementId === 'txt1' ? 'rgba(56,189,248,0.1)' : 'transparent'}; text-align:right; max-width:60%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                    ${txt1El.text || (this.roomTitle || 'Room 1')}
                  </div>
                ` : '<div></div>'}
              </div>

              <!-- CENTER: HUGE TIMER + MESSAGE COMBO + EMPTY -->
              ${comboEl && comboEl.visible !== false ? `
                <div onclick="StageTimerView.selectCustomizerElement('combo')" style="display:flex; flex-direction:column; align-items:center; justify-content:center; cursor:pointer; padding:8px; border-radius:6px; border:1px dashed ${s.activeElementId === 'combo' ? '#38bdf8' : 'transparent'}; background:${s.activeElementId === 'combo' ? 'rgba(56,189,248,0.06)' : 'transparent'}; margin:auto 0; z-index:2;">
                  <!-- Huge 45:00 Digital Timer -->
                  <div style="font-family:'${s.fontFamily || 'IBM Plex Mono'}',monospace; font-size:clamp(54px, 7.5vw, 86px); font-weight:800; color:#cbd5e1; letter-spacing:-0.03em; line-height:1; margin-bottom:2px;">
                    ${comboEl.timer || '45:00'}
                  </div>

                  <!-- Huge WAKTU HABIS Message Banner -->
                  <div style="font-family:var(--font-display); font-size:clamp(32px, 5.2vw, 62px); font-weight:900; color:#ef4444; letter-spacing:0.05em; text-transform:uppercase; line-height:1.1; margin-bottom:10px; text-shadow:0 0 20px rgba(239,68,68,0.35);">
                    ${comboEl.message || 'WAKTU HABIS'}
                  </div>

                  <!-- [empty] placeholder -->
                  <div style="font-family:monospace; font-size:15px; color:#475569; letter-spacing:0.06em;">
                    ${comboEl.empty || '[empty]'}
                  </div>
                </div>
              ` : ''}

              <!-- BOTTOM: PROGRESS BAR -->
              ${progEl && progEl.visible !== false ? `
                <div onclick="StageTimerView.selectCustomizerElement('progress')" style="position:absolute; bottom:0; left:0; right:0; height:18px; display:flex; cursor:pointer; overflow:hidden; border-top:1px dashed ${s.activeElementId === 'progress' ? '#38bdf8' : 'transparent'}; z-index:1;">
                  <!-- Left angled green block -->
                  <div style="width:78%; background:#16a34a; clip-path:polygon(0 0, calc(100% - 12px) 0, 100% 100%, 0 100%);"></div>
                  <!-- Right orange/red block -->
                  <div style="width:22%; background:#ef4444;"></div>
                </div>
              ` : ''}

            </div>
          </div>

          <!-- RIGHT: SETTINGS & ELEMENTS SIDEBAR (Matching User Screenshot) -->
          <div style="width:320px; flex-shrink:0; display:flex; flex-direction:column; gap:16px; border-left:1px solid #1e2230; padding-left:20px; font-family:var(--font-sans);">
            
            <!-- SECTION 1: SETTINGS -->
            <div>
              <div style="font-size:13px; font-weight:700; color:#cbd5e1; margin-bottom:12px;">Settings</div>
              
              <!-- Aspect Ratio Row -->
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                <span style="font-size:12px; color:#94a3b8;">Aspect Ratio</span>
                <select id="cust-aspect-select" onchange="StageTimerView.setCustomizerAspectRatio(this.value)" style="background:#161922; border:1px solid #282c3d; color:#ffffff; padding:5px 14px; border-radius:5px; font-size:12px; font-weight:700; outline:none; cursor:pointer;">
                  <option value="16:9" ${s.aspectRatio==='16:9'?'selected':''}>16:9</option>
                  <option value="4:3" ${s.aspectRatio==='4:3'?'selected':''}>4:3</option>
                  <option value="21:9" ${s.aspectRatio==='21:9'?'selected':''}>21:9</option>
                  <option value="9:16" ${s.aspectRatio==='9:16'?'selected':''}>9:16</option>
                </select>
              </div>

              <!-- Background Row -->
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                <span style="font-size:12px; color:#94a3b8;">Background</span>
                <button onclick="StageTimerView.openCustomizerBgPicker()" class="btn btn-secondary btn-sm" style="background:${s.bgImage ? 'rgba(56,189,248,0.15)' : '#161922'}; border:1px solid ${s.bgImage ? '#38bdf8' : '#282c3d'}; color:#ffffff; padding:5px 14px; border-radius:5px; font-size:12px; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:5px;">
                  ${s.bgImage ? '<span class="material-symbols-outlined" style="font-size:13px; color:#38bdf8;">image</span>' : ''}
                  Change
                </button>
              </div>

              <!-- Blackout Row -->
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                <span style="font-size:12px; color:#94a3b8;">Blackout</span>
                <div style="display:flex; align-items:center; gap:8px;">
                  <span style="width:14px; height:14px; background:${s.blackoutColor || '#000000'}; border:1px solid #334155; border-radius:3px; display:inline-block;"></span>
                  <button onclick="StageTimerView.openCustomizerBlackoutPicker()" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#ffffff; padding:5px 14px; border-radius:5px; font-size:12px; font-weight:600; cursor:pointer;">
                    Customize
                  </button>
                </div>
              </div>

              <!-- Fonts Row -->
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span style="font-size:12px; color:#94a3b8;">Fonts</span>
                <button onclick="StageTimerView.openCustomizerFontPicker()" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#ffffff; padding:5px 14px; border-radius:5px; font-size:12px; font-weight:600; cursor:pointer;">
                  Manage Fonts
                </button>
              </div>
            </div>

            <div style="height:1px; background:#1e2230;"></div>

            <!-- SECTION 2: ELEMENTS -->
            <div style="display:flex; flex-direction:column; gap:8px;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span style="font-size:13px; font-weight:700; color:#cbd5e1;">Elements</span>
                <button onclick="StageTimerView.openAddCustomizerElementMenu(event)" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#cbd5e1; padding:4px 12px; border-radius:5px; font-size:11px; font-weight:700; cursor:pointer;">
                  + Add
                </button>
              </div>

              <!-- Draggable Element Cards List -->
              <div id="cust-elements-list" style="display:flex; flex-direction:column; gap:6px;">
                ${s.elements.map((el, idx) => {
                  const isActive = s.activeElementId === el.id;
                  return `
                    <div onclick="StageTimerView.selectCustomizerElement('${el.id}')" style="background:${isActive ? '#1a2030' : '#161922'}; border:1px solid ${isActive ? '#38bdf8' : '#24283b'}; border-radius:6px; padding:8px 12px; display:flex; align-items:center; justify-content:space-between; cursor:pointer; transition:all 0.15s ease;">
                      <div style="display:flex; align-items:center; gap:10px;">
                        <span style="color:#64748b; font-size:14px; font-weight:800; cursor:grab; line-height:1;">=</span>
                        <span style="font-size:12px; font-weight:600; color:#e2e8f0;">${el.label}</span>
                      </div>
                      <div style="display:flex; align-items:center; gap:6px;">
                        <span onclick="event.stopPropagation(); StageTimerView.toggleCustomizerElementVisibility('${el.id}')" class="material-symbols-outlined" style="font-size:15px; color:${el.visible !== false ? '#22c55e' : '#475569'}; cursor:pointer;" title="${el.visible !== false ? 'Sembunyikan' : 'Tampilkan'}">
                          ${el.visible !== false ? 'visibility' : 'visibility_off'}
                        </span>
                      </div>
                    </div>

                    ${isActive ? `
                      <!-- INLINE ACTIVE ELEMENT PROPERTY EDITOR -->
                      <div style="background:#12151f; border:1px solid #282c3d; border-radius:6px; padding:10px 12px; display:flex; flex-direction:column; gap:8px; font-size:11px; margin-top:-2px;">
                        ${el.type === 'text' ? `
                          <div>
                            <span style="color:#94a3b8; display:block; margin-bottom:4px;">Teks:</span>
                            <input type="text" value="${el.text || ''}" oninput="StageTimerView.updateCustomizerElementProp('${el.id}', 'text', this.value)" style="width:100%; background:#0a0c12; border:1px solid #262a3c; color:#fff; padding:5px 8px; border-radius:4px; font-size:11px; outline:none; box-sizing:border-box;">
                          </div>
                          <div style="display:flex; justify-content:space-between; align-items:center;">
                            <span style="color:#94a3b8;">Warna:</span>
                            <div style="display:flex; gap:4px;">
                              ${['#38bdf8', '#ef4444', '#f59e0b', '#22c55e', '#ffffff'].map(c => `
                                <span onclick="StageTimerView.updateCustomizerElementProp('${el.id}', 'color', '${c}')" style="width:14px; height:14px; border-radius:50%; background:${c}; cursor:pointer; border:1px solid ${el.color===c?'#fff':'#333'}; display:inline-block;"></span>
                              `).join('')}
                            </div>
                          </div>
                        ` : ''}

                        ${el.type === 'combo' ? `
                          <div>
                            <span style="color:#94a3b8; display:block; margin-bottom:4px;">Pesan Banner:</span>
                            <input type="text" value="${el.message || 'WAKTU HABIS'}" oninput="StageTimerView.updateCustomizerElementProp('${el.id}', 'message', this.value)" style="width:100%; background:#0a0c12; border:1px solid #262a3c; color:#fff; padding:5px 8px; border-radius:4px; font-size:11px; outline:none; box-sizing:border-box;">
                          </div>
                        ` : ''}

                        ${el.type === 'image' ? `
                          <div style="display:flex; flex-direction:column; gap:8px;">
                            <div style="font-size:10px; color:#94a3b8; margin-bottom:2px;">Logo / Gambar (kiri atas)</div>
                            ${el.logoDataUrl ? `
                              <div style="position:relative; width:100%; border:1px solid #334155; border-radius:6px; overflow:hidden; background:#0a0c12; padding:8px; display:flex; align-items:center; gap:8px;">
                                <img src="${el.logoDataUrl}" style="max-height:48px; max-width:100px; object-fit:contain; border-radius:3px;" alt="Logo Preview">
                                <div style="flex:1;">
                                  <div style="font-size:10px; color:#22c55e; margin-bottom:4px;">✓ Gambar terupload</div>
                                  <button onclick="StageTimerView.removeCustomizerLogo()" style="background:#1e1a2e; border:1px solid #ef4444; color:#ef4444; padding:3px 8px; border-radius:4px; font-size:10px; cursor:pointer;">Hapus</button>
                                </div>
                              </div>
                            ` : `
                              <div style="border:2px dashed #334155; border-radius:6px; padding:14px 10px; text-align:center; cursor:pointer; background:#0a0c12; transition:all 0.15s;" onclick="StageTimerView.triggerLogoUpload()" onmouseover="this.style.borderColor='#38bdf8'; this.style.background='rgba(56,189,248,0.05)'" onmouseout="this.style.borderColor='#334155'; this.style.background='#0a0c12'">
                                <span class="material-symbols-outlined" style="font-size:22px; color:#475569; display:block; margin-bottom:4px;">upload</span>
                                <div style="font-size:10px; color:#64748b;">Klik untuk upload logo</div>
                                <div style="font-size:9px; color:#475569; margin-top:2px;">PNG, JPG, SVG • Maks 2MB</div>
                              </div>
                            `}
                            <input type="file" id="cust-logo-file-input" accept="image/*" style="display:none;" onchange="StageTimerView.handleLogoUpload(event)">
                            <div style="font-size:9px; color:#475569; margin-top:2px;">Atau gunakan logo default Studio OS</div>
                          </div>
                        ` : ''}

                        ${el.type === 'progress' ? `
                          <div style="color:#94a3b8; font-size:11px;">
                            Indikator progress bar running time dinamis (Hijau &amp; Merah).
                          </div>
                        ` : ''}
                      </div>
                    ` : ''}
                  `;
                }).join('')}
              </div>
            </div>

          </div>

        </div>

        <!-- FOOTER (Matching User Screenshot) -->
        <div style="background:#0d0f15; border-top:1px solid #1e2230; padding:12px 20px; display:flex; justify-content:space-between; align-items:center; flex-shrink:0;">
          <span id="cust-last-saved-time" style="font-size:11px; color:#64748b;">
            ${s.lastSaved || 'Last saved 11 days ago'}
          </span>
          
          <div style="display:flex; align-items:center; gap:10px;">
            <button onclick="document.getElementById('stagetimer-customizer-modal').remove()" class="btn btn-secondary btn-sm" style="background:#1e2330; border:1px solid #282c3d; color:#ffffff; padding:7px 18px; border-radius:6px; font-size:12px; font-weight:700; cursor:pointer;">
              Close
            </button>
            <button onclick="StageTimerView.saveCustomizerOutput()" class="btn btn-sm" style="background:#059669; border:none; color:#ffffff; padding:7px 22px; border-radius:6px; font-size:12px; font-weight:700; cursor:pointer; box-shadow:0 2px 8px rgba(5,150,105,0.4);">
              Save
            </button>
          </div>
        </div>

      </div>
    `;
  },

  setCustomizerAspectRatio(val) {
    if (this.customizerState) {
      this.customizerState.aspectRatio = val;
      this.refreshCustomizerModal();
    }
  },

  selectCustomizerElement(id) {
    if (this.customizerState) {
      this.customizerState.activeElementId = id;
      this.refreshCustomizerModal();
    }
  },

  toggleCustomizerElementVisibility(id) {
    if (this.customizerState) {
      const el = this.customizerState.elements.find(e => e.id === id);
      if (el) {
        el.visible = el.visible === false ? true : false;
        this.refreshCustomizerModal();
      }
    }
  },

  updateCustomizerElementProp(id, prop, val) {
    if (this.customizerState) {
      const el = this.customizerState.elements.find(e => e.id === id);
      if (el) {
        el[prop] = val;
        // update canvas dynamically
        const canvas = document.getElementById('cust-canvas-viewport');
        if (canvas) {
          if (id === 'txt1' && prop === 'text') {
            const txtEl = canvas.querySelector('#cust-el-txt1');
            if (txtEl) txtEl.innerText = val;
          }
          if (id === 'combo' && prop === 'message') {
            const msgEl = canvas.querySelector('#cust-el-combo > div:nth-child(2)');
            if (msgEl) msgEl.innerText = val;
          }
        }
      }
    }
  },

  refreshCustomizerModal() {
    const overlay = document.getElementById('stagetimer-customizer-modal');
    if (overlay) {
      overlay.innerHTML = this.renderCustomizerModalHtml();
    }
  },

  openCustomizerBgPicker() {
    const s = this.customizerState;
    if (!s) return;
    document.getElementById('st-bg-picker-modal')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'st-bg-picker-modal';
    overlay.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.75); z-index:1000002; display:flex; align-items:center; justify-content:center;';

    const gradients = [
      { label: 'Dark Slate',   value: 'linear-gradient(135deg,#0f172a,#1e293b)' },
      { label: 'Midnight Blue', value: 'linear-gradient(135deg,#0f172a,#1e3a5f,#0f172a)' },
      { label: 'Emerald Night', value: 'linear-gradient(135deg,#022c22,#064e3b,#022c22)' },
      { label: 'Crimson Dark', value: 'linear-gradient(135deg,#1c0a0a,#3b0f0f,#1c0a0a)' },
      { label: 'Purple Haze',  value: 'linear-gradient(135deg,#1e1b4b,#312e81,#1e1b4b)' },
      { label: 'Galactic',     value: 'linear-gradient(160deg,#050518,#1a0533,#050518)' },
      { label: 'Corporate',    value: 'linear-gradient(135deg,#1e3a5f,#2d6a9f,#1e3a5f)' },
      { label: 'Pure Black',   value: 'linear-gradient(135deg,#000000,#000000)' },
    ];

    overlay.innerHTML = `
      <div style="background:#1a1e2b; border:1px solid #2d3748; border-radius:12px; width:520px; max-width:96vw; box-shadow:0 20px 60px rgba(0,0,0,0.8); overflow:hidden;">
        <!-- Header -->
        <div style="background:#0d0f15; padding:14px 20px; border-bottom:1px solid #2d3748; display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:14px; font-weight:800; color:#ffffff;">🎨 Background</span>
          <button onclick="document.getElementById('st-bg-picker-modal').remove()" style="background:none; border:none; color:#64748b; cursor:pointer; font-size:18px;">✕</button>
        </div>
        <!-- Tabs -->
        <div style="display:flex; border-bottom:1px solid #2d3748; background:#111420;">
          <button id="bgtab-color" onclick="StageTimerView._bgTab('color')" style="flex:1; padding:10px; font-size:12px; font-weight:700; border:none; cursor:pointer; background:${!s.bgImage && s.bgType !== 'gradient' ? 'rgba(56,189,248,0.12)' : 'transparent'}; color:${!s.bgImage && s.bgType !== 'gradient' ? '#38bdf8' : '#94a3b8'}; border-bottom:2px solid ${!s.bgImage && s.bgType !== 'gradient' ? '#38bdf8' : 'transparent'}; transition:all 0.15s;">Warna Solid</button>
          <button id="bgtab-gradient" onclick="StageTimerView._bgTab('gradient')" style="flex:1; padding:10px; font-size:12px; font-weight:700; border:none; cursor:pointer; background:${s.bgType === 'gradient' && !s.bgImage ? 'rgba(56,189,248,0.12)' : 'transparent'}; color:${s.bgType === 'gradient' && !s.bgImage ? '#38bdf8' : '#94a3b8'}; border-bottom:2px solid ${s.bgType === 'gradient' && !s.bgImage ? '#38bdf8' : 'transparent'}; transition:all 0.15s;">Gradient</button>
          <button id="bgtab-image" onclick="StageTimerView._bgTab('image')" style="flex:1; padding:10px; font-size:12px; font-weight:700; border:none; cursor:pointer; background:${s.bgImage ? 'rgba(56,189,248,0.12)' : 'transparent'}; color:${s.bgImage ? '#38bdf8' : '#94a3b8'}; border-bottom:2px solid ${s.bgImage ? '#38bdf8' : 'transparent'}; transition:all 0.15s;">Upload Gambar</button>
        </div>
        <!-- Body -->
        <div style="padding:20px;">
          <!-- TAB: Warna Solid -->
          <div id="bgpanel-color" style="display:${!s.bgImage && s.bgType !== 'gradient' ? 'block' : 'none'};">
            <div style="margin-bottom:12px;">
              <div style="font-size:11px; color:#94a3b8; margin-bottom:8px;">Pilih warna latar:</div>
              <div style="display:flex; align-items:center; gap:10px;">
                <input type="color" id="bg-color-picker" value="${s.bgColor || '#0a0b10'}" oninput="StageTimerView._applyBgColor(this.value)" style="width:44px; height:36px; border:1px solid #334155; border-radius:6px; cursor:pointer; background:#111420; padding:2px;">
                <span id="bg-color-hex" style="font-family:var(--font-mono); font-size:13px; color:#e2e8f0;">${s.bgColor || '#0a0b10'}</span>
              </div>
            </div>
            <div style="font-size:11px; color:#94a3b8; margin-bottom:8px;">Preset warna:</div>
            <div style="display:flex; flex-wrap:wrap; gap:8px;">
              ${['#000000','#0a0b10','#0f172a','#111217','#1a1a2e','#0a1628','#022c22','#1c0a0a'].map(c => `
                <div onclick="StageTimerView._applyBgColor('${c}')" style="width:36px; height:36px; border-radius:6px; background:${c}; border:2px solid ${(s.bgColor===c && !s.bgImage)?'#38bdf8':'#334155'}; cursor:pointer; transition:border-color 0.15s;" title="${c}"></div>
              `).join('')}
            </div>
            <div style="margin-top:12px; display:flex; align-items:center; gap:8px;">
              <input type="checkbox" id="bg-grid-toggle" ${s.bgType==='grid'?'checked':''} onchange="StageTimerView._toggleBgGrid(this.checked)" style="accent-color:#38bdf8; width:14px; height:14px;">
              <label for="bg-grid-toggle" style="font-size:12px; color:#94a3b8; cursor:pointer;">Tampilkan grid overlay</label>
            </div>
          </div>
          <!-- TAB: Gradient -->
          <div id="bgpanel-gradient" style="display:${s.bgType === 'gradient' && !s.bgImage ? 'block' : 'none'};">
            <div style="font-size:11px; color:#94a3b8; margin-bottom:10px;">Pilih preset gradient:</div>
            <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:8px;">
              ${gradients.map(g => `
                <div onclick="StageTimerView._applyBgGradient('${g.value}')" style="height:52px; border-radius:6px; background:${g.value}; border:2px solid ${(s.bgGradient===g.value)?'#38bdf8':'#334155'}; cursor:pointer; display:flex; align-items:flex-end; padding:4px 6px; transition:border-color 0.15s;">
                  <span style="font-size:9px; color:rgba(255,255,255,0.7); font-weight:600;">${g.label}</span>
                </div>
              `).join('')}
            </div>
          </div>
          <!-- TAB: Upload Gambar -->
          <div id="bgpanel-image" style="display:${s.bgImage ? 'block' : 'none'};">
            ${s.bgImage ? `
              <div style="border:1px solid #334155; border-radius:8px; overflow:hidden; margin-bottom:12px; position:relative;">
                <img src="${s.bgImage}" style="width:100%; height:120px; object-fit:cover; display:block;" alt="Background Preview">
                <div style="position:absolute; inset:0; background:rgba(0,0,0,0.5); display:flex; align-items:center; justify-content:center;">
                  <span style="font-size:12px; color:#22c55e; font-weight:700;">✓ Gambar Background Aktif</span>
                </div>
              </div>
              <button onclick="StageTimerView._removeBgImage()" style="width:100%; background:#1e1a2e; border:1px solid #ef4444; color:#ef4444; padding:8px; border-radius:6px; font-size:12px; font-weight:700; cursor:pointer; margin-bottom:10px;">Hapus Background Gambar</button>
            ` : ''}
            <div id="bg-img-dropzone" style="border:2px dashed #334155; border-radius:8px; padding:24px; text-align:center; cursor:pointer; background:#0a0c12; transition:all 0.2s;" onclick="document.getElementById('bg-img-file-input').click()" ondragover="event.preventDefault(); this.style.borderColor='#38bdf8'; this.style.background='rgba(56,189,248,0.05)'" ondragleave="this.style.borderColor='#334155'; this.style.background='#0a0c12'" ondrop="event.preventDefault(); this.style.borderColor='#334155'; this.style.background='#0a0c12'; StageTimerView._handleBgImageDrop(event)">
              <span class="material-symbols-outlined" style="font-size:32px; color:#475569; display:block; margin-bottom:6px;">wallpaper</span>
              <div style="font-size:12px; color:#94a3b8; font-weight:600;">Klik atau drag gambar ke sini</div>
              <div style="font-size:10px; color:#475569; margin-top:4px;">PNG, JPG, WEBP • Maks 5MB</div>
            </div>
            <input type="file" id="bg-img-file-input" accept="image/*" style="display:none;" onchange="StageTimerView._handleBgImageFile(event)">
          </div>
        </div>
        <!-- Footer -->
        <div style="background:#0d0f15; padding:12px 20px; border-top:1px solid #2d3748; display:flex; justify-content:flex-end; gap:10px;">
          <button onclick="document.getElementById('st-bg-picker-modal').remove()" style="background:transparent; border:1px solid #334155; color:#94a3b8; padding:8px 20px; border-radius:6px; font-size:12px; font-weight:700; cursor:pointer;">Cancel</button>
          <button onclick="StageTimerView._saveBgPicker()" style="background:#059669; border:none; color:#ffffff; padding:8px 22px; border-radius:6px; font-size:12px; font-weight:700; cursor:pointer;">Terapkan</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  },

  _bgTab(tab) {
    document.getElementById('bgpanel-color').style.display = tab === 'color' ? 'block' : 'none';
    document.getElementById('bgpanel-gradient').style.display = tab === 'gradient' ? 'block' : 'none';
    document.getElementById('bgpanel-image').style.display = tab === 'image' ? 'block' : 'none';
    ['color','gradient','image'].forEach(t => {
      const btn = document.getElementById('bgtab-' + t);
      if (btn) {
        const isActive = t === tab;
        btn.style.background = isActive ? 'rgba(56,189,248,0.12)' : 'transparent';
        btn.style.color = isActive ? '#38bdf8' : '#94a3b8';
        btn.style.borderBottom = isActive ? '2px solid #38bdf8' : '2px solid transparent';
      }
    });
  },

  _applyBgColor(val) {
    if (!this.customizerState) return;
    this.customizerState.bgColor = val;
    this.customizerState.bgType = document.getElementById('bg-grid-toggle')?.checked ? 'grid' : 'solid';
    const hexEl = document.getElementById('bg-color-hex');
    if (hexEl) hexEl.textContent = val;
    this.refreshCustomizerModal();
  },

  _toggleBgGrid(checked) {
    if (!this.customizerState) return;
    this.customizerState.bgType = checked ? 'grid' : 'solid';
    this.refreshCustomizerModal();
  },

  _applyBgGradient(gradient) {
    if (!this.customizerState) return;
    this.customizerState.bgType = 'gradient';
    this.customizerState.bgGradient = gradient;
    this.customizerState.bgImage = null;
    this.refreshCustomizerModal();
    // Re-open picker on gradient tab
    setTimeout(() => { this.openCustomizerBgPicker(); this._bgTab('gradient'); }, 80);
  },

  _handleBgImageDrop(e) {
    const file = e.dataTransfer?.files?.[0];
    if (file) this._readBgImageFile(file);
  },

  _handleBgImageFile(e) {
    const file = e.target?.files?.[0];
    if (file) this._readBgImageFile(file);
  },

  _readBgImageFile(file) {
    if (!file.type.startsWith('image/')) { Toast.show('Hanya file gambar yang didukung', 'warning'); return; }
    if (file.size > 5 * 1024 * 1024) { Toast.show('Ukuran gambar maksimal 5MB', 'warning'); return; }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (!this.customizerState) return;
      this.customizerState.bgImage = e.target.result;
      this.customizerState.bgType = 'image';
      document.getElementById('st-bg-picker-modal')?.remove();
      this.refreshCustomizerModal();
      Toast.show('Background gambar berhasil diterapkan!', 'success');
    };
    reader.readAsDataURL(file);
  },

  _removeBgImage() {
    if (!this.customizerState) return;
    this.customizerState.bgImage = null;
    this.customizerState.bgType = 'solid';
    document.getElementById('st-bg-picker-modal')?.remove();
    this.refreshCustomizerModal();
    Toast.show('Background gambar dihapus', 'info');
  },

  _saveBgPicker() {
    document.getElementById('st-bg-picker-modal')?.remove();
    this.refreshCustomizerModal();
    Toast.show('Background berhasil diperbarui!', 'success');
  },

  triggerLogoUpload() {
    const inp = document.getElementById('cust-logo-file-input');
    if (inp) inp.click();
  },

  handleLogoUpload(e) {
    const file = e.target?.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { Toast.show('Hanya file gambar yang didukung', 'warning'); return; }
    if (file.size > 2 * 1024 * 1024) { Toast.show('Ukuran logo maksimal 2MB', 'warning'); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const imgEl = this.customizerState?.elements?.find(e => e.id === 'img');
      if (imgEl) {
        imgEl.logoDataUrl = ev.target.result;
        this.refreshCustomizerModal();
        Toast.show('Logo berhasil diupload!', 'success');
      }
    };
    reader.readAsDataURL(file);
  },

  removeCustomizerLogo() {
    const imgEl = this.customizerState?.elements?.find(e => e.id === 'img');
    if (imgEl) {
      imgEl.logoDataUrl = null;
      this.refreshCustomizerModal();
      Toast.show('Logo dihapus, menggunakan branding default', 'info');
    }
  },

  openCustomizerBlackoutPicker() {
    Toast.show('Pengaturan tampilan Blackout: Layar Gelap dengan Safe Color #000000', 'info');
  },

  openCustomizerFontPicker() {
    const fonts = ['IBM Plex Mono', 'Inter', 'Outfit', 'Roboto'];
    const cur = this.customizerState.fontFamily || 'IBM Plex Mono';
    const next = fonts[(fonts.indexOf(cur) + 1) % fonts.length];
    this.customizerState.fontFamily = next;
    Toast.show(`Font output diubah ke: ${next}`, 'info');
    this.refreshCustomizerModal();
  },

  openAddCustomizerElementMenu(e) {
    if (e) e.stopPropagation();
    const newId = 'txt_' + Date.now();
    this.customizerState.elements.push({
      id: newId,
      type: 'text',
      label: 'New Text Note',
      visible: true,
      text: 'Catatan Baru',
      color: '#f59e0b'
    });
    this.customizerState.activeElementId = newId;
    Toast.show('Elemen teks baru berhasil ditambahkan ke layout!', 'success');
    this.refreshCustomizerModal();
  },

  saveCustomizerOutput() {
    if (this.customizerState) {
      this.customizerState.lastSaved = 'Last saved just now';
      const targetKey = 'mose_st_customizer_' + (this.customizerState.target.toLowerCase());
      try {
        localStorage.setItem(targetKey, JSON.stringify(this.customizerState));
        localStorage.setItem('mose_st_customizer_updated', String(Date.now()));
      } catch(e) {}

      // Broadcast to all local browser tabs (Viewer screens on other windows/monitors)
      if (this.syncChannel) {
        try {
          this.syncChannel.postMessage({
            type: 'STAGE_CUSTOMIZER_UPDATED',
            target: this.customizerState.target,
            state: this.customizerState
          });
        } catch(e) {}
      }

      // Broadcast over network WebSocket to remote connected screens
      if (window.AppWebSocket && window.AppWebSocket.readyState === 1) {
        window.AppWebSocket.send(JSON.stringify({
          type: 'STAGE_CUSTOMIZER_UPDATED',
          target: this.customizerState.target,
          state: this.customizerState
        }));
      }

      Toast.show(`Layout Output "${this.customizerState.target}" berhasil disimpan & disinkronkan!`, 'success');
      const modal = document.getElementById('stagetimer-customizer-modal');
      if (modal) modal.remove();

      // Immediately re-render controller cockpit & preview
      App.render();
    }
  },

  // ── ROOM SETTINGS MODAL (REAL & AUTHENTIC) ────────────────────────────────
  openRoomSettingsModal() {
    this.closeAllDropdowns();
    const existing = document.getElementById('stagetimer-room-settings-modal');
    if (existing) existing.remove();

    const currentTitle = this.roomTitle || 'Studio OS // Broadcast Master';
    const s = Object.assign({
      timezone: 'Asia/Jakarta',
      timeFormat: '24h',
      countdownFormat: 'hhh:mm:ss',
      overtimeBehavior: 'count_negative',
      overtimePrefix: 'minus',
      warningAmberMinutes: 5,
      alertRedMinutes: 1,
      chimeOnFinish: true,
      accessMode: 'public',
      pin: '1234',
      allowViewerMessages: true
    }, this.roomSettings || {});

    const overlay = document.createElement('div');
    overlay.id = 'stagetimer-room-settings-modal';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:100000; background:rgba(0,0,0,0.85); backdrop-filter:blur(8px); display:flex; align-items:center; justify-content:center; padding:16px; box-sizing:border-box; font-family:var(--font-sans);';

    overlay.innerHTML = `
      <div style="background:#131620; border:1px solid #282d3f; border-radius:12px; width:640px; max-width:96vw; max-height:92vh; box-shadow:0 28px 80px rgba(0,0,0,0.9); overflow:hidden; display:flex; flex-direction:column; color:#ffffff;">
        
        <!-- HEADER -->
        <div style="display:flex; justify-content:space-between; align-items:center; padding:14px 20px; border-bottom:1px solid #1e2434; background:#0e1017;">
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:28px; height:28px; border-radius:6px; background:#1b2234; border:1px solid #29354f; display:flex; align-items:center; justify-content:center;">
              <span class="material-symbols-outlined" style="font-size:16px; color:#38bdf8;">tune</span>
            </div>
            <div>
              <div style="font-size:14px; font-weight:800; color:#ffffff; letter-spacing:0.02em;">Room Settings</div>
              <div style="font-size:11px; color:#64748b;">Room ID: <span style="font-family:var(--font-mono); color:#94a3b8; font-weight:700;">${this.roomId || 'ROOM-1'}</span></div>
            </div>
          </div>
          <button onclick="document.getElementById('stagetimer-room-settings-modal').remove()" style="background:none; border:none; color:#64748b; font-size:18px; cursor:pointer; padding:4px 8px;">✕</button>
        </div>

        <!-- FORM CONTENT (SCROLLABLE) -->
        <div style="padding:20px; overflow-y:auto; flex:1; display:flex; flex-direction:column; gap:20px;">

          <!-- SECTION 1: GENERAL & TIMING -->
          <div>
            <div style="font-size:11px; font-weight:800; color:#38bdf8; text-transform:uppercase; letter-spacing:0.06em; margin-bottom:12px;">General & Timing</div>
            
            <div style="display:flex; flex-direction:column; gap:12px;">
              <!-- Room Title -->
              <div>
                <label style="display:block; font-size:11px; font-weight:700; color:#94a3b8; margin-bottom:5px;">Room Title / Event Name</label>
                <input type="text" id="st-rs-title" value="${currentTitle.replace(/"/g, '&quot;')}" style="width:100%; background:#0b0d13; border:1px solid #23283a; border-radius:6px; color:#ffffff; padding:8px 12px; font-size:12px; font-weight:600; outline:none; box-sizing:border-box;">
              </div>

              <!-- Timezone & Time Format Row -->
              <div style="grid-template-columns:1fr 1fr; display:grid; gap:12px;">
                <div>
                  <label style="display:block; font-size:11px; font-weight:700; color:#94a3b8; margin-bottom:5px;">Timezone</label>
                  <select id="st-rs-timezone" style="width:100%; background:#0b0d13; border:1px solid #23283a; border-radius:6px; color:#ffffff; padding:8px 10px; font-size:11px; outline:none; box-sizing:border-box;">
                    <option value="Asia/Jakarta" ${s.timezone==='Asia/Jakarta'?'selected':''}>Asia/Jakarta (WIB, UTC+7)</option>
                    <option value="Asia/Makassar" ${s.timezone==='Asia/Makassar'?'selected':''}>Asia/Makassar (WITA, UTC+8)</option>
                    <option value="Asia/Jayapura" ${s.timezone==='Asia/Jayapura'?'selected':''}>Asia/Jayapura (WIT, UTC+9)</option>
                    <option value="UTC" ${s.timezone==='UTC'?'selected':''}>UTC (Universal Time)</option>
                    <option value="Asia/Singapore" ${s.timezone==='Asia/Singapore'?'selected':''}>Asia/Singapore (SGT, UTC+8)</option>
                    <option value="Asia/Tokyo" ${s.timezone==='Asia/Tokyo'?'selected':''}>Asia/Tokyo (JST, UTC+9)</option>
                    <option value="Europe/London" ${s.timezone==='Europe/London'?'selected':''}>Europe/London (GMT/BST)</option>
                    <option value="America/New_York" ${s.timezone==='America/New_York'?'selected':''}>America/New York (EST/EDT)</option>
                    <option value="America/Los_Angeles" ${s.timezone==='America/Los_Angeles'?'selected':''}>America/Los Angeles (PST/PDT)</option>
                  </select>
                </div>
                <div>
                  <label style="display:block; font-size:11px; font-weight:700; color:#94a3b8; margin-bottom:5px;">Time of Day Clock Format</label>
                  <select id="st-rs-timeformat" style="width:100%; background:#0b0d13; border:1px solid #23283a; border-radius:6px; color:#ffffff; padding:8px 10px; font-size:11px; outline:none; box-sizing:border-box;">
                    <option value="24h" ${s.timeFormat==='24h'?'selected':''}>24-Hour (e.g. 14:30:00)</option>
                    <option value="12h" ${s.timeFormat==='12h'?'selected':''}>12-Hour AM/PM (e.g. 02:30:00 PM)</option>
                  </select>
                </div>
              </div>

              <!-- Countdown Format -->
              <div>
                <label style="display:block; font-size:11px; font-weight:700; color:#94a3b8; margin-bottom:5px;">Countdown Display Format</label>
                <select id="st-rs-countdownformat" style="width:100%; background:#0b0d13; border:1px solid #23283a; border-radius:6px; color:#ffffff; padding:8px 10px; font-size:11px; outline:none; box-sizing:border-box;">
                  <option value="hhh:mm:ss" ${s.countdownFormat==='hhh:mm:ss'?'selected':''}>41:30:59 (Always show hhh:mm:ss)</option>
                  <option value="mm:ss" ${s.countdownFormat==='mm:ss'?'selected':''}>30:59 (Hide hours when 0)</option>
                  <option value="auto" ${s.countdownFormat==='auto'?'selected':''}>Auto (Dynamic display)</option>
                </select>
              </div>
            </div>
          </div>

          <!-- SECTION 2: OVERTIME & ALERTS -->
          <div style="border-top:1px solid #1e2434; padding-top:16px;">
            <div style="font-size:11px; font-weight:800; color:#f59e0b; text-transform:uppercase; letter-spacing:0.06em; margin-bottom:12px;">Overtime & Audio Alerts</div>

            <div style="display:flex; flex-direction:column; gap:12px;">
              <div style="grid-template-columns:1fr 1fr; display:grid; gap:12px;">
                <div>
                  <label style="display:block; font-size:11px; font-weight:700; color:#94a3b8; margin-bottom:5px;">Overtime Behavior</label>
                  <select id="st-rs-overtimebehavior" style="width:100%; background:#0b0d13; border:1px solid #23283a; border-radius:6px; color:#ffffff; padding:8px 10px; font-size:11px; outline:none; box-sizing:border-box;">
                    <option value="count_negative" ${s.overtimeBehavior==='count_negative'?'selected':''}>Count into overtime past 0:00</option>
                    <option value="stop_zero" ${s.overtimeBehavior==='stop_zero'?'selected':''}>Stop exactly at 00:00</option>
                    <option value="flash_red" ${s.overtimeBehavior==='flash_red'?'selected':''}>Stop at 00:00 & Flash display</option>
                  </select>
                </div>
                <div>
                  <label style="display:block; font-size:11px; font-weight:700; color:#94a3b8; margin-bottom:5px;">Overtime Prefix</label>
                  <select id="st-rs-overtimeprefix" style="width:100%; background:#0b0d13; border:1px solid #23283a; border-radius:6px; color:#ffffff; padding:8px 10px; font-size:11px; outline:none; box-sizing:border-box;">
                    <option value="minus" ${s.overtimePrefix==='minus'?'selected':''}>Minus sign (-00:01)</option>
                    <option value="plus" ${s.overtimePrefix==='plus'?'selected':''}>Plus sign (+00:01)</option>
                  </select>
                </div>
              </div>

              <!-- Thresholds -->
              <div style="grid-template-columns:1fr 1fr; display:grid; gap:12px;">
                <div>
                  <label style="display:block; font-size:11px; font-weight:700; color:#f59e0b; margin-bottom:5px;">Amber Warning (Minutes remaining)</label>
                  <input type="number" id="st-rs-warnamber" min="0" max="60" value="${s.warningAmberMinutes || 5}" style="width:100%; background:#0b0d13; border:1px solid #23283a; border-radius:6px; color:#ffffff; padding:8px 10px; font-size:11px; outline:none; box-sizing:border-box;">
                </div>
                <div>
                  <label style="display:block; font-size:11px; font-weight:700; color:#ef4444; margin-bottom:5px;">Red Alert (Minutes remaining)</label>
                  <input type="number" id="st-rs-alertred" min="0" max="60" value="${s.alertRedMinutes || 1}" style="width:100%; background:#0b0d13; border:1px solid #23283a; border-radius:6px; color:#ffffff; padding:8px 10px; font-size:11px; outline:none; box-sizing:border-box;">
                </div>
              </div>

              <!-- Audio Notification on Finish -->
              <div style="background:#0b0d13; border:1px solid #23283a; border-radius:8px; padding:12px; display:flex; justify-content:space-between; align-items:center;">
                <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
                  <input type="checkbox" id="st-rs-chimefinish" ${s.chimeOnFinish!==false?'checked':''} style="accent-color:#2563eb; width:15px; height:15px;">
                  <div>
                    <div style="font-size:12px; font-weight:700; color:#ffffff;">Audio Chime Bell Notification</div>
                    <div style="font-size:11px; color:#64748b;">Putar suara bel lembut saat countdown timer selesai (00:00)</div>
                  </div>
                </label>
                <button type="button" onclick="StageTimerView.playTestChime()" class="btn btn-secondary btn-sm" style="background:#1b2234; border:1px solid #38bdf8; color:#38bdf8; padding:5px 12px; border-radius:5px; font-size:11px; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:5px; white-space:nowrap;">
                  <span class="material-symbols-outlined" style="font-size:14px;">notifications_active</span> Test Chime 🔔
                </button>
              </div>
            </div>
          </div>

          <!-- SECTION 3: ACCESS & SECURITY -->
          <div style="border-top:1px solid #1e2434; padding-top:16px;">
            <div style="font-size:11px; font-weight:800; color:#10b981; text-transform:uppercase; letter-spacing:0.06em; margin-bottom:12px;">Access & Protection</div>
            <div style="display:flex; flex-direction:column; gap:10px;">
              <div style="grid-template-columns:1fr 1fr; display:grid; gap:12px;">
                <div>
                  <label style="display:block; font-size:11px; font-weight:700; color:#94a3b8; margin-bottom:5px;">Room Access Mode</label>
                  <select id="st-rs-accessmode" onchange="document.getElementById('st-rs-pin-box').style.display = this.value==='pin'?'block':'none'" style="width:100%; background:#0b0d13; border:1px solid #23283a; border-radius:6px; color:#ffffff; padding:8px 10px; font-size:11px; outline:none; box-sizing:border-box;">
                    <option value="public" ${s.accessMode==='public'?'selected':''}>Public (Anyone with URL link)</option>
                    <option value="pin" ${s.accessMode==='pin'?'selected':''}>PIN Protected (Require 4-digit code)</option>
                  </select>
                </div>
                <div id="st-rs-pin-box" style="display:${s.accessMode==='pin'?'block':'none'};">
                  <label style="display:block; font-size:11px; font-weight:700; color:#94a3b8; margin-bottom:5px;">4-Digit Room PIN</label>
                  <input type="text" id="st-rs-pin" maxlength="6" value="${s.pin || '1234'}" style="width:100%; background:#0b0d13; border:1px solid #23283a; border-radius:6px; color:#ffffff; padding:8px 10px; font-size:11px; font-family:var(--font-mono); outline:none; box-sizing:border-box;">
                </div>
              </div>
            </div>
          </div>

          <!-- SECTION 4: DANGER ZONE -->
          <div style="border:1px dashed #ef4444; background:rgba(239,68,68,0.04); border-radius:8px; padding:14px;">
            <div style="font-size:11px; font-weight:800; color:#ef4444; text-transform:uppercase; letter-spacing:0.06em; margin-bottom:8px;">Danger Zone</div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <div style="font-size:11px; color:#94a3b8;">Hapus seluruh timer agenda atau kembalikan room ke pengaturan default pabrik.</div>
              <div style="display:flex; gap:8px;">
                <button type="button" onclick="StageTimerView.clearAllTimers()" class="btn btn-secondary btn-sm" style="background:#221316; border:1px solid #ef4444; color:#ef4444; font-size:11px; font-weight:700; padding:5px 12px; border-radius:5px; cursor:pointer;">
                  Clear All Timers
                </button>
                <button type="button" onclick="StageTimerView.resetRoomSettingsToDefault()" class="btn btn-secondary btn-sm" style="background:#1b202c; border:1px solid #475569; color:#94a3b8; font-size:11px; font-weight:700; padding:5px 12px; border-radius:5px; cursor:pointer;">
                  Reset Defaults
                </button>
              </div>
            </div>
          </div>

        </div>

        <!-- FOOTER ACTIONS -->
        <div style="padding:14px 20px; border-top:1px solid #1e2434; background:#0e1017; display:flex; justify-content:flex-end; align-items:center; gap:10px;">
          <button type="button" onclick="document.getElementById('stagetimer-room-settings-modal').remove()" class="btn btn-secondary" style="background:#1b202c; border:1px solid #293246; color:#94a3b8; font-size:12px; font-weight:700; padding:8px 16px; border-radius:6px; cursor:pointer;">
            Cancel
          </button>
          <button type="button" onclick="StageTimerView.saveRoomSettings()" class="btn btn-primary" style="background:#2563eb; border:none; color:#ffffff; font-size:12px; font-weight:800; padding:8px 22px; border-radius:6px; cursor:pointer; box-shadow:0 4px 14px rgba(37,99,235,0.4); display:flex; align-items:center; gap:6px;">
            <span class="material-symbols-outlined" style="font-size:16px;">save</span> Save Changes
          </button>
        </div>

      </div>
    `;

    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  },

  saveRoomSettings() {
    const titleInput = document.getElementById('st-rs-title');
    const tzInput = document.getElementById('st-rs-timezone');
    const tfInput = document.getElementById('st-rs-timeformat');
    const cfInput = document.getElementById('st-rs-countdownformat');
    const obInput = document.getElementById('st-rs-overtimebehavior');
    const opInput = document.getElementById('st-rs-overtimeprefix');
    const waInput = document.getElementById('st-rs-warnamber');
    const arInput = document.getElementById('st-rs-alertred');
    const chimeInput = document.getElementById('st-rs-chimefinish');
    const amInput = document.getElementById('st-rs-accessmode');
    const pinInput = document.getElementById('st-rs-pin');

    if (titleInput && titleInput.value.trim()) {
      this.roomTitle = titleInput.value.trim();
      const titleDisplay = document.getElementById('st-header-room-title');
      if (titleDisplay) titleDisplay.textContent = this.roomTitle;
    }

    this.roomSettings = {
      timezone: tzInput ? tzInput.value : 'Asia/Jakarta',
      timeFormat: tfInput ? tfInput.value : '24h',
      countdownFormat: cfInput ? cfInput.value : 'hhh:mm:ss',
      overtimeBehavior: obInput ? obInput.value : 'count_negative',
      overtimePrefix: opInput ? opInput.value : 'minus',
      warningAmberMinutes: waInput ? parseInt(waInput.value) || 5 : 5,
      alertRedMinutes: arInput ? parseInt(arInput.value) || 1 : 1,
      chimeOnFinish: chimeInput ? chimeInput.checked : true,
      accessMode: amInput ? amInput.value : 'public',
      pin: pinInput ? pinInput.value.trim() : '1234'
    };

    try {
      localStorage.setItem('mose_stagetimer_room_settings_' + (this.roomId || 'default'), JSON.stringify(this.roomSettings));
      const roomsStr = localStorage.getItem('mose_stagetimer_rooms_v2');
      if (roomsStr) {
        const rooms = JSON.parse(roomsStr);
        const curRoom = rooms.find(r => r.id === this.roomId);
        if (curRoom) {
          curRoom.title = this.roomTitle;
          curRoom.settings = this.roomSettings;
          localStorage.setItem('mose_stagetimer_rooms_v2', JSON.stringify(rooms));
        }
      }
    } catch(e) {}

    if (window.AppWebSocket && window.AppWebSocket.readyState === 1) {
      window.AppWebSocket.send(JSON.stringify({
        type: 'ROOM_SETTINGS_UPDATED',
        roomId: this.roomId,
        settings: this.roomSettings,
        roomTitle: this.roomTitle
      }));
    }

    const modal = document.getElementById('stagetimer-room-settings-modal');
    if (modal) modal.remove();

    Toast.show('Pengaturan Room berhasil disimpan!', 'success');
    App.render();
  },

  resetRoomSettingsToDefault() {
    if (!confirm('Kembalikan semua pengaturan room ke default?')) return;
    this.roomSettings = {
      timezone: 'Asia/Jakarta',
      timeFormat: '24h',
      countdownFormat: 'hhh:mm:ss',
      overtimeBehavior: 'count_negative',
      overtimePrefix: 'minus',
      warningAmberMinutes: 5,
      alertRedMinutes: 1,
      chimeOnFinish: true,
      accessMode: 'public',
      pin: '1234'
    };
    this.saveRoomSettings();
  },


  // ── API MODAL (Screenshot 4) ───────────────────────────────────────────
  openApiModal() {
    this.closeAllDropdowns();
    const existing = document.getElementById('stagetimer-api-modal');
    if (existing) existing.remove();

    if (!this.roomId) this.roomId = 'ROOM-1';
    if (!this.apiKey) this.apiKey = 'sec_' + this.roomId + '_' + Math.random().toString(36).substring(2, 8);

    const origin = window.location.origin;
    const apiUrl = `${origin}/api/v1/`;
    const docUrl = `/docs/api-v1/?room_id=${this.roomId}&api_key=${this.apiKey}&base_url=${encodeURIComponent(apiUrl)}`;

    const overlay = document.createElement('div');
    overlay.id = 'stagetimer-api-modal';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:100000; background:rgba(0,0,0,0.75); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:16px; box-sizing:border-box; font-family:var(--font-sans);';

    overlay.innerHTML = `
      <div style="background:#161922; border:1px solid #282c3d; border-radius:12px; width:560px; max-width:96vw; box-shadow:0 24px 60px rgba(0,0,0,0.85); overflow:hidden; display:flex; flex-direction:column; color:#ffffff;">
        
        <!-- HEADER (Screenshot 4) -->
        <div style="display:flex; justify-content:space-between; align-items:center; padding:14px 20px; border-bottom:1px solid #1e2332;">
          <div style="display:flex; align-items:center; gap:8px; font-size:14px; font-weight:800;">
            <span class="material-symbols-outlined" style="font-size:18px; color:#94a3b8;">power</span>
            <span>API</span>
          </div>
          <button onclick="document.getElementById('stagetimer-api-modal').remove()" style="background:none; border:none; color:#64748b; font-size:16px; cursor:pointer; padding:4px;">✕</button>
        </div>

        <!-- BODY (Screenshot 4) -->
        <div style="padding:20px; display:flex; flex-direction:column; gap:16px;">
          
          <!-- Pro Feature Banner -->
          <div style="background:#131b2e; border:1px solid #1e3a8a; border-radius:6px; padding:8px 12px; display:flex; align-items:center; gap:8px; font-size:11px; color:#93c5fd;">
            <span class="material-symbols-outlined" style="color:#38bdf8; font-size:16px;">terminal</span>
            <span><b>Studio OS Feature:</b> API Access is enabled for local broadcast integration (Companion, vMix, scripts).</span>
          </div>

          <p style="font-size:12px; color:#94a3b8; margin:0; line-height:1.5;">
            To use the API generate an API key for this room. The documentation lists all available endpoints.
          </p>

          <!-- Room ID -->
          <div style="display:grid; grid-template-columns: 80px 1fr; align-items:center; gap:12px;">
            <label style="font-size:12px; color:#cbd5e1; font-weight:600;">Room ID</label>
            <div style="display:flex; background:#090a0e; border:1px solid #282c3d; border-radius:6px; overflow:hidden;">
              <input type="text" readonly value="${this.roomId}" style="flex:1; background:transparent; border:none; color:#ffffff; padding:8px 12px; font-family:var(--font-mono); font-size:12px; outline:none;">
              <button onclick="StageTimerView.copyText('${this.roomId}', 'Room ID')" class="btn btn-secondary btn-sm" style="border:none; border-left:1px solid #282c3d; border-radius:0; padding:6px 12px; font-size:11px; background:#1a1d28; color:#ffffff;">
                📋 Copy
              </button>
            </div>
          </div>

          <!-- API Key -->
          <div style="display:grid; grid-template-columns: 80px 1fr; align-items:center; gap:12px;">
            <label style="font-size:12px; color:#cbd5e1; font-weight:600;">API Key</label>
            <div style="display:flex; background:#090a0e; border:1px solid #282c3d; border-radius:6px; overflow:hidden;">
              <input type="text" readonly value="${this.apiKey}" id="st-api-key-input" style="flex:1; background:transparent; border:none; color:#38bdf8; padding:8px 12px; font-family:var(--font-mono); font-size:12px; outline:none;">
              <button onclick="StageTimerView.copyText(StageTimerView.apiKey, 'API Key')" class="btn btn-secondary btn-sm" style="border:none; border-left:1px solid #282c3d; border-radius:0; padding:6px 12px; font-size:11px; background:#1a1d28; color:#ffffff;">
                📋 Copy
              </button>
              <button onclick="StageTimerView.regenerateApiKey()" class="btn btn-secondary btn-sm" style="border:none; border-left:1px solid #282c3d; border-radius:0; padding:6px 10px; font-size:11px; background:#1a1d28; color:#f59e0b;" title="Generate Ulang">
                ↻
              </button>
            </div>
          </div>

          <!-- API URL -->
          <div style="display:grid; grid-template-columns: 80px 1fr; align-items:center; gap:12px;">
            <label style="font-size:12px; color:#cbd5e1; font-weight:600;">API URL</label>
            <div style="display:flex; background:#090a0e; border:1px solid #282c3d; border-radius:6px; overflow:hidden;">
              <input type="text" readonly value="${apiUrl}" style="flex:1; background:transparent; border:none; color:#94a3b8; padding:8px 12px; font-family:var(--font-mono); font-size:12px; outline:none;">
              <button onclick="StageTimerView.copyText('${apiUrl}', 'API URL')" class="btn btn-secondary btn-sm" style="border:none; border-left:1px solid #282c3d; border-radius:0; padding:6px 12px; font-size:11px; background:#1a1d28; color:#ffffff;">
                📋 Copy
              </button>
            </div>
          </div>

          <!-- Action Buttons -->
          <div style="display:flex; gap:10px; margin-top:6px;">
            <button onclick="StageTimerView.openApiDocsModal()" class="btn btn-secondary btn-md" style="flex:1; background:#1f2433; border:1px solid #2e354a; color:#ffffff; font-weight:700; font-size:13px; padding:10px; justify-content:center;">
              <span class="material-symbols-outlined" style="font-size:16px; margin-right:6px;">terminal</span>
              Interactive API Console
            </button>
            <button onclick="window.open('${docUrl}', '_blank')" class="btn btn-primary btn-md" style="flex:1; background:#2563eb; border:none; color:#ffffff; font-weight:700; font-size:13px; padding:10px; justify-content:center;">
              <span class="material-symbols-outlined" style="font-size:16px; margin-right:6px;">open_in_new</span>
              API Documentation ↗
            </button>
          </div>

          <p style="font-size:11px; color:#64748b; margin:0; text-align:center;">
            You can also use a team API key for all rooms. <a href="javascript:void(0)" onclick="document.getElementById('stagetimer-api-modal').remove(); StageTimerView.setView('dashboard')" style="color:#38bdf8; text-decoration:underline;">Manage in Rooms Hub</a>
          </p>

        </div>

      </div>
    `;

    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  },

  regenerateApiKey() {
    this.apiKey = 'sec_' + (this.roomId || 'ROOM-1') + '_' + Math.random().toString(36).substring(2, 10);
    const inp = document.getElementById('st-api-key-input');
    if (inp) inp.value = this.apiKey;
    Toast.show('API Key baru berhasil dibuat!', 'success');
  },

  openApiDocs() {
    this.closeAllDropdowns();
    const origin = window.location.origin;
    const apiUrl = `${origin}/api/v1/`;
    const docUrl = `/docs/api-v1/?room_id=${this.roomId}&api_key=${this.apiKey}&base_url=${encodeURIComponent(apiUrl)}`;
    window.open(docUrl, '_blank');
  },

  openApiDocsModal() {
    const existing = document.getElementById('stagetimer-api-docs-modal');
    if (existing) existing.remove();

    const origin = window.location.origin;
    const endpoints = [
      { path: '/test_auth', desc: 'Test room authentication & API key', method: 'GET' },
      { path: '/get_status', desc: 'Get live playback status & current active timer', method: 'GET' },
      { path: '/get_room', desc: 'Get room metadata, timezone, settings', method: 'GET' },
      { path: '/get_all_timers', desc: 'Get array of all agenda sequence timers', method: 'GET' },
      { path: '/start', desc: 'Start or resume countdown playback', method: 'GET' },
      { path: '/stop', desc: 'Pause current timer playback', method: 'GET' },
      { path: '/reset', desc: 'Reset timer back to initial cue duration', method: 'GET' },
      { path: '/next', desc: 'Advance to next scheduled session in sequence', method: 'GET' },
      { path: '/previous', desc: 'Return to previous session in sequence', method: 'GET' },
      { path: '/add_time?time=60', desc: 'Add 60 seconds to active countdown', method: 'GET' },
      { path: '/subtract_time?time=60', desc: 'Subtract 60 seconds from active countdown', method: 'GET' },
      { path: '/start_flashing', desc: 'Trigger flashing attention strobe on viewer screens', method: 'GET' },
      { path: '/stop_flashing', desc: 'Turn off flashing strobe attention', method: 'GET' },
      { path: '/toggle_blackout', desc: 'Toggle emergency blackout mode', method: 'GET' },
      { path: '/get_all_messages', desc: 'Get list of prompter messages', method: 'GET' },
      { path: '/show_message?text=WAKTU%20HABIS', desc: 'Display prompter text on stage confidence monitor', method: 'GET' }
    ];

    const overlay = document.createElement('div');
    overlay.id = 'stagetimer-api-docs-modal';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:100000; background:rgba(0,0,0,0.75); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:16px; box-sizing:border-box; font-family:var(--font-sans);';

    overlay.innerHTML = `
      <div style="background:#161922; border:1px solid #282c3d; border-radius:12px; width:780px; max-width:96vw; height:85vh; max-height:85vh; box-shadow:0 24px 60px rgba(0,0,0,0.85); overflow:hidden; display:flex; flex-direction:column; color:#ffffff;">
        
        <!-- HEADER -->
        <div style="display:flex; justify-content:space-between; align-items:center; padding:14px 20px; border-bottom:1px solid #1e2332; background:#12141c;">
          <div style="display:flex; align-items:center; gap:8px; font-size:14px; font-weight:800;">
            <span class="material-symbols-outlined" style="font-size:18px; color:#38bdf8;">terminal</span>
            <span>Stagetimer API v1 Interactive Console (Companion & vMix Ready)</span>
          </div>
          <button onclick="document.getElementById('stagetimer-api-docs-modal').remove()" style="background:none; border:none; color:#64748b; font-size:16px; cursor:pointer; padding:4px;">✕</button>
        </div>

        <!-- 2-COLUMN TESTER BODY -->
        <div style="display:grid; grid-template-columns: 340px 1fr; gap:0; flex:1; min-height:0; overflow:hidden;">
          
          <!-- LEFT: ENDPOINTS LIST -->
          <div style="border-right:1px solid #1e2332; overflow-y:auto; padding:12px; display:flex; flex-direction:column; gap:6px; background:#0e1017;">
            <div style="font-size:11px; font-weight:800; color:#888899; text-transform:uppercase; margin-bottom:4px;">
              Available RPC Endpoints
            </div>
            ${endpoints.map(ep => `
              <div onclick="StageTimerView.testApiEndpoint('${ep.path}')" style="background:#161924; border:1px solid #24293c; border-radius:6px; padding:8px 10px; cursor:pointer; transition:all 0.15s ease;" onmouseover="this.style.borderColor='#38bdf8'; this.style.background='#1c2236'" onmouseout="this.style.borderColor='#24293c'; this.style.background='#161924'">
                <div style="display:flex; align-items:center; gap:6px; margin-bottom:2px;">
                  <span style="background:#0284c7; color:#fff; font-family:var(--font-mono); font-size:9px; font-weight:900; padding:1px 4px; border-radius:2px;">${ep.method}</span>
                  <span style="font-family:var(--font-mono); font-size:11px; font-weight:700; color:#ffffff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${ep.path}</span>
                </div>
                <div style="font-size:10px; color:#94a3b8; line-height:1.3;">
                  ${ep.desc}
                </div>
              </div>
            `).join('')}
          </div>

          <!-- RIGHT: REQUEST & RESPONSE PREVIEW -->
          <div style="display:flex; flex-direction:column; padding:16px; gap:12px; overflow-y:auto; background:#12141c;">
            <div>
              <div style="font-size:11px; font-weight:700; color:#888899; margin-bottom:4px;">Request URL:</div>
              <div id="st-api-test-req" style="font-family:var(--font-mono); font-size:11px; color:#38bdf8; background:#090a0e; border:1px solid #282c3d; border-radius:6px; padding:8px 10px; word-break:break-all;">
                ${origin}/api/v1/test_auth?room_id=${this.roomId}&api_key=${this.apiKey}
              </div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:11px; font-weight:700; color:#888899;">Live Response:</span>
              <span id="st-api-test-status" style="font-family:var(--font-mono); font-size:10px; color:#10b981; font-weight:700;">STATUS: 200 OK</span>
            </div>

            <pre id="st-api-test-res" style="flex:1; background:#090a0e; border:1px solid #282c3d; border-radius:6px; padding:12px; font-family:var(--font-mono); font-size:11px; color:#10b981; overflow:auto; margin:0;">{
  "ok": true,
  "message": "Authentication successful",
  "data": {
    "room_id": "${this.roomId}",
    "authenticated": true,
    "type": "room_key"
  }
}</pre>

            <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid #1e2332; padding-top:10px;">
              <span style="font-size:10px; color:#64748b;">Gunakan URL ini di Bitfocus Companion / vMix / Node.js</span>
              <button onclick="StageTimerView.copyCurrentApiUrl()" class="btn btn-secondary btn-sm" style="font-size:11px; padding:4px 12px;">
                📋 Copy Endpoint URL
              </button>
            </div>
          </div>

        </div>

      </div>
    `;

    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  },

  async testApiEndpoint(path) {
    const origin = window.location.origin;
    const delim = path.includes('?') ? '&' : '?';
    const fullUrl = `${origin}/api/v1${path}${delim}room_id=${this.roomId}&api_key=${this.apiKey}`;
    
    const reqEl = document.getElementById('st-api-test-req');
    const resEl = document.getElementById('st-api-test-res');
    const statusEl = document.getElementById('st-api-test-status');
    if (reqEl) reqEl.innerText = fullUrl;
    if (statusEl) statusEl.innerText = 'FETCHING...';
    if (resEl) resEl.innerText = 'Loading...';

    try {
      const resp = await fetch(fullUrl);
      const json = await resp.json();
      if (statusEl) statusEl.innerText = `STATUS: ${resp.status} ${resp.statusText || 'OK'}`;
      if (resEl) resEl.innerText = JSON.stringify(json, null, 2);
      Toast.show(`API [${path.split('?')[0]}] executed!`, 'success');
    } catch(err) {
      if (statusEl) statusEl.innerText = 'ERROR';
      if (resEl) resEl.innerText = err.message;
    }
  },

  copyCurrentApiUrl() {
    const reqEl = document.getElementById('st-api-test-req');
    if (reqEl) {
      this.copyText(reqEl.innerText, 'Endpoint URL');
    }
  },

  // ── EXCEL & CSV IMPORT / EXPORT SYSTEM ─────────────────────────────────
  downloadExcelTemplate(format = 'xlsx') {
    this.closeAllDropdowns();
    if (format === 'csv') {
      const templateCsv = `\uFEFFTitle,Speaker,Duration,Cue Time,Type\r\n` +
        `1. Pembukaan & Sambutan,MC,10:00,10:00:00,countdown\r\n` +
        `2. Sesi Paparan Utama,Pembicara 1,45:00,10:10:00,countdown\r\n` +
        `3. Sesi Diskusi Panel,Pembicara 2,30:00,10:55:00,countdown\r\n` +
        `4. Sesi Tanya Jawab,Moderator,15:00,11:25:00,countdown\r\n` +
        `5. Penutup & Dokumentasi,Panitia,05:00,11:40:00,countdown\r\n`;
      const blob = new Blob([templateCsv], { type: 'text/csv;charset=utf-8;' });
      this.triggerDownloadBlob(blob, 'stagetimer_template.csv');
      Toast.show('📥 Template CSV Timers berhasil di-download!', 'success');
    } else {
      // Excel XML Spreadsheet (.xls / .xlsx compatible)
      const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Header">
   <Font ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#10B981" ss:Pattern="Solid"/>
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Template Timers">
  <Table>
   <Column ss:Width="200"/>
   <Column ss:Width="140"/>
   <Column ss:Width="80"/>
   <Column ss:Width="80"/>
   <Column ss:Width="80"/>
   <Row ss:StyleID="Header">
    <Cell><Data ss:Type="String">Title</Data></Cell>
    <Cell><Data ss:Type="String">Speaker</Data></Cell>
    <Cell><Data ss:Type="String">Duration</Data></Cell>
    <Cell><Data ss:Type="String">Cue Time</Data></Cell>
    <Cell><Data ss:Type="String">Type</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">1. Pembukaan &amp; Sambutan</Data></Cell>
    <Cell><Data ss:Type="String">MC</Data></Cell>
    <Cell><Data ss:Type="String">10:00</Data></Cell>
    <Cell><Data ss:Type="String">10:00:00</Data></Cell>
    <Cell><Data ss:Type="String">countdown</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">2. Sesi Paparan Utama</Data></Cell>
    <Cell><Data ss:Type="String">Pembicara 1</Data></Cell>
    <Cell><Data ss:Type="String">45:00</Data></Cell>
    <Cell><Data ss:Type="String">10:10:00</Data></Cell>
    <Cell><Data ss:Type="String">countdown</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">3. Sesi Diskusi Panel</Data></Cell>
    <Cell><Data ss:Type="String">Pembicara 2</Data></Cell>
    <Cell><Data ss:Type="String">30:00</Data></Cell>
    <Cell><Data ss:Type="String">10:55:00</Data></Cell>
    <Cell><Data ss:Type="String">countdown</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">4. Sesi Tanya Jawab</Data></Cell>
    <Cell><Data ss:Type="String">Moderator</Data></Cell>
    <Cell><Data ss:Type="String">15:00</Data></Cell>
    <Cell><Data ss:Type="String">11:25:00</Data></Cell>
    <Cell><Data ss:Type="String">countdown</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">5. Penutup &amp; Dokumentasi</Data></Cell>
    <Cell><Data ss:Type="String">Panitia</Data></Cell>
    <Cell><Data ss:Type="String">05:00</Data></Cell>
    <Cell><Data ss:Type="String">11:40:00</Data></Cell>
    <Cell><Data ss:Type="String">countdown</Data></Cell>
   </Row>
  </Table>
 </Worksheet>
</Workbook>`;
      const blob = new Blob([xml], { type: 'application/vnd.ms-excel' });
      this.triggerDownloadBlob(blob, 'stagetimer_template.xls');
      Toast.show('📥 Template Excel Timers (.xls) berhasil di-download!', 'success');
    }
  },

  exportTimersExcel() {
    this.closeAllDropdowns();
    const rowsXml = this.agendaList.map((ag, idx) => `
      <Row>
        <Cell><Data ss:Type="Number">${idx + 1}</Data></Cell>
        <Cell><Data ss:Type="String">${this.escapeXml(ag.title || '')}</Data></Cell>
        <Cell><Data ss:Type="String">${this.escapeXml(ag.speaker || '')}</Data></Cell>
        <Cell><Data ss:Type="String">${this.escapeXml(ag.cueTime || this.formatTime(ag.durationSec))}</Data></Cell>
        <Cell><Data ss:Type="String">${this.escapeXml(ag.cueTime || '10:00:00')}</Data></Cell>
        <Cell><Data ss:Type="String">countdown</Data></Cell>
      </Row>
    `).join('');

    const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Header">
   <Font ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#2563EB" ss:Pattern="Solid"/>
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Stagetimer Timers">
  <Table>
   <Column ss:Width="40"/>
   <Column ss:Width="200"/>
   <Column ss:Width="140"/>
   <Column ss:Width="80"/>
   <Column ss:Width="80"/>
   <Column ss:Width="80"/>
   <Row ss:StyleID="Header">
    <Cell><Data ss:Type="String">No</Data></Cell>
    <Cell><Data ss:Type="String">Title</Data></Cell>
    <Cell><Data ss:Type="String">Speaker</Data></Cell>
    <Cell><Data ss:Type="String">Duration</Data></Cell>
    <Cell><Data ss:Type="String">Cue Time</Data></Cell>
    <Cell><Data ss:Type="String">Type</Data></Cell>
   </Row>
   ${rowsXml}
  </Table>
 </Worksheet>
</Workbook>`;

    const blob = new Blob([xml], { type: 'application/vnd.ms-excel' });
    this.triggerDownloadBlob(blob, 'stagetimer_timers.xls');
    Toast.show('📥 File Excel Timers berhasil diekspor!', 'success');
  },

  exportTimersCsv() {
    this.closeAllDropdowns();
    const headers = ['Number', 'Title', 'Speaker', 'Duration', 'Cue Time', 'Type'];
    const rows = this.agendaList.map((ag, idx) => [
      idx + 1,
      `"${(ag.title || '').replace(/"/g, '""')}"`,
      `"${(ag.speaker || '').replace(/"/g, '""')}"`,
      `"${ag.cueTime || this.formatTime(ag.durationSec)}"`,
      `"${ag.cueTime || '10:00:00'}"`,
      'countdown'
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    this.triggerDownloadBlob(blob, 'stagetimer_timers.csv');
    Toast.show('📥 File CSV Timers berhasil diekspor!', 'success');
  },

  exportTimersJson() {
    this.closeAllDropdowns();
    const data = {
      roomId: this.roomId,
      roomSettings: this.roomSettings,
      agendaList: this.agendaList,
      messagesList: this.messagesList,
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    this.triggerDownloadBlob(blob, 'stagetimer_backup.json');
    Toast.show('📥 File JSON Timers berhasil diekspor!', 'success');
  },

  triggerImportFile(type) {
    this.closeAllDropdowns();
    this._importType = type;
    const inp = document.getElementById('st-import-file-input');
    if (inp) {
      inp.value = '';
      if (type === 'csv') inp.accept = '.csv,.txt';
      else if (type === 'excel') inp.accept = '.xlsx,.xls,.csv';
      else if (type === 'json') inp.accept = '.json';
      inp.click();
    }
  },

  handleImportFile(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target.result;
      try {
        if (file.name.endsWith('.json') || this._importType === 'json') {
          const parsed = JSON.parse(content);
          if (Array.isArray(parsed)) {
            this.agendaList = parsed;
          } else if (parsed.agendaList && Array.isArray(parsed.agendaList)) {
            this.agendaList = parsed.agendaList;
            if (parsed.messagesList) this.messagesList = parsed.messagesList;
            if (parsed.roomSettings) this.roomSettings = parsed.roomSettings;
          }
          Toast.show('✅ Berhasil mengimpor data JSON ke Stagetimer!', 'success');
        } else {
          // Parse CSV or XML spreadsheet
          const newItems = this.parseImportContent(content);
          if (newItems.length > 0) {
            this.agendaList = newItems;
            this.activeAgendaIndex = 0;
            this.remainingSeconds = newItems[0].durationSec;
            this.totalSeconds = newItems[0].durationSec;
            Toast.show(`✅ Berhasil mengimpor ${newItems.length} sesi timer!`, 'success');
          } else {
            Toast.show('Format file tidak sesuai template', 'warning');
            return;
          }
        }

        this.broadcastTimerState();
        App.render();
      } catch(err) {
        Toast.show(`Gagal memproses file: ${err.message}`, 'danger');
      }
    };

    reader.readAsText(file);
  },

  parseImportContent(text) {
    const items = [];
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length <= 1) return items;

    // Detect if XML Excel
    if (text.includes('<Workbook') || text.includes('<Table>')) {
      const rowMatches = text.match(/<Row[^>]*>[\s\S]*?<\/Row>/gi) || [];
      // Skip header row
      rowMatches.slice(1).forEach((r, idx) => {
        const dataMatches = r.match(/<Data[^>]*>([\s\S]*?)<\/Data>/gi) || [];
        const cells = dataMatches.map(m => m.replace(/<[^>]+>/g, '').trim());
        if (cells.length >= 1) {
          const title = cells[0] || `Sesi #${idx + 1}`;
          const speaker = cells[1] || 'Pembicara';
          const durStr = cells[2] || '15:00';
          const durSec = this.parseDurationToSec(durStr);
          items.push({
            id: 'AG-' + (idx + 1),
            title,
            speaker,
            durationSec: durSec,
            cueTime: durStr,
            type: 'countdown'
          });
        }
      });
      return items;
    }

    // CSV format
    const delim = lines[0].includes(';') ? ';' : ',';
    const headerRow = lines[0].toLowerCase();
    const hasHeader = headerRow.includes('title') || headerRow.includes('judul') || headerRow.includes('speaker') || headerRow.includes('duration');
    const startIdx = hasHeader ? 1 : 0;

    for (let i = startIdx; i < lines.length; i++) {
      const line = lines[i];
      // Regex CSV splitter
      const parts = line.split(new RegExp(`${delim}(?=(?:(?:[^"]*"){2})*[^"]*$)`)).map(p => p.replace(/^"|"$/g, '').trim());
      if (parts.length >= 1 && parts[0]) {
        // If first column is just row number (e.g. 1, 2, 3), shift
        let title = parts[0];
        let speaker = parts[1] || 'Pembicara';
        let durStr = parts[2] || '15:00';
        let cueTime = parts[3] || durStr;

        if (/^\d+$/.test(title) && parts.length >= 3) {
          title = parts[1];
          speaker = parts[2] || 'Pembicara';
          durStr = parts[3] || '15:00';
          cueTime = parts[4] || durStr;
        }

        const durSec = this.parseDurationToSec(durStr);
        items.push({
          id: 'AG-' + (items.length + 1),
          title,
          speaker,
          durationSec: durSec,
          cueTime: durStr,
          type: 'countdown'
        });
      }
    }

    return items;
  },

  parseDurationToSec(str) {
    if (!str) return 600;
    if (/^\d+$/.test(str)) return parseInt(str, 10);
    const parts = str.split(':').map(p => parseInt(p, 10) || 0);
    if (parts.length === 2) {
      return parts[0] * 60 + parts[1];
    } else if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    return 900;
  },

  triggerDownloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
  },

  copyText(text, label) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        Toast.show(`📋 ${label} berhasil disalin!`, 'success');
      }).catch(() => {
        Toast.show(`${label}: ${text}`, 'info');
      });
    } else {
      Toast.show(`${label}: ${text}`, 'info');
    }
  },

  escapeXml(unsafe) {
    return (unsafe || '').toString().replace(/[<>&'"]/g, c => {
      switch (c) {
        case '<': return '&lt;';
        case '>': return '&gt;';
        case '&': return '&amp;';
        case '\'': return '&apos;';
        case '"': return '&quot;';
      }
    });
  },

  
  // ── DRAG & DROP FOR TIMERS AND MESSAGES ──────────────────────────────
  draggedTimerIdx: null,
  draggedMessageIdx: null,

  onTimerDragStart(e, idx) {
    this.draggedTimerIdx = idx;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(idx));
    e.currentTarget.style.opacity = '0.4';
  },

  onTimerDragOver(e, idx) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const el = e.currentTarget;
    if (this.draggedTimerIdx !== null && this.draggedTimerIdx !== idx) {
      el.style.borderTop = idx < this.draggedTimerIdx ? '2px solid #38bdf8' : '';
      el.style.borderBottom = idx > this.draggedTimerIdx ? '2px solid #38bdf8' : '';
    }
  },

  onTimerDragLeave(e) {
    e.currentTarget.style.borderTop = '';
    e.currentTarget.style.borderBottom = '';
  },

  onTimerDrop(e, targetIdx) {
    e.preventDefault();
    e.currentTarget.style.borderTop = '';
    e.currentTarget.style.borderBottom = '';
    if (this.draggedTimerIdx === null || this.draggedTimerIdx === targetIdx) return;

    const [moved] = this.agendaList.splice(this.draggedTimerIdx, 1);
    this.agendaList.splice(targetIdx, 0, moved);

    if (this.activeAgendaIndex === this.draggedTimerIdx) {
      this.activeAgendaIndex = targetIdx;
    } else if (this.draggedTimerIdx < this.activeAgendaIndex && targetIdx >= this.activeAgendaIndex) {
      this.activeAgendaIndex--;
    } else if (this.draggedTimerIdx > this.activeAgendaIndex && targetIdx <= this.activeAgendaIndex) {
      this.activeAgendaIndex++;
    }

    this.draggedTimerIdx = null;
    this.broadcastTimerState();
    Toast.show(`Timer #${targetIdx + 1} "${moved.title}" dipindahkan`, 'info');
    App.render();
  },

  onTimerDragEnd(e) {
    this.draggedTimerIdx = null;
    document.querySelectorAll('.stagetimer-draggable-timer').forEach(el => {
      el.style.opacity = '1';
      el.style.borderTop = '';
      el.style.borderBottom = '';
    });
  },

  onMessageDragStart(e, idx) {
    this.draggedMessageIdx = idx;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(idx));
    e.currentTarget.style.opacity = '0.4';
  },

  onMessageDragOver(e, idx) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const el = e.currentTarget;
    if (this.draggedMessageIdx !== null && this.draggedMessageIdx !== idx) {
      el.style.borderTop = idx < this.draggedMessageIdx ? '2px solid #38bdf8' : '';
      el.style.borderBottom = idx > this.draggedMessageIdx ? '2px solid #38bdf8' : '';
    }
  },

  onMessageDragLeave(e) {
    e.currentTarget.style.borderTop = '';
    e.currentTarget.style.borderBottom = '';
  },

  onMessageDrop(e, targetIdx) {
    e.preventDefault();
    e.currentTarget.style.borderTop = '';
    e.currentTarget.style.borderBottom = '';
    if (this.draggedMessageIdx === null || this.draggedMessageIdx === targetIdx) return;

    const [moved] = this.messagesList.splice(this.draggedMessageIdx, 1);
    this.messagesList.splice(targetIdx, 0, moved);

    this.draggedMessageIdx = null;
    this.broadcastTimerState();
    Toast.show(`Pesan #${targetIdx + 1} dipindahkan`, 'info');
    App.render();
  },

  onMessageDragEnd(e) {
    this.draggedMessageIdx = null;
    document.querySelectorAll('.stagetimer-draggable-message').forEach(el => {
      el.style.opacity = '1';
      el.style.borderTop = '';
      el.style.borderBottom = '';
    });
  },

  // ── MESSAGE FORMATTING (COLOR, BOLD, SIZE) ─────────────────────────
  setMessageColor(idx, color) {
    const msg = this.messagesList[idx];
    if (!msg) return;
    msg.color = color;
    msg.style = color === 'red' ? 'danger' : (color === 'green' ? 'info' : (color === 'amber' ? 'amber' : 'info'));
    if (msg.visible) {
      this.flashMessage.color = color;
      this.flashMessage.style = msg.style;
    }
    this.broadcastTimerState();
    Toast.show(`Warna pesan #${idx + 1} diatur ke ${color}`, 'info');
    App.render();
  },

  toggleMessageBold(idx) {
    const msg = this.messagesList[idx];
    if (!msg) return;
    msg.bold = !msg.bold;
    if (msg.visible) {
      this.flashMessage.bold = msg.bold;
    }
    this.broadcastTimerState();
    Toast.show(`Pesan #${idx + 1} teks: ${msg.bold ? 'TEBAL (Bold)' : 'Normal'}`, 'info');
    App.render();
  },

  toggleMessageSize(idx) {
    const msg = this.messagesList[idx];
    if (!msg) return;
    const current = msg.size || 'normal';
    const next = current === 'normal' ? 'large' : (current === 'large' ? 'uppercase' : 'normal');
    msg.size = next;
    if (next === 'uppercase') {
      msg.text = msg.text.toUpperCase();
    }
    if (msg.visible) {
      this.flashMessage.size = next;
      this.flashMessage.text = msg.text;
    }
    this.broadcastTimerState();
    Toast.show(`Ukuran teks pesan #${idx + 1}: ${next.toUpperCase()}`, 'info');
    App.render();
  },

  toggleMessageCase(idx) {
    const msg = this.messagesList[idx];
    if (!msg) return;
    msg.size = msg.size === 'uppercase' ? 'normal' : 'uppercase';
    if (msg.size === 'uppercase') {
      msg.text = (msg.text || '').toUpperCase();
    } else {
      msg.text = (msg.text || '').toLowerCase();
    }
    if (msg.visible) {
      this.flashMessage.text = msg.text;
      this.flashMessage.size = msg.size;
    }
    this.broadcastTimerState();
    Toast.show(`Format huruf pesan #${idx + 1}: ${msg.size === 'uppercase' ? 'HURUF BESAR' : 'Normal'}`, 'info');
    App.render();
  },

  exportMessagesCsv() {
    this.closeAllDropdowns();
    let csv = '\uFEFF"ID","Message","Color","Bold","Size","Visible"\n';
    this.messagesList.forEach((m, idx) => {
      csv += `"${m.id || 'MSG-' + (idx+1)}","${(m.text || '').replace(/"/g, '""')}","${m.color || 'default'}","${m.bold ? 'true' : 'false'}","${m.size || 'normal'}","${m.visible ? 'true' : 'false'}"\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stagetimer_messages_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    Toast.show('Daftar pesan berhasil diexport ke CSV!', 'success');
  },

  // ── BILLING / LICENSE MODAL ──
  openBillingModal() {
    this.closeAllDropdowns();
    const existing = document.getElementById('stagetimer-billing-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'stagetimer-billing-modal';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:100000; background:rgba(0,0,0,0.75); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:16px; box-sizing:border-box; font-family:var(--font-sans);';

    overlay.innerHTML = `
      <div style="background:#161922; border:1px solid #282c3d; border-radius:12px; width:560px; max-width:96vw; box-shadow:0 24px 60px rgba(0,0,0,0.85); overflow:hidden; display:flex; flex-direction:column; color:#ffffff;">
        <div style="display:flex; justify-content:space-between; align-items:center; padding:14px 20px; border-bottom:1px solid #1e2332;">
          <div style="display:flex; align-items:center; gap:8px; font-size:14px; font-weight:800;">
            <span class="material-symbols-outlined" style="font-size:18px; color:#38bdf8;">credit_card</span>
            <span>Billing &amp; Subscription</span>
          </div>
          <button onclick="document.getElementById('stagetimer-billing-modal').remove()" style="background:none; border:none; color:#64748b; font-size:16px; cursor:pointer; padding:4px;">✕</button>
        </div>

        <div style="padding:20px; display:flex; flex-direction:column; gap:16px; max-height:75vh; overflow-y:auto;">
          <div style="background:#0f172a; border:1px solid #1e3a8a; border-radius:8px; padding:14px 16px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:11px; color:#38bdf8; font-weight:800; text-transform:uppercase; letter-spacing:0.05em;">Current Plan</div>
              <div style="font-size:18px; font-weight:900; color:#ffffff; margin-top:2px;">Pro Plan (Unlimited)</div>
              <div style="font-size:11px; color:#94a3b8; margin-top:2px;">Team ID: <code style="font-family:var(--font-mono); color:#38bdf8;">b4kep6hryh1tDUZw1TSF</code></div>
            </div>
            <span style="background:#059669; color:#ffffff; font-size:11px; font-weight:800; padding:4px 10px; border-radius:20px;">ACTIVE</span>
          </div>

          <div style="background:#090a0e; border:1px solid #1e2332; border-radius:8px; padding:12px 16px; display:flex; flex-direction:column; gap:8px; font-size:12px;">
            <div style="color:#e2e8f0; font-weight:700; border-bottom:1px solid #1e2332; padding-bottom:6px;">Features Included:</div>
            <div style="display:flex; align-items:center; gap:8px; color:#cbd5e1;"><span style="color:#10b981;">✓</span> Unlimited Timers &amp; Sequences</div>
            <div style="display:flex; align-items:center; gap:8px; color:#cbd5e1;"><span style="color:#10b981;">✓</span> Unlimited Prompter Messages with Rich Formatting</div>
            <div style="display:flex; align-items:center; gap:8px; color:#cbd5e1;"><span style="color:#10b981;">✓</span> Full Stagetimer API v1 Access (Companion &amp; vMix Ready)</div>
            <div style="display:flex; align-items:center; gap:8px; color:#cbd5e1;"><span style="color:#10b981;">✓</span> Up to 10 Concurrent Live Connections with Telemetry</div>
            <div style="display:flex; align-items:center; gap:8px; color:#cbd5e1;"><span style="color:#10b981;">✓</span> Excel (.xlsx) &amp; CSV Import / Export</div>
          </div>
        </div>

        <div style="display:flex; justify-content:flex-end; padding:12px 20px; border-top:1px solid #1e2332; background:#0f1118;">
          <button onclick="document.getElementById('stagetimer-billing-modal').remove()" class="btn btn-secondary btn-sm">Tutup</button>
        </div>
      </div>
    `;
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  },

  openLogsModal() {
    this.closeAllDropdowns();
    const existing = document.getElementById('stagetimer-logs-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'stagetimer-logs-modal';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:100000; background:rgba(0,0,0,0.75); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:16px; box-sizing:border-box; font-family:var(--font-sans);';

    overlay.innerHTML = `
      <div style="background:#161922; border:1px solid #282c3d; border-radius:12px; width:680px; max-width:96vw; box-shadow:0 24px 60px rgba(0,0,0,0.85); overflow:hidden; display:flex; flex-direction:column; color:#ffffff;">
        
        <!-- Header (Screenshot 2) -->
        <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 18px; border-bottom:1px solid #1e2332;">
          <div style="display:flex; align-items:center; gap:8px; font-size:14px; font-weight:800;">
            <span style="font-family:var(--font-mono); font-size:13px; color:#94a3b8; font-weight:800;">&gt;_</span>
            <span>Logs</span>
          </div>
          <button onclick="document.getElementById('stagetimer-logs-modal').remove()" style="background:none; border:none; color:#64748b; font-size:16px; cursor:pointer; padding:4px;">✕</button>
        </div>

        <!-- Subheader Actions (Screenshot 2) -->
        <div style="display:flex; justify-content:center; gap:10px; padding:10px 18px; border-bottom:1px solid #1e2332; background:#12141c;">
          <button onclick="StageTimerView.loadMoreLogs()" class="btn btn-secondary btn-sm" style="background:#1c202d; border:1px solid #282c3d; color:#cbd5e1; font-size:11px; padding:4px 12px;">Load more ...</button>
          <button onclick="StageTimerView.exportLogsAsFile()" class="btn btn-secondary btn-sm" style="background:#1c202d; border:1px solid #282c3d; color:#cbd5e1; font-size:11px; padding:4px 12px;">Export as file</button>
        </div>

        <!-- Monospace Logs Terminal -->
        <div id="st-logs-terminal" style="padding:14px 18px; font-family:var(--font-mono); font-size:11px; background:#090a0e; max-height:360px; overflow-y:auto; line-height:1.75; color:#cbd5e1;">
          <div><span style="color:#10b981;">${new Date().toLocaleTimeString()}</span> <span style="color:#fbbf24;">System</span> <span style="color:#38bdf8;">Stage Timer Initialized</span> (Room: <span style="color:#ffffff;">${this.roomTitle || this.roomId || 'Room 1'}</span>)</div>
          <div><span style="color:#10b981;">${new Date().toLocaleTimeString()}</span> <span style="color:#10b981;">WebSocket Engine</span> <span style="color:#ffffff;">Session live & ready</span></div>
        </div>

        <!-- Terminal Footer -->
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 18px; border-top:1px solid #10b981; background:#070a0e; font-family:var(--font-mono); font-size:11px;">
          <div><span style="color:#10b981;">${new Date().toLocaleTimeString()}</span> <span style="color:#fbbf24; font-weight:800;">Controller Operator</span> active</div>
          <div style="color:#64748b;">${new Date().toLocaleDateString()}</div>
        </div>
      </div>
    `;
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  },

  exportLogsAsFile() {
    const text = `[${new Date().toISOString()}] System Initialized - Room: ${this.roomTitle || this.roomId || 'Room 1'}\n[${new Date().toISOString()}] Stage Timer Ready\n`;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stagetimer_logs_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    Toast.show('Log file berhasil diunduh', 'success');
  },

  openShortcutsModal() {
    this.closeAllDropdowns();
    const existing = document.getElementById('stagetimer-shortcuts-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'stagetimer-shortcuts-modal';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:100000; background:rgba(0,0,0,0.75); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:16px; box-sizing:border-box; font-family:var(--font-sans);';

    overlay.innerHTML = `
      <div style="background:#161922; border:1px solid #282c3d; border-radius:12px; width:520px; max-width:96vw; box-shadow:0 24px 60px rgba(0,0,0,0.85); overflow:hidden; display:flex; flex-direction:column; color:#ffffff;">
        
        <!-- Header (Screenshot 3) -->
        <div style="display:flex; justify-content:space-between; align-items:center; padding:14px 20px; border-bottom:1px solid #1e2332;">
          <div style="display:flex; align-items:center; gap:8px; font-size:14px; font-weight:800;">
            <span class="material-symbols-outlined" style="font-size:18px; color:#94a3b8;">keyboard</span>
            <span>Keyboard Shortcuts</span>
          </div>
          <button onclick="document.getElementById('stagetimer-shortcuts-modal').remove()" style="background:none; border:none; color:#64748b; font-size:16px; cursor:pointer; padding:4px;">✕</button>
        </div>

        <div style="padding:20px; display:flex; flex-direction:column; gap:20px; max-height:75vh; overflow-y:auto; font-size:12px;">
          
          <!-- SECTION 1: TIMER CONTROL (Screenshot 3) -->
          <div style="display:flex; flex-direction:column; gap:10px;">
            <div style="font-size:11px; font-weight:800; color:#64748b; letter-spacing:0.06em; text-transform:uppercase;">TIMER CONTROL</div>
            
            <div style="display:grid; grid-template-columns: 80px 1fr; align-items:center; gap:12px;">
              <span style="font-family:var(--font-mono); background:#202433; color:#fff; border-radius:4px; padding:3px 8px; text-align:center; font-weight:700;">←</span>
              <span style="color:#cbd5e1;">Reset the current timer if running, or select the previous timer.</span>
            </div>

            <div style="display:grid; grid-template-columns: 80px 1fr; align-items:center; gap:12px;">
              <span style="font-family:var(--font-mono); background:#202433; color:#fff; border-radius:4px; padding:3px 8px; text-align:center; font-weight:700;">→</span>
              <span style="color:#cbd5e1;">Select the next timer in sequence.</span>
            </div>

            <div style="display:grid; grid-template-columns: 80px 1fr; align-items:center; gap:12px;">
              <span style="font-family:var(--font-mono); background:#202433; color:#fff; border-radius:4px; padding:3px 8px; text-align:center; font-weight:700;">Space</span>
              <span style="color:#cbd5e1;">Toggle start/stop of the current timer.</span>
            </div>

            <div style="display:grid; grid-template-columns: 80px 1fr; align-items:center; gap:12px;">
              <span style="font-family:var(--font-mono); background:#202433; color:#fff; border-radius:4px; padding:3px 8px; text-align:center; font-weight:700;">B</span>
              <span style="color:#cbd5e1;">Toggle blackout mode on all live connections.</span>
            </div>

            <div style="display:grid; grid-template-columns: 80px 1fr; align-items:center; gap:12px;">
              <span style="font-family:var(--font-mono); background:#202433; color:#fff; border-radius:4px; padding:3px 8px; text-align:center; font-weight:700;">O</span>
              <span style="color:#cbd5e1;">Toggle the on-air indicator.</span>
            </div>

            <div style="display:grid; grid-template-columns: 80px 1fr; align-items:center; gap:12px;">
              <span style="font-family:var(--font-mono); background:#202433; color:#fff; border-radius:4px; padding:3px 8px; text-align:center; font-weight:700;">F</span>
              <span style="color:#cbd5e1;">Flash the screen three times (to grab attention).</span>
            </div>
          </div>

          <!-- SECTION 2: SELECT MODE (Screenshot 3) -->
          <div style="display:flex; flex-direction:column; gap:10px;">
            <div style="font-size:11px; font-weight:800; color:#64748b; letter-spacing:0.06em; text-transform:uppercase;">SELECT MODE</div>

            <div style="display:grid; grid-template-columns: 80px 1fr; align-items:center; gap:12px;">
              <span style="font-family:var(--font-mono); background:#202433; color:#fff; border-radius:4px; padding:3px 8px; text-align:center; font-weight:700;">Ctrl A</span>
              <span style="color:#cbd5e1;">Select all / deselect all items.</span>
            </div>

            <div style="display:grid; grid-template-columns: 80px 1fr; align-items:center; gap:12px;">
              <span style="font-family:var(--font-mono); background:#202433; color:#fff; border-radius:4px; padding:3px 8px; text-align:center; font-weight:700;">Esc</span>
              <span style="color:#cbd5e1;">Exit select mode.</span>
            </div>

            <div style="display:grid; grid-template-columns: 80px 1fr; align-items:center; gap:12px;">
              <span style="font-family:var(--font-mono); background:#202433; color:#fff; border-radius:4px; padding:3px 8px; text-align:center; font-weight:700;">Backspace</span>
              <span style="color:#cbd5e1;">Delete selected items.</span>
            </div>

            <div style="display:grid; grid-template-columns: 80px 1fr; align-items:center; gap:12px;">
              <span style="font-family:var(--font-mono); background:#202433; color:#fff; border-radius:4px; padding:3px 8px; text-align:center; font-weight:700;">Ctrl D</span>
              <span style="color:#cbd5e1;">Duplicate selected items.</span>
            </div>

            <div style="display:grid; grid-template-columns: 80px 1fr; align-items:center; gap:12px;">
              <span style="font-family:var(--font-mono); background:#202433; color:#fff; border-radius:4px; padding:3px 8px; text-align:center; font-weight:700;">Ctrl L</span>
              <span style="color:#cbd5e1;">Link selected timers.</span>
            </div>

            <div style="display:grid; grid-template-columns: 80px 1fr; align-items:center; gap:12px;">
              <span style="font-family:var(--font-mono); background:#202433; color:#fff; border-radius:4px; padding:3px 8px; text-align:center; font-weight:700;">Ctrl U</span>
              <span style="color:#cbd5e1;">Unlink selected timers.</span>
            </div>
          </div>

          <div style="font-size:11px; color:#64748b; border-top:1px solid #1e2332; padding-top:12px;">
            Studio OS Broadcast Suite · Stage Timer Engine
          </div>

        </div>

        <div style="display:flex; justify-content:flex-end; padding:10px 20px; border-top:1px solid #1e2332; background:#0f1118;">
          <button onclick="document.getElementById('stagetimer-shortcuts-modal').remove()" class="btn btn-secondary btn-sm">Tutup</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
  },

  injectTimerCardCSS() {
    if (document.getElementById('st-timer-card-style')) return;
    const style = document.createElement('style');
    style.id = 'st-timer-card-style';
    style.textContent = `
      .st-timer-hover-label {
        opacity: 0;
        transition: opacity 0.15s ease;
        pointer-events: none;
      }
      .st-timer-card:hover .st-timer-hover-label {
        opacity: 1 !important;
        pointer-events: auto;
      }
      /* Treat material-symbols spans with the class correctly */
      span.st-timer-hover-label.material-symbols-outlined {
        display: inline-flex;
        align-items: center;
      }
      /* Input fields marked as hover-label: they stay at 0 height implicitly; use opacity */
      input.st-timer-hover-label {
        height: auto;
        pointer-events: none;
      }
      .st-timer-card:hover input.st-timer-hover-label {
        pointer-events: auto;
      }
      /* Smooth height on hover for the card */
      .st-timer-card {
        transition: background 0.15s ease, border-color 0.15s ease;
      }
      /* Message Input Placeholder Ghost Styling */
      #st-messages-container input::placeholder,
      .stagetimer-draggable-message input::placeholder {
        color: #64748b !important;
        opacity: 0.55 !important;
        font-style: italic;
        font-weight: 500;
      }
      #st-messages-container input:focus::placeholder,
      .stagetimer-draggable-message input:focus::placeholder {
        opacity: 0.25 !important;
      }
    `;
    document.head.appendChild(style);
  },

  openAddTimeModal(idx) {
    const ag = this.agendaList[idx];
    if (!ag) return;
    document.getElementById('st-addtime-modal')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'st-addtime-modal';
    overlay.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.6); z-index:1000001; display:flex; align-items:center; justify-content:center;';
    const durFormatted = this.formatTime(ag.durationSec || 0);
    overlay.innerHTML = `
      <div style="background:#1a1e2b; border:1px solid #2d3748; border-radius:10px; width:400px; max-width:95vw; box-shadow:0 20px 60px rgba(0,0,0,0.7); overflow:hidden;">
        <!-- Header Info Bar -->
        <div style="background:#111420; padding:12px 20px; border-bottom:1px solid #2d3748; display:flex; align-items:center; gap:20px;">
          <div style="display:flex; flex-direction:column; gap:2px;">
            <span style="font-size:10px; color:#64748b; font-family:var(--font-mono); text-transform:uppercase; letter-spacing:0.05em;">Start</span>
            <span style="font-size:13px; color:#94a3b8; font-family:var(--font-mono); font-weight:600;">Manual</span>
          </div>
          <div style="display:flex; flex-direction:column; gap:2px;">
            <span style="font-size:10px; color:#64748b; font-family:var(--font-mono); text-transform:uppercase; letter-spacing:0.05em;">Duration</span>
            <span style="font-size:16px; color:#ffffff; font-family:var(--font-mono); font-weight:900;">${durFormatted}</span>
          </div>
          <div style="flex:1; display:flex; justify-content:flex-end;">
            <span style="font-size:14px; font-weight:800; color:#e2e8f0; text-transform:uppercase; letter-spacing:0.02em;">${(ag.title || '').substring(0, 18)}${ag.title?.length > 18 ? '…' : ''}</span>
          </div>
        </div>
        <!-- Underline tab: Add time -->
        <div style="padding:0 20px; border-bottom:1px solid #2d3748;">
          <div style="display:inline-block; padding:12px 0 10px; font-size:13px; font-weight:700; color:#22c55e; border-bottom:2px solid #22c55e; cursor:pointer;">Add time</div>
        </div>
        <!-- Body -->
        <div style="padding:20px;">
          <!-- Trigger Mode Selector -->
          <div style="position:relative; margin-bottom:18px;">
            <select id="addtime-mode" onchange="StageTimerView._onAddTimeModeChange()" style="width:100%; background:#111420; border:1px solid #334155; border-radius:6px; padding:10px 14px; color:#e2e8f0; font-size:13px; font-weight:600; appearance:none; cursor:pointer; outline:none;">
              <option value="manual" selected>Manual</option>
              <option value="scheduled">Scheduled</option>
            </select>
            <span style="position:absolute; right:12px; top:50%; transform:translateY(-50%); pointer-events:none; color:#64748b;">▾</span>
          </div>
          <!-- Time (optional) -->
          <div id="addtime-time-row" style="display:flex; align-items:center; margin-bottom:14px; gap:12px;">
            <div style="min-width:80px;">
              <span style="font-size:12px; font-weight:700; color:#94a3b8;">Time</span>
              <span style="font-size:11px; color:#475569; cursor:help; margin-left:3px;" title="Waktu mulai opsional">ⓘ</span>
            </div>
            <div style="flex:1; position:relative;">
              <input id="addtime-time-input" type="time" style="width:100%; background:#111420; border:1px solid #334155; border-radius:6px; padding:9px 36px 9px 12px; color:#64748b; font-size:13px; box-sizing:border-box; outline:none;" placeholder="Select time (optional)">
              <span style="position:absolute; right:10px; top:50%; transform:translateY(-50%); pointer-events:none; color:#475569; font-size:14px;">🕐</span>
            </div>
          </div>
          <!-- Date (optional) -->
          <div id="addtime-date-row" style="display:flex; align-items:center; margin-bottom:18px; gap:12px;">
            <div style="min-width:80px;">
              <span style="font-size:12px; font-weight:700; color:#94a3b8;">Date</span>
              <span style="font-size:11px; color:#475569; cursor:help; margin-left:3px;" title="Tanggal mulai opsional">ⓘ</span>
            </div>
            <div style="flex:1; position:relative;">
              <input id="addtime-date-input" type="date" style="width:100%; background:#111420; border:1px solid #334155; border-radius:6px; padding:9px 36px 9px 12px; color:#64748b; font-size:13px; box-sizing:border-box; outline:none;">
              <span style="position:absolute; right:10px; top:50%; transform:translateY(-50%); pointer-events:none; color:#475569; font-size:16px;">📅</span>
            </div>
          </div>
          <!-- Status text -->
          <div id="addtime-status" style="font-size:12px; color:#64748b; font-style:italic; margin-bottom:20px;">No start time given. Triggered manually.</div>
          <!-- Buttons -->
          <div style="display:flex; justify-content:flex-end; gap:10px;">
            <button onclick="document.getElementById('st-addtime-modal').remove()" style="background:transparent; border:1px solid #334155; color:#94a3b8; padding:9px 22px; border-radius:6px; font-size:13px; font-weight:700; cursor:pointer;">Cancel</button>
            <button onclick="StageTimerView.saveAddTime(${idx})" style="background:transparent; border:1px solid #22c55e; color:#22c55e; padding:9px 22px; border-radius:6px; font-size:13px; font-weight:700; cursor:pointer;"
              onmouseover="this.style.background='#166534'; this.style.color='#ffffff';"
              onmouseout="this.style.background='transparent'; this.style.color='#22c55e';">Save</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  },

  _onAddTimeModeChange() {
    const mode = document.getElementById('addtime-mode')?.value;
    const statusEl = document.getElementById('addtime-status');
    const timeInput = document.getElementById('addtime-time-input');
    const dateInput = document.getElementById('addtime-date-input');
    if (!statusEl) return;
    if (mode === 'manual') {
      if (timeInput) timeInput.value = '';
      if (dateInput) dateInput.value = '';
      statusEl.textContent = 'No start time given. Triggered manually.';
    } else {
      statusEl.textContent = 'Will start automatically at the set date and time.';
    }
  },

  saveAddTime(idx) {
    const ag = this.agendaList[idx];
    if (!ag) return;
    const mode = document.getElementById('addtime-mode')?.value;
    const timeVal = document.getElementById('addtime-time-input')?.value;
    const dateVal = document.getElementById('addtime-date-input')?.value;
    if (mode === 'scheduled' && timeVal) {
      const note = `Scheduled: ${dateVal ? dateVal + ' ' : ''}${timeVal}`;
      ag.startNote = note;
      Toast.show(`Timer #${idx + 1} dijadwalkan mulai ${note}`, 'success');
    } else {
      ag.startNote = null;
      Toast.show(`Timer #${idx + 1} akan dimulai secara manual`, 'info');
    }
    document.getElementById('st-addtime-modal')?.remove();
    this.broadcastTimerState();
    App.render();
  },

  _shortcutsBound: false,
  bindKeyboardShortcuts() {
    if (this._shortcutsBound) return;
    this._shortcutsBound = true;
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (typeof AppState !== 'undefined' && AppState.currentView !== 'stagetimer') return;

      if (e.code === 'Space') {
        e.preventDefault();
        StageTimerView.togglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        StageTimerView.nextAgenda();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        StageTimerView.prevAgenda();
      } else if (e.key === 'b' || e.key === 'B') {
        StageTimerView.toggleBlackout();
      } else if (e.key === 'f' || e.key === 'F') {
        StageTimerView.triggerVisualFlash();
      } else if (e.key === 'o' || e.key === 'O') {
        StageTimerView.togglePlay();
      }
    });
  },

  openApiDocs() {
    this.closeAllDropdowns();
    const baseUrl = window.location.origin + '/api/v1/';
    const roomId = this.roomId || 'ROOM-1';
    const apiKey = this.apiKey || ('sec_' + roomId + '_key');
    window.open(`/docs/api-v1/?room_id=${encodeURIComponent(roomId)}&api_key=${encodeURIComponent(apiKey)}&base_url=${encodeURIComponent(baseUrl)}`, '_blank');
  },

  openControllerDocs() {
    this.closeAllDropdowns();
    window.open('/docs/controller/', '_blank');
  },

  // =========================================================================
  // STAGETIMER PROJECT & ROOMS DASHBOARD (Pusat Berkas & Manajemen Proyek)
  // =========================================================================
  getRooms() {
    try {
      const stored = localStorage.getItem('mose_stagetimer_rooms_v2');
      if (stored) {
        let parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          // Purge any legacy dummy rooms
          const cleaned = parsed.filter(r => {
            if (!r || !r.id) return false;
            const id = String(r.id).toUpperCase(); if (id === '4RXTFZRH' || id === 'TECH-2026' || id === 'PRESS-CONF') return false;
            const t = (r.title || '').toLowerCase();
            if (t.includes('pra todays') || t.includes('ppkpt') || t.includes('global tech summit') || t.includes('media press conference')) return false;
            return true;
          });
          if (cleaned.length !== parsed.length) {
            localStorage.setItem('mose_stagetimer_rooms_v2', JSON.stringify(cleaned));
          }
          return cleaned;
        }
      }
    } catch(e) {}

    return [];
  },

  saveRooms(rooms) {
    try {
      localStorage.setItem('mose_stagetimer_rooms_v2', JSON.stringify(rooms));
    } catch(e) {}
  },

  openDashboard() {
    this.activeView = 'dashboard';
    if (window.AppState) {
      window.AppState.currentView = 'stagetimer';
    }
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '/#/stagetimer?mode=dashboard');
    }
    if (window.App && typeof window.App.render === 'function') {
      window.App.render();
    }
  },

  loadRoom(roomId) {
    const rooms = this.getRooms();
    const room = rooms.find(r => r.id === roomId);
    if (room) {
      this.roomId = room.id;
      this.roomTitle = room.title;
      this.agendaList = (Array.isArray(room.agendaList) && room.agendaList.length > 0)
        ? JSON.parse(JSON.stringify(room.agendaList))
        : [];
      this.messagesList = JSON.parse(JSON.stringify(room.messagesList || []));
      this.roomSettings = room.settings || this.roomSettings;
      this.activeAgendaIndex = 0;
      this.remainingSeconds = (this.agendaList[0] && this.agendaList[0].durationSec) || 0;
      this.totalSeconds = this.remainingSeconds;
    } else {
      this.roomId = roomId || 'ROOM-1';
      this.roomTitle = 'Room 1';
      this.agendaList = [];
      this.messagesList = [];
      this.activeAgendaIndex = 0;
      this.remainingSeconds = 0;
      this.totalSeconds = 0;
    }
  },

  openRoom(roomId) {
    this.loadRoom(roomId);
    this.activeView = 'cockpit';
    if (window.AppState) {
      window.AppState.currentView = 'stagetimer';
    }
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '/#/stagetimer?room_id=' + this.roomId);
    }
    if (window.App && typeof window.App.render === 'function') {
      window.App.render();
    }
    if (window.Toast) {
      Toast.show(`Membuka Controller Room: ${this.roomTitle}`, 'success', 3000);
    }
  },

  setDashboardFilter(f) {
    this.dashboardFilter = f;
    App.render();
  },

  setDashboardSearch(q) {
    this.dashboardSearch = q;
    App.render();
  },

  openRoomLinks(roomId) {
    this.loadRoom(roomId);
    this.openShareLinksModal();
  },

  openCreateRoomModal() {
    const existing = document.getElementById('st-create-room-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'st-create-room-modal';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:10000; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,0.8); backdrop-filter:blur(6px); padding:20px; box-sizing:border-box;';

    const defaultRandomId = 'ROOM-' + Math.random().toString(36).substring(2, 7).toUpperCase();

    overlay.innerHTML = `
      <div style="background:#12151e; border-radius:12px; max-width:560px; width:100%; box-shadow:0 24px 80px rgba(0,0,0,0.9); border:1px solid #282c3d; color:#ffffff; font-family:var(--font-sans); overflow:hidden;">
        <!-- Header -->
        <div style="display:flex; justify-content:space-between; align-items:center; padding:18px 24px; border-bottom:1px solid #1f2433; background:#0e1017;">
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:36px; height:36px; border-radius:8px; background:rgba(236,72,153,0.15); border:1px solid rgba(236,72,153,0.4); display:flex; align-items:center; justify-content:center; color:#ec4899;">
              <span class="material-symbols-outlined" style="font-size:22px;">add_to_photos</span>
            </div>
            <div>
              <div style="font-size:16px; font-weight:800; color:#ffffff;">Buat Proyek / Room Stagetimer</div>
              <div style="font-size:11px; color:#94a3b8;">Tambahkan room baru ke berkas tersimpan</div>
            </div>
          </div>
          <button style="background:none; border:none; color:#888; cursor:pointer;" onclick="document.getElementById('st-create-room-modal').remove()">
            <span class="material-symbols-outlined" style="font-size:22px;">close</span>
          </button>
        </div>

        <!-- Form Body -->
        <form id="cr-room-form" onsubmit="StageTimerView.submitCreateRoom(event)" style="padding:22px 24px; display:flex; flex-direction:column; gap:16px;">
          <div>
            <label style="display:block; font-size:12px; font-weight:700; color:#cbd5e1; margin-bottom:6px;">Nama Proyek / Acara</label>
            <input type="text" id="cr-room-title" placeholder="Contoh: Workshop Produksi Siaran Live 2026" style="width:100%; background:#181b26; border:1px solid #282c3d; border-radius:7px; padding:9px 12px; color:#ffffff; font-size:13px; box-sizing:border-box; outline:none;" onfocus="this.style.borderColor='#38bdf8'" onblur="this.style.borderColor='#282c3d'">
          </div>

          <div>
            <label style="display:block; font-size:12px; font-weight:700; color:#cbd5e1; margin-bottom:6px;">Deskripsi Singkat (Opsional)</label>
            <input type="text" id="cr-room-desc" placeholder="Rundown sesi pembukaan, narasumber utama, dan tanya jawab" style="width:100%; background:#181b26; border:1px solid #282c3d; border-radius:7px; padding:9px 12px; color:#ffffff; font-size:13px; box-sizing:border-box; outline:none;" onfocus="this.style.borderColor='#38bdf8'" onblur="this.style.borderColor='#282c3d'">
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
            <div>
              <label style="display:block; font-size:12px; font-weight:700; color:#cbd5e1; margin-bottom:6px;">Pilihan Template Rundown</label>
              <select id="cr-room-template" style="width:100%; background:#181b26; border:1px solid #282c3d; border-radius:7px; padding:9px 10px; color:#ffffff; font-size:12.5px; box-sizing:border-box; outline:none;">
                <option value="talkshow">Standar Talkshow (3 Sesi: 10m, 30m, 20m)</option>
                <option value="seminar">Seminar Umum (3 Sesi: 15m, 45m, 10m)</option>
                <option value="press">Press Conference (3 Sesi: 5m, 25m, 30m)</option>
                <option value="blank">Kosong (Blank Slate)</option>
              </select>
            </div>
            <div>
              <label style="display:block; font-size:12px; font-weight:700; color:#cbd5e1; margin-bottom:6px;">Zona Waktu</label>
              <select id="cr-room-tz" style="width:100%; background:#181b26; border:1px solid #282c3d; border-radius:7px; padding:9px 10px; color:#ffffff; font-size:12.5px; box-sizing:border-box; outline:none;">
                <option value="Asia/Jakarta">WIB (Asia/Jakarta)</option>
                <option value="Asia/Makassar">WITA (Asia/Makassar)</option>
                <option value="Asia/Jayapura">WIT (Asia/Jayapura)</option>
                <option value="UTC">UTC Standard</option>
              </select>
            </div>
          </div>

          <div>
            <label style="display:block; font-size:12px; font-weight:700; color:#cbd5e1; margin-bottom:6px;">Custom Room ID</label>
            <input type="text" id="cr-room-id" value="${defaultRandomId}" style="width:100%; background:#181b26; border:1px solid #282c3d; border-radius:7px; padding:9px 12px; color:#38bdf8; font-size:13px; font-family:var(--font-mono); font-weight:700; box-sizing:border-box; outline:none;" onfocus="this.style.borderColor='#38bdf8'" onblur="this.style.borderColor='#282c3d'">
            <div style="font-size:10.5px; color:#64748b; margin-top:4px;">ID unik untuk link viewer, speaker, dan integrasi API v1.</div>
          </div>

          <!-- Buttons -->
          <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:10px; border-top:1px solid #1f2433; padding-top:16px;">
            <button type="button" onclick="document.getElementById('st-create-room-modal').remove()" class="btn btn-secondary" style="background:#161922; border:1px solid #282c3d; color:#94a3b8; padding:8px 16px; font-weight:700; font-size:12px; border-radius:6px; cursor:pointer;">
              Batal
            </button>
            <button type="button" onclick="StageTimerView.submitCreateRoom(event)" class="btn btn-primary" style="background:linear-gradient(135deg, #ec4899, #be185d); border:none; color:#ffffff; padding:8px 20px; font-weight:800; font-size:12.5px; border-radius:6px; cursor:pointer; box-shadow:0 4px 14px rgba(236,72,153,0.4);">
              Simpan & Buka Controller
            </button>
          </div>
        </form>
      </div>
    `;

    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  },

  submitCreateRoom(e) {
    if (e) e.preventDefault();
    const titleInput = document.getElementById('cr-room-title');
    const descInput = document.getElementById('cr-room-desc');
    const templateInput = document.getElementById('cr-room-template');
    const tzInput = document.getElementById('cr-room-tz');
    const idInput = document.getElementById('cr-room-id');

    const title = (titleInput && titleInput.value.trim()) || 'Proyek Stagetimer Baru';
    const desc = (descInput && descInput.value.trim()) || 'Berkas acara produksi siaran';
    const template = (templateInput && templateInput.value) || 'talkshow';
    const tz = (tzInput && tzInput.value) || 'Asia/Jakarta';
    const rawId = (idInput && idInput.value.trim().toUpperCase()) || ('ROOM-' + Math.random().toString(36).substring(2, 7).toUpperCase());
    const roomId = rawId.replace(/[^A-Z0-9_-]/g, '');

    let agenda = [];
    let messages = [];

    if (template === 'talkshow') {
      agenda = [
        { id: 'AG-1', title: 'Opening & Sambutan Host', speaker: 'Host / MC', durationSec: 600, cueTime: '10:00' },
        { id: 'AG-2', title: 'Pemaparan Materi Utama', speaker: 'Narasumber', durationSec: 1800, cueTime: '30:00' },
        { id: 'AG-3', title: 'Sesi Diskusi & Tanya Jawab', speaker: 'Panelis & Audiens', durationSec: 1200, cueTime: '20:00' }
      ];
      messages = [
        { id: 'MSG-1', text: 'STANDBY 1 MENIT', style: 'info', color: 'default', bold: false, size: 'normal', visible: true },
        { id: 'MSG-2', text: 'WAKTU TERSISA 5 MENIT', style: 'amber', color: 'amber', bold: true, size: 'normal', visible: false },
        { id: 'MSG-3', text: 'WAKTU HABIS', style: 'danger', color: 'red', bold: true, size: 'uppercase', visible: false }
      ];
    } else if (template === 'seminar') {
      agenda = [
        { id: 'AG-1', title: 'Registrasi & Opening MC', speaker: 'MC', durationSec: 900, cueTime: '15:00' },
        { id: 'AG-2', title: 'Keynote Seminar Presentation', speaker: 'Keynote Speaker', durationSec: 2700, cueTime: '45:00' },
        { id: 'AG-3', title: 'Closing & Photo Session', speaker: 'All Participants', durationSec: 600, cueTime: '10:00' }
      ];
      messages = [
        { id: 'MSG-1', text: 'WAKTU PEMAPARAN SELESAI', style: 'danger', color: 'red', bold: true, size: 'uppercase', visible: false }
      ];
    } else if (template === 'press') {
      agenda = [
        { id: 'AG-1', title: 'Press Briefing & Opening', speaker: 'PR Lead', durationSec: 300, cueTime: '05:00' },
        { id: 'AG-2', title: 'Product Launch Showcase', speaker: 'Product Lead', durationSec: 1500, cueTime: '25:00' },
        { id: 'AG-3', title: 'Media Q&A Session', speaker: 'All Leads', durationSec: 1800, cueTime: '30:00' }
      ];
      messages = [
        { id: 'MSG-1', text: 'TANYA JAWAB DIBUKA', style: 'info', color: 'default', bold: false, size: 'normal', visible: false }
      ];
    }

    const newRoom = {
      id: roomId,
      title: title,
      description: desc,
      status: 'READY',
      updatedAt: 'Baru saja',
      apiKey: 'sec_' + roomId + '_' + Math.random().toString(36).substring(2, 10),
      settings: {
        timezone: tz,
        countdownFormat: '41:30:59 (hhh:mm:ss)',
        overtimeBehavior: 'Continue counting past 0:00'
      },
      agendaList: agenda,
      messagesList: messages
    };

    const rooms = this.getRooms();
    rooms.unshift(newRoom);
    this.saveRooms(rooms);

    const modal = document.getElementById('st-create-room-modal');
    if (modal) modal.remove();

    Toast.show(`Proyek '${title}' berhasil dibuat!`, 'success', 3500);
    this.openRoom(roomId);
  },

  duplicateRoom(roomId) {
    const rooms = this.getRooms();
    const existing = rooms.find(r => r.id === roomId);
    if (!existing) return;

    const newId = 'ROOM-' + Math.random().toString(36).substring(2, 7).toUpperCase();
    const clone = JSON.parse(JSON.stringify(existing));
    clone.id = newId;
    clone.title = clone.title + ' (Salinan)';
    clone.status = 'READY';
    clone.updatedAt = 'Baru saja';
    clone.apiKey = 'sec_' + newId + '_' + Math.random().toString(36).substring(2, 10);

    rooms.unshift(clone);
    this.saveRooms(rooms);
    Toast.show(`Proyek berhasil diduplikasi sebagai ID: ${newId}`, 'success', 3000);
    App.render();
  },

  deleteRoom(roomId) {
    const rooms = this.getRooms();
    const room = rooms.find(r => r.id === roomId);
    if (!room) return;

    if (!confirm(`Hapus proyek room '${room.title}' (ID: ${room.id})? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }

    const updated = rooms.filter(r => r.id !== roomId);
    this.saveRooms(updated);
    Toast.show(`Proyek room '${room.title}' telah dihapus.`, 'info', 3000);
    App.render();
  },

  triggerExcelImport() {
    this.openExcelImportTemplateModal();
  },

  renderDashboard() {
    const rooms = this.getRooms();
    const filter = this.dashboardFilter || 'all';
    const query = (this.dashboardSearch || '').toLowerCase().trim();

    const filteredRooms = rooms.filter(r => {
      if (filter === 'on_air' && r.status !== 'ON AIR') return false;
      if (filter === 'ready' && r.status !== 'READY' && r.status !== 'STANDBY') return false;
      if (query) {
        const matchTitle = (r.title || '').toLowerCase().includes(query);
        const matchId = (r.id || '').toLowerCase().includes(query);
        const matchDesc = (r.description || '').toLowerCase().includes(query);
        return matchTitle || matchId || matchDesc;
      }
      return true;
    });

    const totalRooms = rooms.length;
    const onAirRooms = rooms.filter(r => r.status === 'ON AIR').length;
    const totalTimers = rooms.reduce((acc, r) => acc + (r.agendaList ? r.agendaList.length : 0), 0);

    return `
      <div style="background:#08090d; min-height:calc(100vh - 70px); color:#ffffff; font-family:var(--font-sans); padding:24px 30px; box-sizing:border-box;">
        
        <!-- DASHBOARD HERO / TOP BAR -->
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:24px; flex-wrap:wrap; gap:16px; border-bottom:1px solid #1a1d26; padding-bottom:20px;">
          <div>
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
              <span class="material-symbols-outlined" style="color:#ec4899; font-size:22px;">timer</span>
              <span style="font-family:var(--font-mono); font-size:11px; font-weight:700; color:#ec4899; letter-spacing:0.08em; text-transform:uppercase;">STAGETIMER PRO // PROJECT HUB</span>
            </div>
            <h1 style="font-family:var(--font-display); font-size:26px; font-weight:900; color:#ffffff; margin:0 0 6px 0; letter-spacing:0.02em;">
              Dashboard Stagetimer
            </h1>
            <p style="margin:0; font-size:13px; color:#94a3b8; max-width:650px; line-height:1.5;">
              Pusat manajemen berkas proyek, daftar room siaran tersimpan, dan konfigurasi master timer multi-layar (Viewer, Speaker, Moderator, OBS).
            </p>
          </div>

          <!-- Top Action Buttons -->
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <button onclick="StageTimerView.goToStudioDashboard()" class="btn btn-secondary" style="background:#161922; border:1px solid #334155; color:#ffffff; font-weight:700; font-size:13px; padding:10px 16px; border-radius:8px; display:flex; align-items:center; gap:6px; cursor:pointer;" title="Kembali ke Dashboard Utama Studio OS">
              <span class="material-symbols-outlined" style="font-size:18px; color:#38bdf8;">arrow_back</span>
              <span>← Studio OS</span>
            </button>
            <button onclick="StageTimerView.openRoom(StageTimerView.roomId || 'ROOM-1')" class="btn btn-secondary" style="background:#161922; border:1px solid #38bdf8; color:#38bdf8; font-weight:700; font-size:13px; padding:10px 16px; border-radius:8px; display:flex; align-items:center; gap:6px; cursor:pointer;" title="Buka Controller Cockpit Room Aktif">
              <span class="material-symbols-outlined" style="font-size:18px; color:#38bdf8;">play_arrow</span>
              <span>Buka Controller Room</span>
            </button>
            <button onclick="StageTimerView.openCreateRoomModal()" class="btn btn-primary" style="background:linear-gradient(135deg, #ec4899, #be185d); border:none; color:#ffffff; font-weight:800; font-size:13px; padding:10px 18px; border-radius:8px; display:flex; align-items:center; gap:8px; box-shadow:0 4px 18px rgba(236,72,153,0.4); cursor:pointer;">
              <span class="material-symbols-outlined" style="font-size:18px;">add_circle</span>
              <span>+ Buat Proyek / Room Baru</span>
            </button>
            <button onclick="StageTimerView.triggerExcelImport()" class="btn btn-secondary" style="background:#161922; border:1px solid #282c3d; color:#38bdf8; font-weight:700; font-size:13px; padding:10px 16px; border-radius:8px; display:flex; align-items:center; gap:8px; cursor:pointer;">
              <span class="material-symbols-outlined" style="font-size:18px;">upload_file</span>
              <span>Import Excel</span>
            </button>
            <button onclick="StageTimerView.openApiDocs()" class="btn btn-secondary" style="background:#161922; border:1px solid #282c3d; color:#94a3b8; font-weight:700; font-size:13px; padding:10px 14px; border-radius:8px; display:flex; align-items:center; gap:6px; cursor:pointer;" title="Buka Dokumentasi API v1">
              <span class="material-symbols-outlined" style="font-size:18px;">api</span>
              <span>API Docs</span>
            </button>
            <button onclick="StageTimerView.openControllerDocs()" class="btn btn-secondary" style="background:#161922; border:1px solid #282c3d; color:#94a3b8; font-weight:700; font-size:13px; padding:10px 14px; border-radius:8px; display:flex; align-items:center; gap:6px; cursor:pointer;" title="Buka Panduan Controller">
              <span class="material-symbols-outlined" style="font-size:18px;">menu_book</span>
              <span>Panduan</span>
            </button>
          </div>
        </div>

        <!-- STATS / SUMMARY STRIP -->
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:14px; margin-bottom:24px;">
          <div style="background:#12151e; border:1px solid #1f2433; border-radius:10px; padding:14px 18px; display:flex; align-items:center; gap:14px;">
            <div style="width:42px; height:42px; border-radius:8px; background:rgba(236,72,153,0.12); border:1px solid rgba(236,72,153,0.3); display:flex; align-items:center; justify-content:center; color:#ec4899;">
              <span class="material-symbols-outlined" style="font-size:22px;">meeting_room</span>
            </div>
            <div>
              <div style="font-size:11px; color:#94a3b8; font-weight:700; text-transform:uppercase;">Total Room Tersimpan</div>
              <div style="font-size:22px; font-weight:900; color:#ffffff; font-family:var(--font-display);">${totalRooms} Room</div>
            </div>
          </div>

          <div style="background:#12151e; border:1px solid #1f2433; border-radius:10px; padding:14px 18px; display:flex; align-items:center; gap:14px;">
            <div style="width:42px; height:42px; border-radius:8px; background:rgba(239,68,68,0.12); border:1px solid rgba(239,68,68,0.3); display:flex; align-items:center; justify-content:center; color:#ef4444;">
              <span class="material-symbols-outlined" style="font-size:22px;">sensors</span>
            </div>
            <div>
              <div style="font-size:11px; color:#94a3b8; font-weight:700; text-transform:uppercase;">Room Sedang Berjalan</div>
              <div style="font-size:22px; font-weight:900; color:#ef4444; font-family:var(--font-display);">${onAirRooms} ON AIR</div>
            </div>
          </div>

          <div style="background:#12151e; border:1px solid #1f2433; border-radius:10px; padding:14px 18px; display:flex; align-items:center; gap:14px;">
            <div style="width:42px; height:42px; border-radius:8px; background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.3); display:flex; align-items:center; justify-content:center; color:#10b981;">
              <span class="material-symbols-outlined" style="font-size:22px;">timer</span>
            </div>
            <div>
              <div style="font-size:11px; color:#94a3b8; font-weight:700; text-transform:uppercase;">Total Cue Rundown</div>
              <div style="font-size:22px; font-weight:900; color:#ffffff; font-family:var(--font-display);">${totalTimers} Agenda</div>
            </div>
          </div>

          <div style="background:#12151e; border:1px solid #1f2433; border-radius:10px; padding:14px 18px; display:flex; align-items:center; gap:14px;">
            <div style="width:42px; height:42px; border-radius:8px; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.3); display:flex; align-items:center; justify-content:center; color:#38bdf8;">
              <span class="material-symbols-outlined" style="font-size:22px;">sync</span>
            </div>
            <div>
              <div style="font-size:11px; color:#94a3b8; font-weight:700; text-transform:uppercase;">Broadcast Engine</div>
              <div style="font-size:14px; font-weight:800; color:#10b981; display:flex; align-items:center; gap:6px; margin-top:2px;">
                <span class="status-dot"></span> LIVE SYNC (OK)
              </div>
            </div>
          </div>
        </div>

        <!-- HERO SECTION -->
        ${rooms.length === 0 ? `
          <!-- HERO EMPTY ONBOARDING DECK -->
          <div style="background:linear-gradient(135deg, #111420 0%, #0d101a 100%); border:1px dashed #283049; border-radius:14px; padding:36px 28px; margin-bottom:28px; text-align:center;">
            <div style="width:52px; height:52px; border-radius:12px; background:rgba(236,72,153,0.12); border:1px solid rgba(236,72,153,0.3); display:flex; align-items:center; justify-content:center; color:#ec4899; margin:0 auto 14px auto;">
              <span class="material-symbols-outlined" style="font-size:28px;">timer</span>
            </div>
            <h2 style="font-family:var(--font-display); font-size:20px; font-weight:800; color:#ffffff; margin:0 0 8px 0;">
              Belum Ada Proyek / Room Siaran Aktif
            </h2>
            <p style="font-size:13px; color:#94a3b8; max-width:540px; margin:0 auto 20px auto; line-height:1.5;">
              Daftar room saat ini bersih tanpa data contoh bawaan. Buat room baru atau import file rundown (Excel/CSV) untuk mulai mengontrol countdown timer dan layar panggung.
            </p>
            <div style="display:flex; justify-content:center; gap:12px; flex-wrap:wrap;">
              <button onclick="StageTimerView.openCreateRoomModal()" class="btn btn-primary" style="background:linear-gradient(135deg, #ec4899, #be185d); border:none; color:#fff; font-weight:800; font-size:13px; padding:10px 20px; border-radius:8px; display:flex; align-items:center; gap:8px; cursor:pointer;">
                <span class="material-symbols-outlined" style="font-size:18px;">add_circle</span>
                <span>+ Buat Proyek / Room Baru</span>
              </button>
              <button onclick="StageTimerView.triggerExcelImport()" class="btn btn-secondary" style="background:#161922; border:1px solid #282c3d; color:#38bdf8; font-weight:700; font-size:13px; padding:10px 18px; border-radius:8px; display:flex; align-items:center; gap:8px; cursor:pointer;">
                <span class="material-symbols-outlined" style="font-size:18px;">upload_file</span>
                <span>Import Excel / CSV</span>
              </button>
            </div>
          </div>
        ` : (() => {
            const activeRoom = rooms.find(r => r.id === this.roomId) || rooms[0];
            const activeAgendas = activeRoom.agendaList || [];
            const curAg = activeAgendas[this.activeAgendaIndex] || activeAgendas[0] || null;
            return `
              <!-- HERO LIVE TIMER & BROADCAST CONTROL DECK -->
              <div style="background:linear-gradient(135deg, #111420 0%, #0d101a 100%); border:1px solid #283049; border-radius:14px; padding:22px 26px; margin-bottom:28px; box-shadow:0 12px 36px rgba(0,0,0,0.55); position:relative; overflow:hidden;">
                <div style="position:absolute; right:-20px; top:-20px; width:180px; height:180px; background:radial-gradient(circle, rgba(236,72,153,0.12) 0%, transparent 70%); pointer-events:none;"></div>
                
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; flex-wrap:wrap; gap:12px; border-bottom:1px solid #1e2436; padding-bottom:14px;">
                  <div style="display:flex; align-items:center; gap:10px;">
                    <span style="display:inline-flex; align-items:center; gap:6px; background:rgba(239,68,68,0.15); color:#ef4444; border:1px solid rgba(239,68,68,0.4); padding:4px 10px; border-radius:20px; font-size:11px; font-weight:800; font-family:var(--font-mono); letter-spacing:0.04em;">
                      <span style="width:7px; height:7px; border-radius:50%; background:#ef4444; animation:pulse 1.5s infinite;"></span>
                      MASTER ON-AIR ROOM
                    </span>
                    <span style="font-size:15px; font-weight:800; color:#ffffff; font-family:var(--font-display);">
                      ${activeRoom.title || 'Room Aktif'}
                    </span>
                    <span style="font-family:var(--font-mono); font-size:11px; color:#38bdf8; background:#181b26; padding:2px 8px; border-radius:6px; border:1px solid #282c3d;">
                      ID: ${activeRoom.id}
                    </span>
                  </div>

                  <div style="display:flex; align-items:center; gap:8px;">
                    <button onclick="StageTimerView.openRoom('${activeRoom.id}')" class="btn btn-sm btn-primary" style="background:linear-gradient(135deg, #2563eb, #1d4ed8); border:none; color:#fff; font-weight:700; font-size:12px; padding:6px 14px; border-radius:6px; display:flex; align-items:center; gap:6px; cursor:pointer;">
                      <span class="material-symbols-outlined" style="font-size:16px;">open_in_full</span>
                      <span>Buka Cockpit Lengkap</span>
                    </button>
                  </div>
                </div>

                <!-- Hero Deck Grid: 3 Main Sections -->
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:20px; align-items:center;">
                  
                  <!-- Left: Digital Countdown & Controls -->
                  <div style="background:#090b12; border:1px solid #1c2233; border-radius:10px; padding:18px 20px; text-align:center;">
                    <div style="font-size:11px; font-weight:700; color:#94a3b8; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:6px;">
                      WAKTU HITUNGAN MUNDUR
                    </div>
                    <div id="hero-countdown-clock" style="font-family:var(--font-mono); font-size:48px; font-weight:900; color:${this.isRunning ? '#38bdf8' : '#e2e8f0'}; letter-spacing:0.04em; text-shadow:0 0 20px rgba(56,189,248,0.35); line-height:1; margin-bottom:14px;">
                      ${this.formatTime ? this.formatTime(this.remainingSeconds || 0) : '00:00'}
                    </div>
                    
                    <!-- Quick Transport Controls -->
                    <div style="display:flex; justify-content:center; align-items:center; gap:8px; flex-wrap:wrap;">
                      <button onclick="StageTimerView.togglePlay()" class="btn btn-sm" style="background:${this.isRunning ? '#ef4444' : '#10b981'}; color:#ffffff; font-weight:800; border:none; padding:8px 18px; border-radius:6px; cursor:pointer; display:flex; align-items:center; gap:6px; box-shadow:0 4px 12px ${this.isRunning ? 'rgba(239,68,68,0.4)' : 'rgba(16,185,129,0.4)'};">
                        <span class="material-symbols-outlined" style="font-size:18px;">${this.isRunning ? 'pause' : 'play_arrow'}</span>
                        <span>${this.isRunning ? 'PAUSE' : 'START'}</span>
                      </button>
                      <button onclick="StageTimerView.resetTimer()" class="btn btn-sm btn-secondary" style="background:#161922; border:1px solid #282c3d; color:#e2e8f0; font-weight:700; padding:8px 12px; border-radius:6px; cursor:pointer;" title="Reset ke Durasi Awal">
                        <span class="material-symbols-outlined" style="font-size:18px;">restart_alt</span>
                      </button>
                      <button onclick="StageTimerView.adjustTime(60)" class="btn btn-sm btn-secondary" style="background:#161922; border:1px solid #282c3d; color:#38bdf8; font-weight:700; padding:8px 10px; border-radius:6px; cursor:pointer;" title="Tambah 1 Menit">
                        +1m
                      </button>
                      <button onclick="StageTimerView.adjustTime(-60)" class="btn btn-sm btn-secondary" style="background:#161922; border:1px solid #282c3d; color:#f59e0b; font-weight:700; padding:8px 10px; border-radius:6px; cursor:pointer;" title="Kurangi 1 Menit">
                        -1m
                      </button>
                      <button onclick="StageTimerView.nextAgenda()" class="btn btn-sm btn-secondary" style="background:#161922; border:1px solid #282c3d; color:#a855f7; font-weight:700; padding:8px 10px; border-radius:6px; cursor:pointer;" title="Lanjut ke Sesi Agenda Berikutnya">
                        <span class="material-symbols-outlined" style="font-size:16px;">skip_next</span>
                      </button>
                    </div>
                  </div>

                  <!-- Middle: Active Agenda Cue Card -->
                  <div style="background:#090b12; border:1px solid #1c2233; border-radius:10px; padding:18px 20px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                      <span style="font-size:11px; font-weight:700; color:#38bdf8; text-transform:uppercase; letter-spacing:0.04em;">SESI AGENDA AKTIF</span>
                      <span style="font-family:var(--font-mono); font-size:11px; color:#10b981; font-weight:700;">Cue ${activeAgendas.length ? (this.activeAgendaIndex + 1) : 0} / ${activeAgendas.length}</span>
                    </div>
                    <div style="font-family:var(--font-display); font-size:16px; font-weight:800; color:#ffffff; line-height:1.3; margin-bottom:6px;">
                      ${curAg ? curAg.title : 'Belum ada agenda'}
                    </div>
                    <div style="font-size:12.5px; color:#94a3b8; display:flex; align-items:center; gap:6px; margin-bottom:12px;">
                      <span class="material-symbols-outlined" style="font-size:15px; color:#a855f7;">person</span>
                      <span>Pembicara: <b style="color:#e2e8f0;">${curAg && curAg.speaker ? curAg.speaker : '-'}</b></span>
                    </div>
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                      <span style="font-family:var(--font-mono); font-size:10px; background:#1e2436; color:#94a3b8; padding:3px 8px; border-radius:4px;">Durasi: ${curAg ? this.formatTime(curAg.durationSec) : '00:00'}</span>
                      <span style="font-family:var(--font-mono); font-size:10px; background:#1e2436; color:#94a3b8; padding:3px 8px; border-radius:4px;">Chime: ON</span>
                      <span style="font-family:var(--font-mono); font-size:10px; background:#1e2436; color:#94a3b8; padding:3px 8px; border-radius:4px;">Flash: Siap</span>
                    </div>
                  </div>

                  <!-- Right: Quick Flash Prompter Message Dispatch -->
                  <div style="background:#090b12; border:1px solid #1c2233; border-radius:10px; padding:18px 20px;">
                    <div style="font-size:11px; font-weight:700; color:#f59e0b; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:8px; display:flex; align-items:center; gap:6px;">
                      <span class="material-symbols-outlined" style="font-size:15px;">campaign</span>
                      <span>FLASH MESSAGE KE PANGGUNG</span>
                    </div>
                    <div style="display:flex; gap:6px; margin-bottom:10px;">
                      <input id="dash-quick-flash-input" type="text" placeholder="Ketik pesan darurat / prompter..." value="" style="flex:1; background:#12151e; border:1px solid #282c3d; border-radius:6px; padding:8px 10px; color:#ffffff; font-size:12px; outline:none;" onfocus="this.style.borderColor='#f59e0b'" onblur="this.style.borderColor='#282c3d'">
                      <button onclick="StageTimerView.sendQuickDashboardFlash()" class="btn btn-sm" style="background:#f59e0b; color:#000; font-weight:800; border:none; padding:8px 12px; border-radius:6px; cursor:pointer; white-space:nowrap; display:flex; align-items:center; gap:4px;">
                        <span class="material-symbols-outlined" style="font-size:16px;">send</span>
                        <span>Kirim</span>
                      </button>
                    </div>
                    <!-- Quick Preset Buttons -->
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                      <button onclick="document.getElementById('dash-quick-flash-input').value='WAKTU HABIS'; StageTimerView.sendQuickDashboardFlash();" style="background:#1e1414; border:1px solid #7f1d1d; color:#ef4444; font-size:10px; font-weight:700; padding:3px 8px; border-radius:4px; cursor:pointer;">
                        ● WAKTU HABIS
                      </button>
                      <button onclick="document.getElementById('dash-quick-flash-input').value='WAKTU TERSISA 5 MENIT'; StageTimerView.sendQuickDashboardFlash();" style="background:#1f1910; border:1px solid #78350f; color:#f59e0b; font-size:10px; font-weight:700; padding:3px 8px; border-radius:4px; cursor:pointer;">
                        ● 5 MENIT
                      </button>
                      <button onclick="document.getElementById('dash-quick-flash-input').value='SESI TANYA JAWAB DIBUKA'; StageTimerView.sendQuickDashboardFlash();" style="background:#0f1c24; border:1px solid #0369a1; color:#38bdf8; font-size:10px; font-weight:700; padding:3px 8px; border-radius:4px; cursor:pointer;">
                        ● SESI Q&A
                      </button>
                    </div>
                  </div>

                </div>

                <!-- Quick Screen Outputs Launchpad -->
                <div style="margin-top:18px; border-top:1px solid #1a2030; padding-top:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                  <div style="font-size:11px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:0.04em;">
                    Layar Output Siaran Langsung (Buka di Monitor Panggung / OBS):
                  </div>
                  <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <a href="/?view=stagetimer&mode=speaker&room_id=${activeRoom.id}" target="_blank" style="background:#12151e; border:1px solid #10b981; color:#10b981; text-decoration:none; font-size:11px; font-weight:700; padding:5px 10px; border-radius:6px; display:flex; align-items:center; gap:5px;" title="Layar Presenter / Speaker">
                      <span class="material-symbols-outlined" style="font-size:14px;">present_to_all</span>
                      <span>Layar Speaker</span>
                    </a>
                    <a href="/?view=stagetimer&mode=viewer&room_id=${activeRoom.id}" target="_blank" style="background:#12151e; border:1px solid #38bdf8; color:#38bdf8; text-decoration:none; font-size:11px; font-weight:700; padding:5px 10px; border-radius:6px; display:flex; align-items:center; gap:5px;" title="Layar Confidence Monitor Publik">
                      <span class="material-symbols-outlined" style="font-size:14px;">desktop_windows</span>
                      <span>Viewer Monitor</span>
                    </a>
                    <a href="/?view=stagetimer&mode=moderator&room_id=${activeRoom.id}" target="_blank" style="background:#12151e; border:1px solid #a855f7; color:#a855f7; text-decoration:none; font-size:11px; font-weight:700; padding:5px 10px; border-radius:6px; display:flex; align-items:center; gap:5px;" title="Layar Moderator / Rundown">
                      <span class="material-symbols-outlined" style="font-size:14px;">view_timeline</span>
                      <span>Layar Moderator</span>
                    </a>
                    <a href="/?view=stagetimer&mode=obs&room_id=${activeRoom.id}" target="_blank" style="background:#12151e; border:1px solid #f59e0b; color:#f59e0b; text-decoration:none; font-size:11px; font-weight:700; padding:5px 10px; border-radius:6px; display:flex; align-items:center; gap:5px;" title="Overlay Transparan OBS Studio">
                      <span class="material-symbols-outlined" style="font-size:14px;">layers</span>
                      <span>OBS Lower-Third</span>
                    </a>
                  </div>
                </div>

              </div>
            `;
          })()}

        <!-- SEARCH AND FILTER CONTROLS -->
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:14px;">
          <!-- Filter Tabs -->
          <div style="display:flex; align-items:center; gap:8px; background:#12151e; padding:4px; border-radius:8px; border:1px solid #1f2433;">
            <button onclick="StageTimerView.setDashboardFilter('all')" style="background:${filter === 'all' ? '#1e293b' : 'transparent'}; border:none; color:${filter === 'all' ? '#ffffff' : '#94a3b8'}; font-weight:700; font-size:12px; padding:6px 14px; border-radius:6px; cursor:pointer;">
              Semua (${totalRooms})
            </button>
            <button onclick="StageTimerView.setDashboardFilter('on_air')" style="background:${filter === 'on_air' ? '#ef4444' : 'transparent'}; border:none; color:${filter === 'on_air' ? '#ffffff' : '#94a3b8'}; font-weight:700; font-size:12px; padding:6px 14px; border-radius:6px; cursor:pointer;">
              ● ON AIR (${onAirRooms})
            </button>
            <button onclick="StageTimerView.setDashboardFilter('ready')" style="background:${filter === 'ready' ? '#2563eb' : 'transparent'}; border:none; color:${filter === 'ready' ? '#ffffff' : '#94a3b8'}; font-weight:700; font-size:12px; padding:6px 14px; border-radius:6px; cursor:pointer;">
              Standby / Ready (${totalRooms - onAirRooms})
            </button>
          </div>

          <!-- Search Input -->
          <div style="position:relative; min-width:280px;">
            <span class="material-symbols-outlined" style="position:absolute; left:12px; top:50%; transform:translateY(-50%); font-size:18px; color:#64748b;">search</span>
            <input type="text" placeholder="Cari nama room atau ID..." value="${this.dashboardSearch || ''}" oninput="StageTimerView.setDashboardSearch(this.value)" style="width:100%; background:#12151e; border:1px solid #1f2433; border-radius:8px; padding:8px 12px 8px 36px; color:#ffffff; font-size:13px; box-sizing:border-box; outline:none;" onfocus="this.style.borderColor='#38bdf8'" onblur="this.style.borderColor='#1f2433'">
          </div>
        </div>

        <!-- ROOMS GRID -->
        ${filteredRooms.length === 0 ? `
          <div style="background:#12151e; border:1px dashed #282c3d; border-radius:12px; padding:48px 24px; text-align:center; margin-top:20px;">
            <span class="material-symbols-outlined" style="font-size:48px; color:#64748b; margin-bottom:12px;">folder_off</span>
            <div style="font-size:16px; font-weight:700; color:#e2e8f0; margin-bottom:6px;">Tidak ada proyek atau room ditemukan</div>
            <div style="font-size:13px; color:#94a3b8; margin-bottom:16px;">Silakan ubah kata kunci pencarian atau buat proyek baru untuk memulai.</div>
            <button onclick="StageTimerView.openCreateRoomModal()" class="btn btn-primary btn-sm" style="background:#ec4899; border:none; color:#fff; font-weight:700; padding:8px 16px;">
              + Buat Proyek Baru
            </button>
          </div>
        ` : `
          <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(350px, 1fr)); gap:18px;">
            ${filteredRooms.map(r => {
              const isOnAir = r.status === 'ON AIR';
              const statusColor = isOnAir ? '#ef4444' : (r.status === 'READY' ? '#10b981' : '#f59e0b');
              const statusBg = isOnAir ? 'rgba(239,68,68,0.15)' : (r.status === 'READY' ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)');
              const timerCount = r.agendaList ? r.agendaList.length : 0;
              const msgCount = r.messagesList ? r.messagesList.length : 0;
              
              return `
                <div style="background:#12151e; border:1px solid ${isOnAir ? 'rgba(239,68,68,0.4)' : '#1f2433'}; border-radius:12px; padding:18px 20px; display:flex; flex-direction:column; justify-content:space-between; transition:all 0.2s ease; box-shadow:0 4px 14px rgba(0,0,0,0.4); position:relative;" onmouseover="this.style.borderColor='#38bdf8'; this.style.transform='translateY(-2px)';" onmouseout="this.style.borderColor='${isOnAir ? 'rgba(239,68,68,0.4)' : '#1f2433'}'; this.style.transform='translateY(0)';">
                  
                  <div>
                    <!-- Top Row: Status Badge & Room ID Pill -->
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                      <span style="background:${statusBg}; color:${statusColor}; border:1px solid ${statusColor}; font-size:10px; font-weight:800; padding:3px 8px; border-radius:20px; font-family:var(--font-mono); letter-spacing:0.04em; display:flex; align-items:center; gap:5px;">
                        <span style="width:6px; height:6px; border-radius:50%; background:${statusColor};"></span>
                        ${r.status || 'STANDBY'}
                      </span>
                      <div style="display:flex; align-items:center; gap:6px; background:#181b26; border:1px solid #282c3d; padding:2px 8px; border-radius:6px;">
                        <span style="font-family:var(--font-mono); font-size:11px; color:#38bdf8; font-weight:700;">ID: ${r.id}</span>
                        <span class="material-symbols-outlined" onclick="navigator.clipboard.writeText('${r.id}'); Toast.show('Room ID disalin: ${r.id}', 'success')" style="font-size:14px; color:#94a3b8; cursor:pointer;" title="Salin Room ID">content_copy</span>
                      </div>
                    </div>

                    <!-- Room Title -->
                    <h3 style="font-family:var(--font-display); font-size:16px; font-weight:800; color:#ffffff; margin:0 0 6px 0; line-height:1.3; cursor:pointer;" onclick="StageTimerView.openRoom('${r.id}')" title="Klik untuk membuka controller">
                      ${r.title}
                    </h3>
                    
                    <!-- Room Description -->
                    <p style="font-size:12px; color:#94a3b8; margin:0 0 16px 0; line-height:1.4; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">
                      ${r.description || 'Tidak ada deskripsi acara.'}
                    </p>

                    <!-- Telemetry Badges -->
                    <div style="display:flex; align-items:center; gap:12px; margin-bottom:18px; font-size:11.5px; color:#cbd5e1; flex-wrap:wrap;">
                      <span style="display:flex; align-items:center; gap:4px;">
                        <span class="material-symbols-outlined" style="font-size:15px; color:#ec4899;">timer</span>
                        <b>${timerCount}</b> Agenda
                      </span>
                      <span style="display:flex; align-items:center; gap:4px;">
                        <span class="material-symbols-outlined" style="font-size:15px; color:#f59e0b;">chat_bubble_outline</span>
                        <b>${msgCount}</b> Prompter
                      </span>
                      <span style="display:flex; align-items:center; gap:4px; color:#64748b; font-size:11px;">
                        <span class="material-symbols-outlined" style="font-size:13px;">schedule</span>
                        ${r.updatedAt || 'Baru saja'}
                      </span>
                    </div>
                  </div>

                  <!-- Action Buttons Footer -->
                  <div style="border-top:1px solid #1c2130; padding-top:14px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <button onclick="StageTimerView.openRoom('${r.id}')" class="btn btn-primary btn-sm" style="background:linear-gradient(135deg, #2563eb, #1d4ed8); border:none; color:#ffffff; font-weight:700; font-size:12px; padding:7px 14px; border-radius:6px; display:flex; align-items:center; gap:6px; flex:1; justify-content:center; cursor:pointer;">
                      <span class="material-symbols-outlined" style="font-size:15px;">play_arrow</span>
                      <span>Buka Controller</span>
                    </button>
                    
                    <button onclick="StageTimerView.openRoomLinks('${r.id}')" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#38bdf8; font-size:12px; padding:7px 10px; border-radius:6px; cursor:pointer;" title="Buka Output Links (Viewer, Speaker, Moderator)">
                      <span class="material-symbols-outlined" style="font-size:15px;">open_in_new</span>
                    </button>

                    <button onclick="StageTimerView.duplicateRoom('${r.id}')" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#cbd5e1; font-size:12px; padding:7px 10px; border-radius:6px; cursor:pointer;" title="Duplikat Proyek Room">
                      <span class="material-symbols-outlined" style="font-size:15px;">content_copy</span>
                    </button>

                    <button onclick="StageTimerView.deleteRoom('${r.id}')" class="btn btn-secondary btn-sm" style="background:#161922; border:1px solid #282c3d; color:#ef4444; font-size:12px; padding:7px 10px; border-radius:6px; cursor:pointer;" title="Hapus Proyek Room">
                      <span class="material-symbols-outlined" style="font-size:15px;">delete</span>
                    </button>
                  </div>

                </div>
              `;
            }).join('')}
          </div>
        `}

      </div>
    `;
  }
};


