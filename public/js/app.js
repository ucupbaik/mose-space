// Global Application Coordinator & Single Page Application Router
window.AppState = {
  currentUser: null,
  currentProject: null,
  currentView: 'landing',
  systemModules: {},
  mobileDrawerOpen: false,
  sidebarCollapsed: (function() {
    try { return localStorage.getItem('mose_sidebar_collapsed') === '1'; } catch(e) { return false; }
  })()
};

window.App = {
  systemModules: {},

  async loadSystemModules() {
    try {
      const res = await API.get('/api/system/modules-status');
      if (res && res.modulesMap) {
        this.systemModules = res.modulesMap;
        AppState.systemModules = res.modulesMap;
      }
    } catch(e) {
      console.warn('[App] Could not load system modules status:', e);
    }
  },

  isOutputView() {
    const raw = (window.location.hash || '') + (window.location.search || '');
    return raw.includes('output=mc') || raw.includes('view=output-mc') || raw.includes('/mc-view/') || raw.includes('output=live') || raw.includes('view=output-live');
  },

  requireAuth(menuName = 'fitur ini') {
    Toast.show(`Silakan masuk atau mendaftar terlebih dahulu untuk mengakses ${menuName}.`, 'amber');
    this.navigate('auth');
  },

  checkModuleAccess(targetView, isSharedLink = false) {
    if (!targetView) return true;
    const viewModMap = {
      camplot: 'camplot',
      livesetup: 'livesetup',
      pcbuild: 'pcbuild',
      rundown: 'rundown',
      budget: 'budget',
      stagetimer: 'stagetimer',
      studioplanner: 'studioplanner',
      venueplanner: 'venueplanner',
      scoreboard: 'scoreboard'
    };

    const modId = viewModMap[targetView] || targetView;
    const mod = this.systemModules[modId];
    if (mod && !mod.isActive) {
      const isAdmin = AppState.currentUser?.role === 'admin';
      if (isAdmin && !isSharedLink) {
        Toast.show(`[Mode Admin] Modul "${mod.name}" sedang nonaktif untuk publik.`, 'amber');
        return true;
      }

      // Display unified maintenance modal
      if (window.MaintenanceModal) {
        MaintenanceModal.show({
          name: mod.name,
          statusType: mod.statusType,
          message: mod.message
        });
      } else {
        alert(`[${(mod.statusType || 'MAINTENANCE').toUpperCase()}] ${mod.name}\n\n${mod.message}`);
      }
      return false;
    }
    return true;
  },

  getModuleBadge(modId) {
    const mod = this.systemModules[modId];
    if (mod && !mod.isActive) {
      return `<span class="badge badge-danger" style="font-size:8px; font-weight:800; margin-left:auto; padding:1px 5px; border-radius:4px; letter-spacing:0.04em;">OFF</span>`;
    }
    return '';
  },

  async init() {
    console.log('[App] Initializing Unified Production Studio Hub...');
    
    // Check if returning from Google OAuth redirect in URL hash
    if (window.location.hash && window.location.hash.includes('oauth_success')) {
      try {
        const hashStr = window.location.hash;
        const qIndex = hashStr.indexOf('?');
        if (qIndex !== -1) {
          const hashParams = new URLSearchParams(hashStr.substring(qIndex + 1));
          const token = hashParams.get('token');
          const userStr = hashParams.get('user');
          if (token) {
            API.setToken(token);
            if (userStr) {
              AppState.currentUser = JSON.parse(decodeURIComponent(userStr));
            }
            window.history.replaceState(null, '', window.location.pathname);
            Toast.show(`Selamat datang kembali, ${AppState.currentUser?.name || 'Kru Produksi'}!`, 'success');
          }
        }
      } catch (e) {
        console.warn('Failed to parse OAuth hash params:', e);
      }
    }

    const token = API.getToken();
    if (token && !AppState.currentUser) {
      try {
        const res = await API.get('/api/auth/me');
        AppState.currentUser = res.user;
      } catch (e) {
        console.warn('Session expired or invalid token');
        API.setToken('');
      }
    }

    // Load active system modules & maintenance status
    await this.loadSystemModules();

    // Extract saved view from URL Hash, Search Query, or LocalStorage
    let savedView = null;
    const rawHash = window.location.hash ? window.location.hash.replace('#/', '').replace('#', '').trim() : '';
    const hashClean = rawHash.split('?')[0];

    if (rawHash && !rawHash.includes('oauth_success')) {
      savedView = hashClean;
    }
    // Only restore active_view from localStorage if user is authenticated
    if (!savedView && AppState.currentUser) {
      try { savedView = localStorage.getItem('active_view'); } catch(e) {}
    }

    // CRITICAL: If visiting bare root domain '/' without any hash and NOT logged in, default to landing
    if (!rawHash && !AppState.currentUser) {
      savedView = 'landing';
    } else if (!rawHash && savedView === 'stagetimer') {
      savedView = 'dashboard';
    }

    // Detect clean /r/:roomId/ or /r/:roomId/mode/ or /output/:outputId path
    const pathMatch = window.location.pathname.match(/^\/r\/([^\/]+)(?:\/([^\/]+))?/);
    const outputMatch = window.location.pathname.match(/^\/output\/([^\/]+)/);
    let pathRoomId = null;
    let pathMode = null;
    if (pathMatch) {
      pathRoomId = pathMatch[1];
      pathMode = pathMatch[2] ? pathMatch[2].toLowerCase() : 'viewer';
    } else if (outputMatch) {
      pathRoomId = '4RXTFZRH';
      const qSig = new URLSearchParams(window.location.search).get('signature') || '';
      if (window.location.pathname.includes('73fb') || qSig.startsWith('854766')) {
        pathMode = 'moderator';
      } else {
        pathMode = 'viewer';
      }
    } else if (window.location.pathname.includes('/dashboard/stage-timer')) {
      pathMode = 'dashboard';
    } else if (window.location.pathname.includes('/stage-timer')) {
      pathMode = 'cockpit';
    }

    const urlParams = new URLSearchParams(window.location.search);
    let hashParams = new URLSearchParams();
    if (window.location.hash && window.location.hash.includes('?')) {
      hashParams = new URLSearchParams(window.location.hash.split('?')[1]);
    }
    const qRoomId = pathRoomId || urlParams.get('room_id') || hashParams.get('room_id');
    const reqMode = pathMode || urlParams.get('mode') || hashParams.get('mode');

    // Only treat request as stagetimer if explicitly designated in path, explicit stagetimer hash, or query parameter
    const isExplicitStagetimer = !!(pathRoomId || (rawHash && rawHash.includes('stagetimer')) || urlParams.get('view') === 'stagetimer' || window.location.pathname.includes('stage-timer'));
    const isPublicStagetimer = !!(pathRoomId || ((rawHash && (rawHash.includes('room_id') || rawHash.includes('roomId'))) && !rawHash.includes('mode=dashboard')));
    const isStageTimerDashboard = window.location.pathname.includes('/dashboard/stage-timer') || (rawHash && (rawHash.includes('mode=dashboard') || rawHash.includes('stagetimer/dashboard'))) || reqMode === 'dashboard';

    const isOutput = this.isOutputView();

    // Default view: if logged in, go to dashboard; if guest, go to landing!
    let defaultView = AppState.currentUser ? 'dashboard' : 'landing';
    if (isOutput) {
      defaultView = 'rundown';
    }
    const reqView = isExplicitStagetimer ? 'stagetimer' : (isOutput ? 'rundown' : (urlParams.get('view') || savedView || defaultView));

    const validViews = ['landing', 'auth', 'login', 'dashboard', 'projects', 'admin', 'camplot', 'livesetup', 'pcbuild', 'rundown', 'budget', 'stagetimer', 'studioplanner', 'venueplanner', 'scoreboard'];
    let targetView = validViews.includes(reqView) ? reqView : defaultView;
    if (targetView === 'login') targetView = 'auth';

    if (!AppState.currentUser) {
      if (isOutput) {
        AppState.currentView = 'rundown';
      } else if (isPublicStagetimer) {
        AppState.currentView = 'stagetimer';
      } else if (targetView === 'auth') {
        AppState.currentView = 'auth';
      } else if (targetView === 'camplot' || targetView === 'scoreboard') {
        AppState.currentView = targetView;
      } else {
        // Default to landing page for unauthenticated visits
        AppState.currentView = 'landing';
        if (rawHash && rawHash !== 'landing' && rawHash !== 'auth' && rawHash !== 'login') {
          setTimeout(() => {
            Toast.show('Silakan masuk atau mendaftar terlebih dahulu untuk mengakses modul ini.', 'amber');
          }, 400);
          try { window.history.replaceState(null, '', '/'); } catch(e) {}
        }
      }
    } else {
      AppState.currentView = (targetView && targetView !== 'landing') ? targetView : 'dashboard';
    }

    if (reqView === 'stagetimer' && window.StageTimerView) {
      if (qRoomId) StageTimerView.roomId = qRoomId;
      if (reqMode) {
        StageTimerView.activeView = (reqMode === 'controller' ? 'cockpit' : reqMode);
      } else if (isStageTimerDashboard) {
        StageTimerView.activeView = 'dashboard';
      } else if (!StageTimerView.activeView) {
        StageTimerView.activeView = 'dashboard';
      }
    }

    // Default every module view to its dashboard portal upon initial load
    if (targetView === 'camplot' && window.CamplotView) {
      CamplotView.activeSubView = 'dashboard';
    } else if (targetView === 'livesetup' && window.LiveSetupView) {
      LiveSetupView.activeTab = 'dashboard';
    } else if (targetView === 'pcbuild' && window.PcBuildView) {
      PcBuildView.activeSubView = 'dashboard';
    } else if (targetView === 'rundown' && window.RundownView) {
      if (isOutput) {
        const raw = (window.location.hash || '') + (window.location.search || '');
        if (raw.includes('output=live') || raw.includes('view=output-live')) {
          RundownView.rundownSubView = 'output-live';
        } else {
          RundownView.rundownSubView = 'output-mc';
        }
      } else {
        RundownView.currentMode = 'portal';
      }
    } else if (targetView === 'budget' && window.RundownView) {
      RundownView.currentMode = 'budget';
    } else if (targetView === 'studioplanner' && window.StudioPlannerView) {
      StudioPlannerView.activeTab = 'dashboard';
    } else if (targetView === 'venueplanner' && window.VenuePlannerView) {
      VenuePlannerView.activeTab = 'dashboard';
    }

    try {
      const projRes = await API.get('/api/projects');
      if (projRes.projects && projRes.projects.length > 0) {
        AppState.currentProject = projRes.projects[0];
      }
    } catch(e) {
      console.warn('Could not load projects:', e);
    }

    // Hash change listener for browser back/forward and direct navigation
    window.addEventListener('hashchange', () => {
      const raw = window.location.hash.replace('#/', '').replace('#', '').trim();
      const hashView = raw.split('?')[0].toLowerCase();
      const hashQuery = new URLSearchParams(raw.includes('?') ? raw.split('?')[1] : '');
      const isOutputNav = (raw.includes('output=mc') || raw.includes('output=live') || raw.includes('/mc-view/'));
      
      const isPublicStagetimerNav = (hashView === 'stagetimer' && (raw.includes('room_id') || raw.includes('roomId')) && !raw.includes('mode=dashboard'));

      if (hashView === 'auth' || hashView === 'login') {
        AppState.currentView = 'auth';
        this.render();
        return;
      }

      if (!AppState.currentUser && hashView !== 'landing' && !isOutputNav && !isPublicStagetimerNav && hashView !== 'camplot' && hashView !== 'scoreboard') {
        Toast.show('Silakan masuk atau mendaftar terlebih dahulu untuk mengakses modul ini.', 'amber');
        this.navigate('auth');
        return;
      }

      if (hashView === 'stagetimer' && window.StageTimerView) {
        if (hashQuery.get('mode') === 'dashboard' || raw.includes('mode=dashboard')) {
          StageTimerView.activeView = 'dashboard';
        } else if (hashQuery.get('mode')) {
          StageTimerView.activeView = hashQuery.get('mode') === 'controller' ? 'cockpit' : hashQuery.get('mode');
        }
        if (hashQuery.get('room_id')) {
          StageTimerView.roomId = hashQuery.get('room_id');
        }
        AppState.currentView = 'stagetimer';
        this.render();
        return;
      }

      if (hashView && validViews.includes(hashView)) {
        if (hashView !== AppState.currentView) {
          this.navigate(hashView, true);
        } else {
          this.render();
        }
      }
    });

    // Close mobile drawer on Escape key press
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && AppState.mobileDrawerOpen) {
        this.toggleMobileDrawer(false);
      }
    });

    this.initWebSocket();
    this.startMasterClock();
    this.render();
  },

  initWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;

    try {
      window.AppWebSocket = new WebSocket(wsUrl);

      window.AppWebSocket.onopen = () => {
        console.log('[WS] Connected to Broadcast Control Server');
        AppState.wsConnected = true;
        this.updateWsIndicator();
        if (window.StageTimerView && typeof StageTimerView.announcePresence === 'function') {
          StageTimerView.announcePresence();
        }
      };

      window.AppWebSocket.onclose = () => {
        console.warn('[WS] Connection closed. Retrying in 3s...');
        AppState.wsConnected = false;
        this.updateWsIndicator();
        setTimeout(() => this.initWebSocket(), 3000);
      };

      window.AppWebSocket.onerror = (err) => {
        console.error('[WS] Error:', err);
      };

      window.AppWebSocket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleWsMessage(data);
        } catch(e) {}
      };
    } catch (e) {
      console.warn('[WS] Failed to connect WebSocket:', e);
    }
  },

  handleWsMessage(data) {
    if (data.type === 'CUE_TRIGGERED') {
      Toast.show(`🔥 [CUE FIRED] ${data.cue} (${data.session})`, 'danger', 5000);
      if (window.StageTimerView) StageTimerView.activeSession = data.session;
    } else if (data.type === 'FLASH_MESSAGE_DISPATCHED') {
      Toast.show(`💬 [PROMPTER NOTE] "${data.message}"`, 'cyan', 4500);
      if (window.StageTimerView) {
        window.StageTimerView.flashMessage = {
          text: data.message,
          visible: true,
          style: data.style || 'amber'
        };
        App.render();
      }
    } else if (data.type === 'STAGE_CUSTOMIZER_UPDATED') {
      if (data.state && data.target) {
        try {
          localStorage.setItem('mose_st_customizer_' + data.target.toLowerCase(), JSON.stringify(data.state));
        } catch(e) {}
        if (window.StageTimerView) {
          App.render();
        }
      }
    } else if (data.type === 'TIMER_SYNC' && data.state) {
      if (window.StageTimerView) {
        window.StageTimerView.handleRemoteSync(data.state);
      }
    } else if (data.type === 'TIMER_TICK') {
      if (window.StageTimerView && typeof window.StageTimerView.handleTimerTick === 'function') {
        window.StageTimerView.handleTimerTick(data);
      }
    } else if (data.type === 'TIMER_ACTION') {
      if (window.StageTimerView) {
        if (data.action === 'toggle_play') StageTimerView.togglePlay();
        else if (data.action === 'next_agenda') StageTimerView.nextAgenda();
        else if (data.action === 'prev_agenda') StageTimerView.prevAgenda();
        else if (data.action === 'adjust_time') StageTimerView.adjustTime(data.seconds);
        else if (data.action === 'toggle_blackout') StageTimerView.toggleBlackout();
      }
    } else if (data.type === 'STAGE_CLIENTS_UPDATE') {
      if (window.StageTimerView && typeof StageTimerView.handleStageClientsUpdate === 'function') {
        StageTimerView.handleStageClientsUpdate(data.clients);
      }
    } else if (data.type === 'STAGE_RELOAD_COMMAND') {
      if (window.StageTimerView && StageTimerView.activeView !== 'cockpit') {
        window.location.reload();
      }
    } else if (data.type === 'LIGHTING_EMERGENCY_SYNC') {
      if (window.StudioPlannerView) StudioPlannerView.isBlackout = data.blackout;
      Toast.show(`⚡ [DMX RIG] Emergency Blackout State: ${data.blackout}`, 'danger', 4500);
    } else if (data.type === 'EVENTFLOW_SYNC' || data.type === 'RUNDOWN_STATE_SYNC') {
      if (window.RundownView && typeof RundownView.handleWsEventFlowSync === 'function') {
        RundownView.handleWsEventFlowSync(data);
      }
    } else if (data.type === 'RUNDOWN_SYNC_TO_ROOM' || data.type === 'RUNDOWN_ROOM_LINKED') {
      try {
        const key = 'mose_stagetimer_rooms_v2';
        let rooms = [];
        try { rooms = JSON.parse(localStorage.getItem(key) || '[]'); } catch(e){}
        if (!Array.isArray(rooms)) rooms = [];
        const rIdx = rooms.findIndex(r => r.id === data.roomId);
        if (rIdx >= 0) {
          if (data.agenda) rooms[rIdx].agendaList = data.agenda;
          rooms[rIdx].linkedRundownId = data.rundownId;
        } else if (data.roomId) {
          rooms.push({
            id: data.roomId,
            title: data.rundownTitle || ('Room ' + data.roomId),
            agendaList: data.agenda || [],
            linkedRundownId: data.rundownId,
            remainingSeconds: (data.agenda && data.agenda.length > 0) ? data.agenda[0].durationSec : 1800,
            totalSeconds: (data.agenda && data.agenda.length > 0) ? data.agenda[0].durationSec : 1800,
            isRunning: false,
            activeAgendaIndex: 0
          });
        }
        localStorage.setItem(key, JSON.stringify(rooms));

        if (window.StageTimerView && (StageTimerView.roomId === data.roomId || !StageTimerView.roomId)) {
          if (data.agenda) {
            StageTimerView.agendaList = data.agenda;
            if (StageTimerView.activeAgendaIndex >= data.agenda.length) {
              StageTimerView.activeAgendaIndex = 0;
            }
          }
          if (AppState.currentView === 'stagetimer') {
            App.render();
          }
        }
        Toast.show(`🔗 Agenda Rundown disinkronkan ke Stage Timer Room ${data.roomId}`, 'info', 3500);
      } catch(e) {
        console.warn('Error processing RUNDOWN_SYNC_TO_ROOM:', e);
      }
    }
  },

  updateWsIndicator() {
    // Update both sidebar and topbar indicators
    const indicators = document.querySelectorAll('[data-ws-indicator]');
    indicators.forEach(el => {
      if (AppState.wsConnected) {
        el.innerHTML = `<span class="status-dot"></span> <span class="ws-status-text" style="color:var(--sync-emerald);">LIVE</span>`;
        el.title = 'Koneksi Server: LIVE SYNC (Terhubung)';
      } else {
        el.innerHTML = `<span class="status-dot" style="background:#ef4444; box-shadow:none;"></span> <span class="ws-status-text" style="color:var(--alert-red);">OFFLINE</span>`;
        el.title = 'Koneksi Server: OFFLINE (Terputus)';
      }
    });
  },

  startMasterClock() {
    // Master clock is driven by window.AnimatedClock
    if (window.AnimatedClock && typeof AnimatedClock.init === 'function') {
      AnimatedClock.init();
    }
  },

  handleBrandClick() {
    if (AppState.sidebarCollapsed) {
      this.toggleSidebar();
      return;
    }
    if (AppState.currentUser) {
      this.navigate('dashboard');
    } else {
      this.navigate('landing');
    }
  },

  navigate(view, skipHashUpdate = false) {
    const isOutput = this.isOutputView();
    if (!this.checkModuleAccess(view, isOutput)) return;
    if (view === 'admin' && AppState.currentUser?.role !== 'admin') {
      Toast.show('Akses Ditolak: Konsol Admin hanya dapat diakses oleh Administrator.', 'danger');
      this.navigate('dashboard');
      return;
    }
    if (!AppState.currentUser && view !== 'landing' && view !== 'auth' && view !== 'camplot' && view !== 'scoreboard' && !isOutput && !(view === 'stagetimer' && (window.location.hash.includes('roomId') || window.location.hash.includes('room_id') || window.location.pathname.startsWith('/r/')) && !window.location.hash.includes('mode=dashboard'))) {
      Toast.show('Silakan masuk atau mendaftar terlebih dahulu untuk mengakses modul ini.', 'amber');
      this.navigate('auth');
      return;
    }
    if (view === 'camplot') {
      if (window.CamplotView) CamplotView.activeSubView = 'dashboard';
    } else if (view === 'livesetup') {
      if (window.LiveSetupView) LiveSetupView.activeTab = 'dashboard';
    } else if (view === 'pcbuild') {
      if (window.PcBuildView) PcBuildView.activeSubView = 'dashboard';
    } else if (view === 'rundown') {
      if (window.RundownView) RundownView.currentMode = 'portal';
    } else if (view === 'budget') {
      if (window.RundownView) RundownView.currentMode = 'budget';
    } else if (view === 'stagetimer') {
      if (window.StageTimerView) StageTimerView.activeView = 'dashboard';
    } else if (view === 'studioplanner') {
      if (window.StudioPlannerView) StudioPlannerView.activeTab = 'dashboard';
    } else if (view === 'venueplanner') {
      if (window.VenuePlannerView) VenuePlannerView.activeTab = 'dashboard';
    }
    this.toggleMobileDrawer(false);
    AppState.currentView = view;
    try {
      localStorage.setItem('active_view', view);
      localStorage.setItem('mose_active_view', view);
      if (!skipHashUpdate) {
        window.history.replaceState(null, '', '/#/' + view);
      }
    } catch(e) {}
    this.render();
    window.scrollTo(0, 0);
  },

  toggleMobileDrawer(forceState) {
    if (typeof forceState === 'boolean') {
      AppState.mobileDrawerOpen = forceState;
    } else {
      AppState.mobileDrawerOpen = !AppState.mobileDrawerOpen;
    }
    const drawer = document.getElementById('mobile-nav-drawer');
    const backdrop = document.querySelector('.mobile-drawer-backdrop');
    if (drawer && backdrop) {
      if (AppState.mobileDrawerOpen) {
        drawer.classList.add('open');
        backdrop.classList.add('open');
        document.body.style.overflow = 'hidden';
      } else {
        drawer.classList.remove('open');
        backdrop.classList.remove('open');
        document.body.style.overflow = '';
      }
    }
  },

  toggleSidebar() {
    // Sidebar expands on hover or via mobile drawer — legacy toggle removed
  },

  toggleNavDropdown(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('open');
  },

  navigateEventFlowMode(subMode) {
    this.toggleMobileDrawer(false);
    if (subMode === 'budget') {
      if (window.RundownView) RundownView.currentMode = 'budget';
      this.navigate('budget');
    } else {
      if (window.RundownView) {
        if (subMode === 'portal') {
          RundownView.currentMode = 'portal';
        } else {
          RundownView.currentMode = 'rundown';
          RundownView.rundownSubView = subMode;
        }
      }
      this.navigate('rundown');
    }
  },

  getSidebarNavHtml(isMobile = false) {
    const user = AppState.currentUser;
    const isLoggedIn = !!user;
    const isAdmin = user?.role === 'admin';
    const current = AppState.currentView;
    const clickSuffix = isMobile ? '; App.toggleMobileDrawer(false);' : '';
    const dropdownId = isMobile ? 'mobile-dropdown-eventmanagement' : 'nav-dropdown-eventmanagement';

    if (!isLoggedIn) {
      return `
        <span class="sidebar-section-label">Aplikasi Produksi</span>
        <button class="nav-item ${current === 'rundown' || current === 'budget' ? 'active' : ''}" data-view="rundown" onclick="App.requireAuth('EVENT MANAGEMENT')${clickSuffix}" title="1. EVENT MANAGEMENT">
          <span class="nav-icon material-symbols-outlined" style="color:#10b981;">view_timeline</span>
          <span class="nav-item-text">EVENT MANAGEMENT</span>
          ${this.getModuleBadge('rundown') || this.getModuleBadge('budget')}
        </button>
        <button class="nav-item ${current === 'stagetimer' ? 'active' : ''}" data-view="stagetimer" onclick="App.requireAuth('STAGE TIMER')${clickSuffix}" title="2. STAGE TIMER">
          <span class="nav-icon material-symbols-outlined" style="color:#ec4899;">timer</span>
          <span class="nav-item-text">STAGE TIMER</span>
          ${this.getModuleBadge('stagetimer')}
        </button>
        <button class="nav-item ${current === 'scoreboard' ? 'active' : ''}" data-view="scoreboard" onclick="App.navigate('scoreboard')${clickSuffix}" title="3. SCORE BOARD">
          <span class="nav-icon material-symbols-outlined" style="color:#22c55e;">leaderboard</span>
          <span class="nav-item-text">SCORE BOARD</span>
          ${this.getModuleBadge('scoreboard')}
        </button>
        <button class="nav-item ${current === 'venueplanner' ? 'active' : ''}" data-view="venueplanner" onclick="App.requireAuth('VENUE PLAN')${clickSuffix}" title="4. VENUE PLAN">
          <span class="nav-icon material-symbols-outlined" style="color:#3b82f6;">architecture</span>
          <span class="nav-item-text">VENUE PLAN</span>
          ${this.getModuleBadge('venueplanner')}
        </button>
        <button class="nav-item ${current === 'livesetup' ? 'active' : ''}" data-view="livesetup" onclick="App.requireAuth('WIRE LIVE')${clickSuffix}" title="5. WIRE LIVE">
          <span class="nav-icon material-symbols-outlined" style="color:#06b6d4;">settings_ethernet</span>
          <span class="nav-item-text">WIRE LIVE</span>
          ${this.getModuleBadge('livesetup')}
        </button>
        <button class="nav-item ${current === 'studioplanner' ? 'active' : ''}" data-view="studioplanner" onclick="App.requireAuth('STUDIO SETUP')${clickSuffix}" title="6. STUDIO SETUP">
          <span class="nav-icon material-symbols-outlined" style="color:#eab308;">wb_iridescent</span>
          <span class="nav-item-text">STUDIO SETUP</span>
          ${this.getModuleBadge('studioplanner')}
        </button>
        <button class="nav-item ${current === 'pcbuild' ? 'active' : ''}" data-view="pcbuild" onclick="App.requireAuth('BUILD PC')${clickSuffix}" title="7. BUILD PC">
          <span class="nav-icon material-symbols-outlined" style="color:#a855f7;">memory</span>
          <span class="nav-item-text">BUILD PC</span>
          ${this.getModuleBadge('pcbuild')}
        </button>
        <button class="nav-item ${current === 'camplot' ? 'active' : ''}" data-view="camplot" onclick="App.navigate('camplot')${clickSuffix}" title="8. CAMPLOT (118 Broadcast Scenarios)">
          <span class="nav-icon material-symbols-outlined" style="color:#f59e0b;">videocam</span>
          <span class="nav-item-text">CAMPLOT</span>
          ${this.getModuleBadge('camplot')}
        </button>
        <div style="margin: 10px 12px; border-top: 1px solid var(--surface-border);"></div>
        <button class="nav-item ${current === 'landing' ? 'active' : ''}" data-view="landing" onclick="App.navigate('landing')${clickSuffix}" title="Beranda Suite">
          <span class="nav-icon material-symbols-outlined" style="color:var(--primary-amber);">home</span>
          <span class="nav-item-text">Beranda Suite</span>
        </button>
        <button class="nav-item ${current === 'auth' ? 'active' : ''}" data-view="auth" onclick="App.navigate('auth')${clickSuffix}" title="Masuk / Daftar">
          <span class="nav-icon material-symbols-outlined" style="color:var(--accent-cyan);">login</span>
          <span class="nav-item-text">Masuk / Daftar</span>
        </button>
      `;
    }

    return `
      <span class="sidebar-section-label">Workspace</span>
      <button class="nav-item ${current === 'dashboard' ? 'active' : ''}" data-view="dashboard" onclick="App.navigate('dashboard')${clickSuffix}" title="Dashboard">
        <span class="nav-icon material-symbols-outlined" style="color:var(--primary-amber);">space_dashboard</span>
        <span class="nav-item-text">Dashboard</span>
      </button>
      <button class="nav-item ${current === 'projects' ? 'active' : ''}" data-view="projects" onclick="App.navigate('projects')${clickSuffix}" title="Manajemen Proyek">
        <span class="nav-icon material-symbols-outlined" style="color:#60a5fa;">folder_open</span>
        <span class="nav-item-text">Manajemen Proyek</span>
      </button>

      <span class="sidebar-section-label">Aplikasi Produksi</span>

      <!-- 1. EVENT MANAGEMENT with Submenu Accordion -->
      <div class="nav-item-dropdown ${current === 'rundown' || current === 'budget' ? 'open active' : ''}" id="${dropdownId}">
        <div class="nav-item-dropdown-header" onclick="App.toggleNavDropdown('${dropdownId}')" title="1. EVENT MANAGEMENT (Klik untuk Pilihan Menu)">
          <div class="nav-item-dropdown-left">
            <span class="nav-icon material-symbols-outlined" style="color:#10b981;">view_timeline</span>
            <span class="nav-item-text" style="color:#ffffff; font-weight:700;">EVENT MANAGEMENT</span>
          </div>
          <span class="material-symbols-outlined nav-chevron">expand_more</span>
        </div>
        <div class="nav-sub-menu">
          <button class="nav-sub-item ${current === 'rundown' && (!window.RundownView || RundownView.currentMode === 'portal') ? 'active' : ''}" onclick="App.navigateEventFlowMode('portal')${clickSuffix}" title="Portal Ringkasan">
            <span class="material-symbols-outlined" style="color:#60a5fa;">hub</span>
            <span>Portal Ringkasan</span>
          </button>
          <button class="nav-sub-item ${current === 'budget' || (current === 'rundown' && window.RundownView && RundownView.currentMode === 'budget') ? 'active' : ''}" onclick="App.navigateEventFlowMode('budget')${clickSuffix}" title="Budget Event">
            <span class="material-symbols-outlined" style="color:#38bdf8;">payments</span>
            <span>Budget & Keuangan</span>
          </button>
          <button class="nav-sub-item ${current === 'rundown' && window.RundownView && RundownView.currentMode === 'rundown' && (!RundownView.rundownSubView || RundownView.rundownSubView === 'table') ? 'active' : ''}" onclick="App.navigateEventFlowMode('table')${clickSuffix}" title="Tabel Rundown">
            <span class="material-symbols-outlined" style="color:#34d399;">table_rows</span>
            <span>Tabel Rundown</span>
          </button>
          <button class="nav-sub-item ${current === 'rundown' && window.RundownView && RundownView.rundownSubView === 'mc' ? 'active' : ''}" onclick="App.navigateEventFlowMode('mc')${clickSuffix}" title="Studio Teks MC">
            <span class="material-symbols-outlined" style="color:#f59e0b;">mic</span>
            <span>Studio Teks MC</span>
          </button>
          <button class="nav-sub-item ${current === 'rundown' && window.RundownView && RundownView.rundownSubView === 'live' ? 'active' : ''}" onclick="App.navigateEventFlowMode('live')${clickSuffix}" title="Output Live (Showcaller HUD)">
            <span class="material-symbols-outlined" style="color:#ef4444;">sensors</span>
            <span>Output Live HUD</span>
          </button>
        </div>
      </div>

      <!-- 2. STAGE TIMER -->
      <button class="nav-item ${current === 'stagetimer' ? 'active' : ''}" data-view="stagetimer" onclick="App.navigate('stagetimer')${clickSuffix}" title="2. STAGE TIMER">
        <span class="nav-icon material-symbols-outlined" style="color:#ec4899;">timer</span>
        <span class="nav-item-text">STAGE TIMER</span>
        ${this.getModuleBadge('stagetimer')}
      </button>

      <!-- 3. SCORE BOARD -->
      <button class="nav-item ${current === 'scoreboard' ? 'active' : ''}" data-view="scoreboard" onclick="App.navigate('scoreboard')${clickSuffix}" title="3. SCORE BOARD">
        <span class="nav-icon material-symbols-outlined" style="color:#22c55e;">leaderboard</span>
        <span class="nav-item-text">SCORE BOARD</span>
        ${this.getModuleBadge('scoreboard')}
      </button>

      <!-- 4. VENUE PLAN -->
      <button class="nav-item ${current === 'venueplanner' ? 'active' : ''}" data-view="venueplanner" onclick="App.navigate('venueplanner')${clickSuffix}" title="4. VENUE PLAN">
        <span class="nav-icon material-symbols-outlined" style="color:#3b82f6;">architecture</span>
        <span class="nav-item-text">VENUE PLAN</span>
        ${this.getModuleBadge('venueplanner')}
      </button>

      <!-- 5. WIRE LIVE -->
      <button class="nav-item ${current === 'livesetup' ? 'active' : ''}" data-view="livesetup" onclick="App.navigate('livesetup')${clickSuffix}" title="5. WIRE LIVE">
        <span class="nav-icon material-symbols-outlined" style="color:#06b6d4;">settings_ethernet</span>
        <span class="nav-item-text">WIRE LIVE</span>
        ${this.getModuleBadge('livesetup')}
      </button>

      <!-- 6. STUDIO SETUP -->
      <button class="nav-item ${current === 'studioplanner' ? 'active' : ''}" data-view="studioplanner" onclick="App.navigate('studioplanner')${clickSuffix}" title="6. STUDIO SETUP">
        <span class="nav-icon material-symbols-outlined" style="color:#eab308;">wb_iridescent</span>
        <span class="nav-item-text">STUDIO SETUP</span>
        ${this.getModuleBadge('studioplanner')}
      </button>

      <!-- 7. BUILD PC -->
      <button class="nav-item ${current === 'pcbuild' ? 'active' : ''}" data-view="pcbuild" onclick="App.navigate('pcbuild')${clickSuffix}" title="7. BUILD PC">
        <span class="nav-icon material-symbols-outlined" style="color:#a855f7;">memory</span>
        <span class="nav-item-text">BUILD PC</span>
        ${this.getModuleBadge('pcbuild')}
      </button>

      <!-- 8. CAMPLOT -->
      <button class="nav-item ${current === 'camplot' ? 'active' : ''}" data-view="camplot" onclick="App.navigate('camplot')${clickSuffix}" title="8. CAMPLOT">
        <span class="nav-icon material-symbols-outlined" style="color:#f59e0b;">videocam</span>
        <span class="nav-item-text">CAMPLOT</span>
        ${this.getModuleBadge('camplot')}
      </button>

      <!-- 9. CMS — Pusat Kendali (Admin: full, User: profile only) -->
      <span class="sidebar-section-label">Pusat Kendali Mose</span>
      <button class="nav-item ${current === 'cms' ? 'active' : ''}" data-view="cms" onclick="App.navigate('cms')${clickSuffix}" title="CMS — Pusat Kendali Mose">
        <span class="nav-icon material-symbols-outlined" style="color:#d4af37;">dataset</span>
        <span class="nav-item-text">${isAdmin ? 'PUSAT KENDALI' : 'AKUN SAYA'}</span>
        ${isAdmin ? `<span style="background:#d4af37;color:#000;font-size:8px;font-weight:800;padding:1px 5px;border-radius:3px;flex-shrink:0;">CMS</span>` : ''}
      </button>

      ${isAdmin ? `
        <span class="sidebar-section-label">Administrasi</span>
        <button class="nav-item ${current === 'admin' ? 'active' : ''}" data-view="admin" onclick="App.navigate('admin')${clickSuffix}" title="Konsol Admin">
          <span class="nav-icon material-symbols-outlined" style="color:var(--primary-amber);">admin_panel_settings</span>
          <span class="nav-item-text">Konsol Admin</span>
        </button>
      ` : ''}
    `;
  },


  render() {
    const root = document.getElementById('app');
    if (!root) return;

    const user = AppState.currentUser;
    const isLoggedIn = !!user;
    const isAdmin = user?.role === 'admin';
    const isOutput = this.isOutputView();

    const currentUrlParams = new URLSearchParams(window.location.search);
    let currentHashParams = new URLSearchParams();
    if (window.location.hash && window.location.hash.includes('?')) {
      currentHashParams = new URLSearchParams(window.location.hash.split('?')[1]);
    }
    const currentPathMatch = window.location.pathname.match(/^\/r\/([^\/]+)(?:\/([^\/]+))?/);
    const currentPathRoomId = currentPathMatch ? currentPathMatch[1] : null;

    const reqMode = currentUrlParams.get('mode') || currentHashParams.get('mode');
    const activeStagetimerMode = (window.StageTimerView && window.StageTimerView.activeView) || reqMode || 'dashboard';
    const isStandaloneDisplay = activeStagetimerMode === 'speaker' || activeStagetimerMode === 'viewer' || activeStagetimerMode === 'moderator' || activeStagetimerMode === 'obs' || activeStagetimerMode === 'fullscreen';
    const isDirectExternalRoom = !!currentPathRoomId && activeStagetimerMode !== 'dashboard';
    const isStagetimerFullscreen = AppState.currentView === 'stagetimer' && (isStandaloneDisplay || isDirectExternalRoom);

    const rawHash = (window.location.hash || '').replace('#/', '').replace('#', '').trim().toLowerCase();
    const hashClean = rawHash.split('?')[0];

    // If guest attempts to access internal view, strictly force auth page without sidebar
    if (!isLoggedIn && AppState.currentView !== 'landing' && AppState.currentView !== 'auth' && !isOutput && !isStagetimerFullscreen) {
      AppState.currentView = 'auth';
    }

    if (hashClean === 'auth' || hashClean === 'login') {
      AppState.currentView = 'auth';
    }

    const current = AppState.currentView;
    const project = AppState.currentProject || { title: 'Global Tech Summit 2026' };

    const isLandingPage = current === 'landing';
    const isAuthPage = current === 'auth' || hashClean === 'auth' || hashClean === 'login';
    const isEventFlowOutput = isOutput;

    // Fullscreen Standalone View for EventFlow Output (MC Prompter & Live HUD) - STRICTLY NO SCROLL
    if (isEventFlowOutput) {
      document.documentElement.classList.remove('page-scrollable');
      document.body.classList.remove('page-scrollable');
      document.body.classList.add('ef-output-active');
      root.innerHTML = `
        <div class="ef-output-fullscreen">
          <main id="viewport-container" style="width:100%; height:100%; margin:0; padding:0; overflow:hidden;">
          </main>
        </div>
      `;
      this.renderActiveView();
      return;
    } else {
      document.body.classList.remove('ef-output-active');
    }

    // Fullscreen Standalone View for Stage Timer Overlay / Controller modes
    if (isStagetimerFullscreen) {
      document.documentElement.classList.remove('page-scrollable');
      document.body.classList.remove('page-scrollable');
      const isScrollable = activeStagetimerMode !== 'obs';
      root.innerHTML = `
        <div style="width:100vw; height:100vh; overflow-y:${isScrollable ? 'auto' : 'hidden'}; overflow-x:hidden; background:${activeStagetimerMode === 'obs' ? 'transparent' : '#08090d'}; margin:0; padding:0; position:fixed; top:0; left:0; z-index:99999;">
          <main id="viewport-container" style="width:100%; min-height:100%; margin:0; padding:0;">
          </main>
        </div>
      `;
      this.renderActiveView();
      return;
    }

    // Full-Width Landing Page (No Left Sidebar Menu)
    if (isLandingPage) {
      // Unlock native browser scrolling for landing page via page-scrollable class
      document.documentElement.classList.add('page-scrollable');
      document.body.classList.add('page-scrollable');
      document.documentElement.style.overflow = '';
      document.documentElement.style.height = '';
      document.body.style.overflow = '';
      document.body.style.height = '';
      root.style.overflow = '';
      root.style.height = '';
      root.style.flexDirection = '';

      root.innerHTML = `
        <div style="width:100%; min-height:100vh; background:var(--surface-bg, #08080a); color:var(--text-primary);">
          <!-- Top Header for Landing Page -->
          <header class="top-topbar landing-topbar-header" style="border-bottom:1px solid var(--surface-border); padding:0 20px; height:54px; display:flex; justify-content:space-between; align-items:center; background:rgba(8,8,10,0.96); backdrop-filter:blur(10px); position:sticky; top:0; z-index:1000; overflow:hidden;">
            <div class="topbar-left" style="cursor:pointer; display:flex; align-items:center; gap:10px; flex-shrink:0;" onclick="App.handleBrandClick()">
              <div class="brand-badge-logo" style="width:34px; height:34px; font-weight:800; border-radius:8px; background:linear-gradient(135deg, var(--primary-amber), #fbbf24); color:#000; display:flex; align-items:center; justify-content:center; font-family:var(--font-display); font-size:14px; flex-shrink:0;">CP</div>
              <div class="landing-brand-text" style="display:flex; flex-direction:column;">
                <span style="font-family:var(--font-display); font-size:15px; font-weight:800; color:var(--text-primary); letter-spacing:0.03em; white-space:nowrap;">STUDIO OS</span>
                <span class="landing-brand-sub" style="font-size:9px; color:var(--text-muted); font-family:var(--font-mono); white-space:nowrap;">EVENT MANAGEMENT · BROADCAST SUITE</span>
              </div>
            </div>
            <div class="topbar-right" style="display:flex; align-items:center; gap:6px; flex-wrap:nowrap; overflow:hidden; min-width:0; flex-shrink:1;">
              <button class="btn btn-secondary btn-sm landing-nav-btn" onclick="App.navigate('rundown')" style="display:flex; align-items:center; gap:5px; border-color:rgba(16,185,129,0.4); white-space:nowrap; flex-shrink:0;">
                <span class="material-symbols-outlined" style="color:#10b981; font-size:15px;">view_timeline</span>
                <span class="landing-btn-label">EVENT MANAGEMENT</span>
              </button>
              <button class="btn btn-secondary btn-sm landing-nav-btn" onclick="App.navigate('camplot')" style="display:flex; align-items:center; gap:5px; border-color:rgba(245,158,11,0.4); white-space:nowrap; flex-shrink:0;">
                <span class="material-symbols-outlined" style="color:#f59e0b; font-size:15px;">videocam</span>
                <span class="landing-btn-label">CAMPLOT</span>
              </button>
              <button class="btn btn-secondary btn-sm landing-nav-btn" onclick="App.navigate('scoreboard')" style="display:flex; align-items:center; gap:5px; border-color:rgba(34,197,94,0.4); white-space:nowrap; flex-shrink:0;">
                <span class="material-symbols-outlined" style="color:#22c55e; font-size:15px;">leaderboard</span>
                <span class="landing-btn-label">SCORE BOARD</span>
              </button>
              ${isLoggedIn ? `
                <div class="landing-user-badge" style="display:flex; align-items:center; gap:6px; background:var(--surface-ground); padding:5px 10px; border-radius:6px; border:1px solid var(--surface-border); flex-shrink:0;">
                  <span class="material-symbols-outlined" style="color:${isAdmin ? 'var(--primary-amber)' : 'var(--accent-cyan)'}; font-size:15px;">${isAdmin ? 'admin_panel_settings' : 'account_circle'}</span>
                  <span class="landing-btn-label" style="font-weight:600; font-size:12px; color:#fff; white-space:nowrap;">${user.name}</span>
                </div>
                <button class="btn btn-primary btn-sm" onclick="App.navigate('dashboard')" style="display:flex; align-items:center; gap:5px; white-space:nowrap; flex-shrink:0;">
                  <span class="material-symbols-outlined" style="font-size:15px;">space_dashboard</span>
                  <span class="landing-btn-label">Dashboard</span>
                </button>
                <button class="btn btn-secondary btn-sm" onclick="App.logout()" title="Keluar" style="flex-shrink:0; padding:5px 8px;">
                  <span class="material-symbols-outlined" style="font-size:14px;">logout</span>
                </button>
              ` : `
                <button class="btn btn-secondary btn-sm" onclick="App.navigate('auth')" style="white-space:nowrap; flex-shrink:0;">Masuk</button>
                <button class="btn btn-primary btn-sm" onclick="App.navigate('auth')" style="white-space:nowrap; flex-shrink:0;">Daftar Akun</button>
              `}
            </div>
          </header>
          <!-- Landing View Content -->
          <main id="viewport-container" style="width:100%; overflow-x:hidden;">
          </main>
        </div>
      `;
      this.renderActiveView();
      return;
    }

    // Full-Width Auth Page (Strictly NO Left Sidebar Menu, Login Only)
    if (isAuthPage) {
      document.documentElement.classList.add('page-scrollable');
      document.body.classList.add('page-scrollable');
      document.documentElement.style.overflow = '';
      document.documentElement.style.height = '';
      document.body.style.overflow = '';
      document.body.style.height = '';
      root.style.overflow = '';
      root.style.height = '';
      root.style.flexDirection = '';

      root.innerHTML = `
        <div style="width:100%; min-height:100vh; background:var(--surface-bg, #08080a); color:var(--text-primary); display:flex; flex-direction:column;">
          <!-- Top Header for Auth Page -->
          <header class="top-topbar" style="border-bottom:1px solid var(--surface-border); padding:14px 28px; display:flex; justify-content:space-between; align-items:center; background:rgba(8,8,10,0.95); backdrop-filter:blur(10px); position:sticky; top:0; z-index:1000;">
            <div class="topbar-left" style="cursor:pointer; display:flex; align-items:center; gap:12px;" onclick="App.navigate('landing')">
              <div class="brand-badge-logo" style="width:34px; height:34px; font-weight:800; border-radius:8px; background:linear-gradient(135deg, var(--primary-amber), #fbbf24); color:#000; display:flex; align-items:center; justify-content:center; font-family:var(--font-display); font-size:14px;">CP</div>
              <div style="display:flex; flex-direction:column;">
                <span style="font-family:var(--font-display); font-size:16px; font-weight:800; color:var(--text-primary); letter-spacing:0.03em;">STUDIO OS</span>
                <span style="font-size:9.5px; color:var(--text-muted); font-family:var(--font-mono);">EVENT MANAGEMENT · BROADCAST SUITE</span>
              </div>
            </div>
            <div class="topbar-right" style="display:flex; align-items:center; gap:12px;">
              <button class="btn btn-secondary btn-sm" onclick="App.navigate('landing')" style="display:flex; align-items:center; gap:6px;">
                <span class="material-symbols-outlined" style="font-size:16px;">arrow_back</span>
                <span>Kembali ke Beranda</span>
              </button>
            </div>
          </header>
          <!-- Auth View Content (NO SIDEBAR, PURE LOGIN/REGISTER ONLY) -->
          <main id="viewport-container" style="flex:1; width:100%; display:flex; align-items:center; justify-content:center; padding:0; margin:0;">
          </main>
        </div>
      `;
      this.renderActiveView();
      return;
    }

    // Re-lock scroll for sidebar layout views
    document.documentElement.classList.remove('page-scrollable');
    document.body.classList.remove('page-scrollable');
    document.documentElement.style.overflow = '';
    document.documentElement.style.height = '';
    document.body.style.overflow = '';
    document.body.style.height = '';
    root.style.overflow = '';
    root.style.height = '';
    root.style.flexDirection = '';

    root.innerHTML = `
      <!-- LEFT SIDEBAR: Desktop Navigation -->
      <aside class="app-sidebar ${AppState.sidebarCollapsed ? 'collapsed' : ''}" id="app-sidebar">
        <!-- Brand -->
        <div class="sidebar-brand" onclick="App.handleBrandClick()">
          <div class="brand-badge-logo">CP</div>
          <div class="sidebar-brand-text">
            <span class="brand-title">STUDIO OS</span>
            <span class="brand-subtitle">EVENT MANAGEMENT · BROADCAST SUITE</span>
          </div>
        </div>

        <!-- Active Project Pill -->
        ${isLoggedIn ? `
          <div class="sidebar-project-pill" onclick="App.navigate('projects')" title="Beralih Proyek">
            <span class="material-symbols-outlined" style="color:var(--primary-amber); font-size:15px; flex-shrink:0;">folder</span>
            <span class="proj-label">Proyek:</span>
            <span class="proj-name">${project.title}</span>
          </div>
        ` : ''}

        <!-- Navigation -->
        <nav class="sidebar-nav">
          ${this.getSidebarNavHtml(false)}
        </nav>

        <!-- Bottom: WS Status + User (no toggle button) -->
        <div class="sidebar-bottom">
          <div class="sidebar-ws-status" data-ws-indicator id="ws-status-indicator" title="Koneksi: LIVE SYNC">
            <span class="status-dot"></span>
            <span class="ws-status-text" style="color:var(--sync-emerald);">LIVE</span>
          </div>
          ${isLoggedIn ? `
            <div class="sidebar-user-info" title="${user.name} (${user.role})">
              <span class="material-symbols-outlined" style="color:${isAdmin ? 'var(--primary-amber)' : 'var(--accent-cyan)'}; font-size:18px; flex-shrink:0;">
                ${isAdmin ? 'admin_panel_settings' : 'account_circle'}
              </span>
              <span class="sidebar-user-name">${user.name}</span>
              <span class="role-tag ${user.role}">${user.role}</span>
            </div>
          ` : ''}
        </div>
      </aside>

      <!-- MOBILE NAVIGATION DRAWER & BACKDROP -->
      <div class="mobile-drawer-backdrop ${AppState.mobileDrawerOpen ? 'open' : ''}" onclick="App.toggleMobileDrawer(false)"></div>
      <aside class="mobile-nav-drawer ${AppState.mobileDrawerOpen ? 'open' : ''}" id="mobile-nav-drawer">
        <div class="mobile-drawer-header">
          <div class="sidebar-brand" onclick="App.handleBrandClick(); App.toggleMobileDrawer(false);" style="border:none; padding:0;">
            <div class="brand-badge-logo">CP</div>
            <div class="sidebar-brand-text">
              <span class="brand-title">STUDIO OS</span>
              <span class="brand-subtitle">EVENT MANAGEMENT · BROADCAST SUITE</span>
            </div>
          </div>
          <button class="mobile-drawer-close-btn" onclick="App.toggleMobileDrawer(false)" aria-label="Tutup Menu">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>

        ${isLoggedIn ? `
          <div class="sidebar-project-pill" onclick="App.navigate('projects'); App.toggleMobileDrawer(false);" title="Beralih Proyek">
            <span class="material-symbols-outlined" style="color:var(--primary-amber); font-size:15px; flex-shrink:0;">folder</span>
            <span class="proj-label">Proyek:</span>
            <span class="proj-name">${project.title}</span>
          </div>
        ` : ''}

        <nav class="mobile-drawer-nav">
          ${this.getSidebarNavHtml(true)}
        </nav>

        <div class="mobile-drawer-footer">
          <div class="sidebar-ws-status" data-ws-indicator>
            <span class="status-dot"></span>
            <span class="ws-status-text" style="color:var(--sync-emerald);">LIVE</span>
          </div>
          ${isLoggedIn ? `
            <div class="sidebar-user-info" title="${user.name} (${user.role})">
              <span class="material-symbols-outlined" style="color:${isAdmin ? 'var(--primary-amber)' : 'var(--accent-cyan)'}; font-size:18px; flex-shrink:0;">
                ${isAdmin ? 'admin_panel_settings' : 'account_circle'}
              </span>
              <span class="sidebar-user-name">${user.name}</span>
              <span class="role-tag ${user.role}">${isAdmin ? 'ADMINISTRATOR' : 'TECHNICAL CREW'}</span>
            </div>
          ` : ''}
        </div>
      </aside>

      <!-- RIGHT: Top bar + viewport -->
      <div class="app-content-col">
        <!-- Slim Top Bar -->
        <header class="top-topbar">
          <div class="topbar-left">
            <!-- Mobile Menu Toggle Button (Hamburger icon) -->
            <button class="mobile-menu-btn" id="mobile-nav-toggle" onclick="App.toggleMobileDrawer()" title="Menu Navigasi" aria-label="Buka Menu">
              <span class="material-symbols-outlined">menu</span>
            </button>
            <!-- High-Visibility Real-time Animated Clock (Google Synced & PopLayout) -->
            ${window.AnimatedClock ? AnimatedClock.getTopbarHtml() : `
              <div class="studio-topbar-clock" id="studio-topbar-clock" title="Jam Siaran Master WIB">
                <span class="material-symbols-outlined stc-icon">schedule</span>
                <span style="font-family:var(--font-mono); font-weight:800; color:#fff; font-size:13px;" data-timecode>--:--:--</span>
                <span class="stc-tz">WIB</span>
              </div>
            `}
            ${isLoggedIn ? `
              <div class="telemetry-pill" data-ws-indicator>
                <span class="status-dot"></span>
                <span style="color:var(--sync-emerald);">LIVE SYNC</span>
              </div>
            ` : ''}
          </div>
          <div class="topbar-right">
            ${isLoggedIn ? `
              <div class="user-badge" title="${user.name} (${user.role})" style="display:flex; align-items:center; gap:8px;">
                <span class="material-symbols-outlined" style="color:${isAdmin ? 'var(--primary-amber)' : 'var(--accent-cyan)'}; font-size:16px;">
                  ${isAdmin ? 'admin_panel_settings' : 'account_circle'}
                </span>
                <span class="user-badge-name" style="font-weight:600; font-size:12.5px;">${user.name}</span>
                <span class="role-tag ${user.role}" style="font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:4px; ${isAdmin ? 'background:rgba(245,158,11,0.18); color:#f59e0b; border:1px solid rgba(245,158,11,0.4);' : 'background:rgba(6,182,212,0.15); color:#06b6d4; border:1px solid rgba(6,182,212,0.3);'}">
                  ${isAdmin ? 'ADMINISTRATOR' : 'TECHNICAL CREW'}
                </span>
              </div>
              <button class="btn btn-secondary btn-sm topbar-logout-btn" onclick="App.logout()" title="Keluar dari Sesi" style="display:flex; align-items:center; gap:5px;">
                <span class="material-symbols-outlined" style="font-size:14px;">logout</span>
                <span style="font-size:11px; font-weight:600;">Keluar</span>
              </button>
            ` : `
              <button class="btn btn-secondary btn-sm" onclick="App.navigate('auth')">Masuk</button>
              <button class="btn btn-primary btn-sm" onclick="App.navigate('auth')">Daftar Akun</button>
            `}
          </div>
        </header>

        <!-- Main Scrollable Viewport -->
        <main class="main-viewport" id="viewport-container" style="flex:1 1 0; min-height:0; overflow-y:auto; overflow-x:hidden; width:100%; display:flex; flex-direction:column;">
          <!-- View rendered here -->
        </main>
      </div>
    `;

    this.renderActiveView();
  },

  async renderActiveView() {
    const container = document.getElementById('viewport-container');
    if (!container) return;

    const view = AppState.currentView;
    let html = '';

    // Auth guard for protected workspace views
    const isOutput = this.isOutputView();
    if (!AppState.currentUser && view !== 'landing' && view !== 'auth' && view !== 'camplot' && view !== 'scoreboard' && !isOutput && !(view === 'stagetimer' && (window.location.hash.includes('roomId') || window.location.pathname.startsWith('/r/')))) {
      AppState.currentView = 'auth';
      this.render();
      return;
    }

    try {
      if (view === 'landing') {
        html = LandingView.render();
      } else if (view === 'auth') {
        html = AuthView.render();
      } else if (view === 'dashboard') {
        html = await DashboardView.render();
      } else if (view === 'projects') {
        html = await ProjectsView.render();
      } else if (view === 'admin') {
        html = await AdminView.render();
      } else if (view === 'camplot') {
        html = CamplotView.render();
      } else if (view === 'livesetup') {
        html = LiveSetupView.render();
      } else if (view === 'pcbuild') {
        html = PcBuildView.render();
      } else if (view === 'rundown') {
        const raw = (window.location.hash || '') + (window.location.search || '');
        if (window.RundownView) {
          if (raw.includes('output=live') || raw.includes('view=output-live')) {
            RundownView.rundownSubView = 'output-live';
          } else if (raw.includes('output=mc') || raw.includes('view=output-mc') || raw.includes('/mc-view/')) {
            RundownView.rundownSubView = 'output-mc';
          }
        }
        html = RundownView.render();
      } else if (view === 'budget') {
        if (window.RundownView) RundownView.currentMode = 'budget';
        html = RundownView.render();
      } else if (view === 'stagetimer') {
        html = StageTimerView.render();
      } else if (view === 'studioplanner') {
        html = StudioPlannerView.render();
      } else if (view === 'venueplanner') {
        html = VenuePlannerView.render();
      } else if (view === 'scoreboard') {
        html = window.ScoreBoardView ? ScoreBoardView.render() : `
          <div style="padding:48px 24px; text-align:center; max-width:700px; margin:40px auto;">
            <div style="width:64px; height:64px; border-radius:16px; background:linear-gradient(135deg,#22c55e22,#16a34a22); border:1px solid #22c55e44; display:flex; align-items:center; justify-content:center; margin:0 auto 20px;">
              <span class="material-symbols-outlined" style="font-size:34px; color:#22c55e;">leaderboard</span>
            </div>
            <h2 style="font-family:var(--font-display); font-size:22px; font-weight:800; color:var(--text-primary); margin-bottom:10px;">Score Board</h2>
            <p style="color:var(--text-secondary); font-size:14px; line-height:1.6; margin-bottom:24px;">Papan skor real-time untuk kompetisi, kuis, dan scoring live event. Modul ini sedang dalam pengembangan aktif.<br><br>Hubungi tim MOSE untuk mengaktifkan fitur ini di instance Anda.</p>
            <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
              <button class="btn btn-primary" onclick="App.navigate('dashboard')"><span class="material-symbols-outlined" style="font-size:16px;">arrow_back</span> Kembali ke Dashboard</button>
              <button class="btn btn-secondary" onclick="App.navigate('rundown')"><span class="material-symbols-outlined" style="font-size:16px;">view_timeline</span> EVENT MANAGEMENT</button>
            </div>
          </div>
        `;
      } else if (view === 'cms') {
        html = window.CMSView ? CMSView.render() : '<div style="padding:40px; color:#fff;">Memuat CMS...</div>';
      }


      // ── Per-view overflow management (Stage Timer pattern for ALL views) ──
      // Views with iframe content: no outer scroll (iframe handles scroll internally)
      const iframeViews = ['scoreboard', 'cms', 'stagetimer'];
      // Views that need outer scroll (long content pages)
      const scrollableViews = ['dashboard', 'rundown', 'budget', 'projects', 'admin',
                               'camplot', 'livesetup', 'pcbuild', 'studioplanner', 'venueplanner'];

      if (iframeViews.includes(view)) {
        container.classList.add('scoreboard-active');
        container.style.overflow = 'hidden';
        container.style.display = 'flex';
        container.style.flexDirection = 'column';
      } else if (scrollableViews.includes(view)) {
        container.classList.remove('scoreboard-active');
        // Keep flex column so content fills — scroll only inside
        container.style.overflow = 'auto';
        container.style.display = 'block'; // scrollable block, not flex
      } else {
        container.classList.remove('scoreboard-active');
        container.style.overflow = 'auto';
        container.style.display = 'block';
      }

      container.innerHTML = html;
      if ((view === 'rundown' || view === 'budget') && window.RundownView && typeof RundownView.afterRender === 'function') {
        RundownView.afterRender();
      }
    } catch(err) {
      console.error('[App] Error in renderActiveView:', err);
      container.innerHTML = `
        <div style="padding:48px 24px; color:#f87171; text-align:center; max-width:600px; margin:40px auto; background:#161922; border:1px solid #ef4444; border-radius:12px; box-shadow:0 12px 30px rgba(0,0,0,0.6);">
          <span class="material-symbols-outlined" style="font-size:48px; color:#ef4444; margin-bottom:12px;">error</span>
          <h3 style="margin:0 0 8px 0; font-size:18px; color:#ffffff;">Terjadi Kesalahan Render Tampilan</h3>
          <p style="margin:0 0 16px 0; font-size:13px; color:#9ca3af; font-family:monospace;">${err.message}</p>
          <div style="display:flex; gap:12px; justify-content:center;">
            <button onclick="App.navigate('dashboard')" class="btn btn-primary" style="padding:8px 18px;">
              Kembali ke Dashboard
            </button>
            <button onclick="window.location.reload()" class="btn btn-secondary" style="padding:8px 18px;">
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      `;
    }
  },

  logout() {
    if (window.StudioConfirm) {
      StudioConfirm.show({
        title: 'Konfirmasi Keluar Sesi',
        message: 'Apakah Anda yakin ingin keluar dari sesi kerja Studio OS? Sesi aktif Anda akan ditutup.',
        subtext: 'Pastikan seluruh perubahan naskah MC, tabel rundown, dan data RAB telah disimpan.',
        icon: 'logout',
        type: 'warning',
        confirmText: 'Ya, Keluar Sesi',
        cancelText: 'Batal Kembali'
      }).then(yes => {
        if (yes) {
          this._executeLogout();
        }
      });
      return;
    }
    this._executeLogout();
  },

  _executeLogout() {
    API.setToken('');
    AppState.currentUser = null;
    AppState.currentView = 'landing';
    try {
      localStorage.removeItem('studio_auth_token');
      localStorage.removeItem('mose_token');
      localStorage.removeItem('active_view');
      localStorage.removeItem('mose_active_view');
      localStorage.setItem('active_view', 'landing');
      localStorage.setItem('mose_active_view', 'landing');
      sessionStorage.clear();
      window.history.replaceState(null, '', '/');
      window.location.hash = '';
    } catch(e) {}
    Toast.show('Anda telah keluar dari sesi kerja.', 'amber');
    this.render();
  }
};

// Bootstrap on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});

// Real-time SPA Hash Change Routing
window.addEventListener('hashchange', () => {
  const rawHash = window.location.hash ? window.location.hash.replace('#/', '').replace('#', '').trim() : '';
  const view = rawHash.split('?')[0];
  const isOutput = (rawHash.includes('output=mc') || rawHash.includes('output=live') || rawHash.includes('/mc-view/'));

  if (!AppState.currentUser && view !== 'landing' && view !== 'auth' && !isOutput && view !== 'stagetimer') {
    Toast.show('Silakan masuk atau mendaftar terlebih dahulu.', 'amber');
    App.navigate('auth');
    return;
  }

  if (view && view !== AppState.currentView) {
    if (!App.checkModuleAccess(view, isOutput)) {
      window.history.replaceState(null, '', '/#/' + AppState.currentView);
      return;
    }
    App.navigate(view, true);
  }
});
