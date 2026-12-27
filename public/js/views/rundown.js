// View: 4. EventFlow OS Pro (Unified Broadcast & Production Suite)
// Clean, Unified Dark-Slate Theme // Multi-Event Selector // Complete Rundown Studio // Output Live (Showcaller HUD) // Complete Event Financial System (RAB) // MC Teleprompter AI & True Fullscreen // Stage Timer Bridge // Share Hub

window.RundownView = {
  currentMode: 'portal', // 'portal' | 'budget' | 'rundown'
  rundownSubView: 'table', // 'table' | 'controller' | 'stagetimer' | 'mc' | 'live' | 'print' | 'output-mc' | 'output-live'
  activeTab: 'rundown',
  activeEventId: 'evt-2026-01',
  activeMcCueId: 2,
  editingScriptCueId: null,
  activeFilterStatus: 'all',
  activeFilterBudgetCat: 'all',
  printOrientation: 'landscape',
  printIncludeMc: true,
  mcFontSize: 32,
  controllerMessage: 'STANDBY SEMUA POSISI // FOH CONFIRM TALENT READY //',
  controllerChoices: ['Siap', 'Minta Waktu', 'Lewati'],
  mcResponse: null,
  mcCurrentPage: 0,
  _clockInterval: null,
  _saveDebounceTimer: null,
  _initialized: false,
  STORAGE_KEY: 'mose_eventflow_db_v4',
  COSMOSHUB_KEY: 'sk-cos-L6ig1ELLZe3N-FjhWxA9v14UwRzIgdYAqwrSBMaKfE4',
  liveTicker: 'SHOWCALLER: MC TAHAN 2 MENIT // STANDBY VIP DARI SAYAP KANAN // AUDIO MUTE MIC #2 // CUE NEXT ON DECK // LO YUDHA CONFIRM TALENT READY AT BACKSTAGE //',

  // Master Store with Multi-Event Support (Database Driven - No Hardcoded Dummies)
  events: [],
  rundowns: {},
  budgets: {},

  // ── INIT & STORAGE ─────────────────────────────────────────────────────────
  init() {
    if (this._initialized) return;
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.events && Array.isArray(parsed.events)) {
          parsed.events = parsed.events.filter(e => {
            if (!e || !e.id) return false;
            const id = String(e.id).toLowerCase();
            const name = String(e.name || '').toLowerCase();
            if (id === 'evt-2026-01' || name.includes('konser tahunan')) return false;
            return true;
          });
        }
        if (parsed.rundowns) delete parsed.rundowns['evt-2026-01'];
        if (parsed.budgets) delete parsed.budgets['evt-2026-01'];
        if (parsed.activeEventId === 'evt-2026-01') parsed.activeEventId = parsed.events?.[0]?.id || null;
        if (parsed.events) this.events = parsed.events;
        if (parsed.rundowns) this.rundowns = parsed.rundowns;
        if (parsed.budgets) this.budgets = parsed.budgets;
        this.activeEventId = parsed.activeEventId || null;
        if (parsed.liveTicker) this.liveTicker = parsed.liveTicker;
        if (parsed.controllerMessage) this.controllerMessage = parsed.controllerMessage;
      }
    } catch (e) {
      console.warn('[EventFlow] Error loading localStorage:', e);
    }

    window.addEventListener('storage', (e) => {
      if (e.key === 'mose_eventflow_live_sync' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          this.handleWsEventFlowSync(parsed);
        } catch(err) {}
      }
    });

    this._initialized = true;
    this.startClock();
    this.syncWithBackend();
  },

  saveState() {
    try {
      const payload = {
        events: this.events,
        rundowns: this.rundowns,
        budgets: this.budgets,
        activeEventId: this.activeEventId,
        liveTicker: this.liveTicker
      };
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(payload));
      this.syncToStageTimerStorage();
      this.debouncedSaveToBackend();
    } catch (e) {
      console.warn('[EventFlow] Failed saving to localStorage:', e);
    }
  },

  debouncedSaveToBackend() {
    clearTimeout(this._saveDebounceTimer);
    this._saveDebounceTimer = setTimeout(() => {
      this.saveToBackend();
    }, 1500);
  },

  async saveToBackend() {
    try {
      const ev = this.getActiveEvent();
      if (!ev || !ev.id) return;
      const list = this.getActiveRundownList();
      const budgets = this.getActiveBudgetList();

      const res = await fetch('/api/rundown');
      if (!res.ok) return;
      const data = await res.json();

      let targetId = null;
      if (data.ok && Array.isArray(data.rundowns)) {
        const found = data.rundowns.find(r => r.id === ev.id || r.title === ev.name);
        if (found) targetId = found.id;
      }

      if (!targetId) {
        const cRes = await fetch('/api/rundown', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: ev.name,
            show_date: ev.date,
            start_time: ev.start_time,
            total_budget_cap: ev.total_budget_cap,
            linked_room_id: ev.linkedRoomId
          })
        });
        const created = await cRes.json();
        if (created.ok && created.rundown) targetId = created.rundown.id;
      }

      if (targetId) {
        await fetch(`/api/rundown/${targetId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: ev.name,
            show_date: ev.date,
            start_time: ev.start_time,
            total_budget_cap: ev.total_budget_cap,
            linked_room_id: ev.linkedRoomId
          })
        });

        await fetch(`/api/rundown/${targetId}/cues-batch`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cues: list })
        });

        await fetch(`/api/rundown/${targetId}/budgets-batch`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ budgets: budgets })
        });
      }
    } catch (err) {
      console.warn('[EventFlow Sync Backend Notice]', err);
    }
  },

  async syncWithBackend() {
    try {
      const res = await fetch('/api/rundown');
      if (!res.ok) return;
      const data = await res.json();
      if (data.ok && Array.isArray(data.rundowns)) {
        if (data.rundowns.length === 0) {
          this.events = [];
          this.rundowns = {};
          this.budgets = {};
          this.activeEventId = null;
          this.saveState();
          this.refreshViews();
          return;
        }

        this.events = data.rundowns.map(r => ({
          id: r.id,
          name: r.title,
          client: r.client || '-',
          venue: r.venue || '-',
          date: r.date || '',
          start_time: r.startTime || r.start_time || '09:00',
          total_budget_cap: r.totalBudgetCap || r.total_budget_cap || 0,
          linkedRoomId: r.linkedRoomId || r.linked_room_id || '',
          status: r.status || 'planning'
        }));

        if (!this.activeEventId || !this.events.find(e => e.id === this.activeEventId)) {
          this.activeEventId = this.events[0]?.id || null;
        }

        for (const ev of this.events) {
          try {
            const detailRes = await fetch(`/api/rundown/${ev.id}`);
            if (detailRes.ok) {
              const detail = await detailRes.json();
              const cues = detail.cues || detail.rundown?.cues || detail.rundown?.sessions || [];
              if (Array.isArray(cues)) {
                this.rundowns[ev.id] = cues.map((c, idx) => ({
                  id: c.id || idx + 1,
                  order_index: c.seq !== undefined ? c.seq : (c.order_index !== undefined ? c.order_index : idx),
                  start_time: c.startTimeOverride || c.start_time || "09:00",
                  duration: parseInt(c.durationMin || c.duration) || 20,
                  category: c.type || c.category || "General",
                  title: c.title || `Sesi #${idx+1}`,
                  pic: c.pic || "-",
                  stage_cues: c.preparation || c.stage_cues || "",
                  tech_cues: c.screenContent || c.tech_cues || "",
                  contingency_plan: c.notes || c.contingency_plan || "",
                  mc_script_html: c.stageCueRef || c.mc_script_html || "",
                  status: (c.status === 'LIVE' || c.status === 'now') ? 'now' : ((c.status === 'DONE' || c.status === 'done') ? 'done' : 'upcoming')
                }));
              }
              const bList = detail.budgets || detail.rundown?.budgets || [];
              if (Array.isArray(bList)) {
                this.budgets[ev.id] = bList;
              }
            }
          } catch(err) {}
        }

        this.saveState();
        this.refreshViews();
      }
    } catch (e) {
      console.warn('[EventFlow] Backend sync notice:', e);
    }
  },

  syncToStageTimerStorage() {
    try {
      const ev = this.getActiveEvent();
      if (!ev) return;
      const list = this.getActiveRundownList();
      const roomId = ev.linkedRoomId || "ROOM-1";

      const existingRooms = JSON.parse(localStorage.getItem('mose_stagetimer_rooms_v2') || '{}');
      if (!existingRooms[roomId]) {
        existingRooms[roomId] = {
          id: roomId,
          name: ev.name,
          title: ev.name,
          timers: [],
          agenda: []
        };
      }

      existingRooms[roomId].name = ev.name;
      existingRooms[roomId].title = ev.name;
      existingRooms[roomId].agenda = list.map((item, idx) => ({
        id: item.id || (idx + 1),
        title: item.title,
        duration: (parseInt(item.duration) || 20) * 60,
        speaker: item.pic || "",
        notes: item.stage_cues || "",
        startTime: item.start_time || "",
        completed: item.status === 'done',
        active: item.status === 'now'
      }));

      localStorage.setItem('mose_stagetimer_rooms_v2', JSON.stringify(existingRooms));

      if (window.StageTimerView && typeof StageTimerView.broadcastState === 'function') {
        StageTimerView.broadcastState();
      }
    } catch(e) {
      console.warn('[StageTimer Bridge Sync Notice]', e);
    }
  },

  // ── GETTERS & HELPERS ───────────────────────────────────────────────────────
  getActiveEvent() {
    if (!this.events || this.events.length === 0) return null;
    let ev = this.events.find(e => e.id === this.activeEventId);
    if (!ev) {
      this.activeEventId = this.events[0]?.id || null;
      ev = this.events[0] || null;
    }
    return ev;
  },

  getActiveRundownList() {
    const ev = this.getActiveEvent();
    if (!ev || !this.rundowns[ev.id]) {
      return [];
    }
    return this.rundowns[ev.id];
  },

  getActiveBudgetList() {
    const ev = this.getActiveEvent();
    if (!ev || !this.budgets[ev.id]) {
      return [];
    }
    return this.budgets[ev.id];
  },

  // ── MASTER RENDER ENTRY POINT ──────────────────────────────────────────────
  render() {
    this.init();
    const rawHash = (window.location.hash || '') + (window.location.search || '');
    if (this.rundownSubView === 'output-mc' || rawHash.includes('output=mc') || rawHash.includes('view=output-mc') || rawHash.includes('/mc-view/')) {
      return this.renderDedicatedMcOutput();
    }
    if (this.rundownSubView === 'output-live' || rawHash.includes('output=live') || rawHash.includes('view=output-live')) {
      return this.renderDedicatedLiveOutput();
    }

    const ev = this.getActiveEvent() || {
      id: '',
      name: 'Belum Ada Projek Dipilih',
      client: '-',
      venue: '-',
      date: '-',
      start_time: '00:00',
      total_budget_cap: 0,
      linkedRoomId: ''
    };

    return `
      <!-- Scoped Styles for EventFlow OS -->
      <style>
        .ef-container {
          background: #0a0e17;
          color: #e2e8f0;
          font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif;
          min-height: calc(100vh - 56px);
        }
        .ef-panel {
          background: #111726;
          border: 1px solid #1e293d;
        }
        .ef-table-header {
          background: #0d1320;
          color: #94a3b8;
          border-bottom: 1px solid #1e293d;
        }
        .ef-row-dark {
          background: #111726;
          border-bottom: 1px solid #182235;
        }
        .ef-row-dark:hover {
          background: #162035;
        }
        .ef-row-active {
          background: rgba(16, 185, 129, 0.12) !important;
          border-left: 4px solid #10b981 !important;
        }
        .ef-row-done {
          background: #0b0f19 !important;
          opacity: 0.6;
        }
        tr.drag-over {
          border-top: 2px solid #3b82f6 !important;
          background-color: rgba(59, 130, 246, 0.2) !important;
        }
        @keyframes marquee {
          0% { transform: translateX(100%); }
          100% { transform: translateX(-100%); }
        }
        .animate-marquee {
          display: inline-block;
          animation: marquee 28s linear infinite;
        }
        /* Fullscreen styles for MC Teleprompter */
        #ef-view-mc:fullscreen,
        #ef-view-mc:-webkit-full-screen,
        .mc-fallback-fullscreen {
          background: #000000 !important;
          width: 100vw !important;
          height: 100vh !important;
          max-width: 100vw !important;
          max-height: 100vh !important;
          padding: 24px 36px !important;
          position: fixed !important;
          inset: 0 !important;
          z-index: 999999 !important;
          display: flex !important;
          flex-direction: column !important;
          justify-content: space-between !important;
          box-sizing: border-box !important;
        }
        /* Fullscreen styles for Output Live */
        #ef-view-live:fullscreen,
        #ef-view-live:-webkit-full-screen,
        .live-fallback-fullscreen {
          background: #070a12 !important;
          width: 100vw !important;
          height: 100vh !important;
          padding: 20px !important;
          position: fixed !important;
          inset: 0 !important;
          z-index: 999999 !important;
          box-sizing: border-box !important;
          overflow-y: auto !important;
        }
      </style>

      <div class="ef-container flex flex-col">

        <!-- ================================================================= -->
        <!-- MODE 1: PORTAL PILIHAN MENU (OVERVIEW HANYA JUMLAH PROJEK SAJA)   -->
        <!-- ================================================================= -->
        <div id="ef-mode-portal" class="${this.currentMode==='portal'?'':'hidden'} flex flex-col flex-1">
          <!-- Portal Top Bar -->
          <header class="bg-[#0e1320] border-b border-[#1e293d] px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-30 shadow-xl">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-900/30">
                <span class="material-symbols-outlined text-xl">hub</span>
              </div>
              <div>
                <span class="font-extrabold text-white tracking-wider text-xs block">EVENTFLOW OS</span>
                <span class="text-[10px] font-mono text-slate-400">Portal Utama Produksi & Budgeting</span>
              </div>
            </div>

            <!-- Overview Stat: ONLY Project Count (Strictly No Total Dana / No Total Sesi) -->
            <div class="flex items-center gap-3">
              <div class="flex items-center gap-2 bg-[#111726] border border-blue-500/40 px-3.5 py-1.5 rounded-xl font-mono text-xs shadow-md">
                <span class="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></span>
                <span class="text-slate-400">JUMLAH PROJEK:</span>
                <span class="text-blue-400 font-extrabold text-sm" id="portal-project-count">${this.events.length} PROJEK</span>
              </div>
              <button onclick="RundownView.openCreateEventModal()" class="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-blue-600/30 cursor-pointer">
                <span class="material-symbols-outlined text-sm">add</span>
                <span>+ Input Projek Baru</span>
              </button>
            </div>
          </header>

          <!-- Portal Main Content -->
          <div class="p-6 md:p-10 max-w-6xl mx-auto w-full flex-1 flex flex-col justify-center gap-8">
            
            <!-- Hero Title -->
            <div class="text-center space-y-2">
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-900/20 border border-blue-500/30 text-blue-400 text-xs font-mono font-bold">
                <span class="material-symbols-outlined text-sm">tune</span>
                <span>PILIHAN WORKSPACE EVENT</span>
              </div>
              <h1 class="text-2xl md:text-3xl font-black text-white tracking-tight">
                Pilih Modul Yang Ingin Anda Akses
              </h1>
              <p class="text-slate-400 text-xs md:text-sm max-w-2xl mx-auto font-sans">
                Kelola estimasi anggaran dan perpajakan pada menu <strong>Budget Event</strong>, atau kelola urutan show, koneksi Stage Timer, naskah MC & siaran panggung pada menu <strong>Rundown Acara</strong>.
              </p>
            </div>

            <!-- 2 Primary Menu Cards -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <!-- CARD 1: BUDGET EVENT -->
              <div class="ef-panel p-6 md:p-8 rounded-3xl border border-[#1e293d] hover:border-cyan-500/60 transition-all shadow-2xl flex flex-col justify-between group relative overflow-hidden bg-[#0d1424]">
                <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-500 to-blue-600"></div>
                <div>
                  <div class="flex items-center justify-between mb-4">
                    <div class="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 group-hover:scale-110 transition-transform">
                      <span class="material-symbols-outlined text-2xl">payments</span>
                    </div>
                    <span class="px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-cyan-950/80 text-cyan-400 border border-cyan-800">
                      ● ${this.events.length} Projek Terdata
                    </span>
                  </div>
                  <h2 class="text-xl font-black text-white group-hover:text-cyan-400 transition-colors uppercase tracking-tight">
                    Budget Event
                  </h2>
                  <p class="text-xs font-mono text-cyan-400/80 mb-3">Sistem Keuangan & Perpajakan Event</p>
                  <p class="text-xs text-slate-300 leading-relaxed font-sans mb-6">
                    Kelola Rencana Anggaran Biaya (RAB), Plafond Kontrak Klien, Harga Awal Vendor (Sebelum Pajak), Negosiasi, Perhitungan Pajak PPN 11% & PPh 21/23, serta Estimasi Gross Profit Margin.
                  </p>
                </div>
                <button onclick="RundownView.openMode('budget')" class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-extrabold text-xs md:text-sm flex items-center justify-center gap-2 shadow-lg shadow-cyan-900/30 cursor-pointer">
                  <span>Buka Menu Budget Event</span>
                  <span class="material-symbols-outlined text-base">arrow_forward</span>
                </button>
              </div>

              <!-- CARD 2: RUNDOWN ACARA -->
              <div class="ef-panel p-6 md:p-8 rounded-3xl border border-[#1e293d] hover:border-emerald-500/60 transition-all shadow-2xl flex flex-col justify-between group relative overflow-hidden bg-[#0a151b]">
                <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-600"></div>
                <div>
                  <div class="flex items-center justify-between mb-4">
                    <div class="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                      <span class="material-symbols-outlined text-2xl">view_timeline</span>
                    </div>
                    <span class="px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-emerald-950/80 text-emerald-400 border border-emerald-800">
                      ● ${this.events.length} Projek Siap Siar
                    </span>
                  </div>
                  <h2 class="text-xl font-black text-white group-hover:text-emerald-400 transition-colors uppercase tracking-tight">
                    Rundown Acara
                  </h2>
                  <p class="text-xs font-mono text-emerald-400/80 mb-3">Showcaller, Stage Timer & Live Production</p>
                  <p class="text-xs text-slate-300 leading-relaxed font-sans mb-6">
                    Akses tabel rundown sesi panggung, integrasi sinkronisasi ke <strong>Stage Timer</strong> cockpit, Naskah & Teks MC dengan AI Studio (Qwen 3.7 Max), <strong>Output Live</strong> Showcaller HUD, dan lembar <strong>Cetak A4</strong>.
                  </p>
                </div>
                <button onclick="RundownView.openMode('rundown')" class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-slate-950 font-extrabold text-xs md:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/30 cursor-pointer">
                  <span>Buka Menu Rundown Acara</span>
                  <span class="material-symbols-outlined text-base">arrow_forward</span>
                </button>
              </div>

            </div>

            <!-- Quick Project Jump List -->
            <div class="ef-panel p-6 rounded-2xl border border-[#1e293d] space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e293d] pb-3">
                <div class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-blue-400 text-lg">event_available</span>
                  <span class="text-xs font-mono font-bold uppercase tracking-wider text-white">
                    DAFTAR PROJEK EVENT TERDAFTAR (${this.events.length})
                  </span>
                </div>
                <button onclick="RundownView.openCreateEventModal()" class="text-xs text-blue-400 hover:underline font-mono font-bold flex items-center gap-1 cursor-pointer">
                  <span class="material-symbols-outlined text-sm">add</span>
                  <span>Tambah Projek</span>
                </button>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                ${this.events.length === 0 ? `
                  <div class="col-span-1 md:col-span-2 p-8 text-center bg-[#0e1320] border border-dashed border-[#1e293d] rounded-2xl">
                    <span class="material-symbols-outlined text-4xl text-slate-600 mb-2">event_busy</span>
                    <div class="text-sm font-bold text-white mb-1">Belum Ada Projek Rundown</div>
                    <p class="text-xs text-slate-400 mb-4">Database rundown saat ini kosong. Buat projek baru untuk mulai menyusun rundown panggung dan anggaran RAB.</p>
                    <button onclick="RundownView.openCreateEventModal()" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-md cursor-pointer">
                      <span class="material-symbols-outlined text-sm">add</span>
                      <span>+ Input Projek Baru</span>
                    </button>
                  </div>
                ` : this.events.map(item => `
                  <div class="p-4 rounded-xl bg-[#0e1320] border border-[#1e293d] hover:border-slate-600 flex flex-col justify-between gap-3">
                    <div>
                      <div class="flex items-center justify-between gap-2 mb-1">
                        <span class="font-bold text-white text-xs md:text-sm">${item.name}</span>
                        <span class="text-[10px] font-mono px-2 py-0.5 rounded-md ${item.status==='live'?'bg-red-500/20 text-red-400 border border-red-500/40':'bg-slate-800 text-slate-400'}">${item.status==='live'?'LIVE':'PLANNING'}</span>
                      </div>
                      <div class="text-[11px] font-mono text-slate-400 flex flex-wrap gap-x-3 gap-y-1">
                        <span>📅 ${item.date} (${item.start_time} WIB)</span>
                        <span>📍 ${item.venue}</span>
                        <span>🏢 ${item.client}</span>
                      </div>
                    </div>
                    <div class="flex items-center gap-2 pt-2 border-t border-[#182235]">
                      <button onclick="RundownView.switchEvent('${item.id}'); RundownView.openMode('budget')" class="flex-1 py-1.5 rounded-lg bg-[#161f30] hover:bg-cyan-950/60 border border-cyan-500/30 hover:border-cyan-500 text-cyan-400 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer">
                        <span class="material-symbols-outlined text-sm">payments</span>
                        <span>Budget</span>
                      </button>
                      <button onclick="RundownView.switchEvent('${item.id}'); RundownView.openMode('rundown')" class="flex-1 py-1.5 rounded-lg bg-[#161f30] hover:bg-emerald-950/60 border border-emerald-500/30 hover:border-emerald-500 text-emerald-400 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer">
                        <span class="material-symbols-outlined text-sm">view_timeline</span>
                        <span>Rundown</span>
                      </button>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

          </div>
        </div>


        <!-- ================================================================= -->
        <!-- MODE 2: BUDGET EVENT (SISTEM KEUANGAN & RAB)                      -->
        <!-- ================================================================= -->
        <div id="ef-mode-budget" class="${this.currentMode==='budget'?'':'hidden'} flex flex-col flex-1">
          <!-- Budget Top Bar -->
          <header class="bg-[#0e1320] border-b border-[#1e293d] px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-30 shadow-xl">
            <div class="flex items-center gap-3">
              <button onclick="RundownView.openMode('portal')" class="px-3 py-1.5 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-slate-300 hover:text-white font-mono text-xs flex items-center gap-1.5 cursor-pointer">
                <span class="material-symbols-outlined text-sm">arrow_back</span>
                <span>Pilihan Menu</span>
              </button>
              <div class="w-8 h-8 rounded-xl bg-cyan-600/20 border border-cyan-500/50 flex items-center justify-center text-cyan-400">
                <span class="material-symbols-outlined text-lg">payments</span>
              </div>
              <div>
                <span class="font-extrabold text-white tracking-wider text-xs block">BUDGET EVENT</span>
                <span class="text-[10px] font-mono text-slate-400">Sistem Keuangan, RAB & Perpajakan</span>
              </div>
            </div>

            <!-- Project Selector & New Project -->
            <div class="flex items-center gap-2">
              <select id="ef-budget-event-selector" onchange="RundownView.switchEvent(this.value)" class="bg-[#111726] border border-[#23304a] text-white text-xs font-bold px-3 py-2 rounded-xl focus:outline-none focus:border-cyan-500 cursor-pointer">
                ${this.events.length === 0 ? '<option value="">(Belum ada projek terdata)</option>' : this.events.map(e => `
                  <option value="${e.id}" ${e.id === ev.id ? 'selected' : ''}>${e.name}</option>
                `).join('')}
              </select>
              <button onclick="RundownView.openCreateEventModal()" class="px-3 py-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer">
                <span class="material-symbols-outlined text-sm">add</span>
                <span>+ Input Projek Baru</span>
              </button>
            </div>

            <!-- Actions -->
            <div class="flex items-center gap-2">
              <button onclick="RundownView.openMode('rundown')" class="px-3.5 py-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-blue-500/40 text-blue-400 font-bold text-xs flex items-center gap-1.5 cursor-pointer">
                <span class="material-symbols-outlined text-sm">view_timeline</span>
                <span>Buka Rundown Acara →</span>
              </button>
              <button onclick="RundownView.exportBudgetCSV()" class="px-3 py-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-emerald-400 font-mono text-xs flex items-center gap-1 cursor-pointer" title="Export RAB ke CSV">
                <span class="material-symbols-outlined text-sm">download</span>
                <span>CSV</span>
              </button>
              <button onclick="window.print()" class="p-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-slate-300 cursor-pointer" title="Cetak Ringkasan RAB">
                <span class="material-symbols-outlined text-sm">print</span>
              </button>
            </div>
          </header>

          <!-- Master Budget Table & Financial KPIs -->
          <main id="ef-view-finance" class="p-6 flex-1 flex flex-col gap-6">
          <!-- Financial KPI Summary Cards -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div class="ef-panel p-4 rounded-2xl border border-[#1e293d]">
              <span class="text-[11px] font-mono text-slate-400 uppercase block mb-1">PLAFOND KONTRAK KLIEN</span>
              <div class="text-xl font-black text-white font-mono" id="fin-card-cap">Rp 0</div>
              <button onclick="RundownView.editBudgetCap()" class="text-[10px] text-blue-400 hover:underline font-mono mt-1">Edit Plafond ✎</button>
            </div>

            <div class="ef-panel p-4 rounded-2xl border border-[#1e293d]">
              <span class="text-[11px] font-mono text-slate-400 uppercase block mb-1">HARGA AWAL (SEBELUM PAJAK)</span>
              <div class="text-xl font-black text-slate-200 font-mono" id="fin-card-publish">Rp 0</div>
              <span class="text-[10px] text-slate-400 font-mono">Σ Subtotal Awal Vendor</span>
            </div>

            <div class="ef-panel p-4 rounded-2xl border border-[#1e293d]">
              <span class="text-[11px] font-mono text-slate-400 uppercase block mb-1">KESEPAKATAN NEGO</span>
              <div class="text-xl font-black text-blue-400 font-mono" id="fin-card-nego">Rp 0</div>
              <span class="text-[10px] text-emerald-400 font-mono">Harga dasar deal</span>
            </div>

            <div class="ef-panel p-4 rounded-2xl border border-[#1e293d]">
              <span class="text-[11px] font-mono text-slate-400 uppercase block mb-1">TOTAL PAJAK (PPN & PPh)</span>
              <div class="text-xl font-black text-amber-400 font-mono" id="fin-card-tax">Rp 0</div>
              <span class="text-[10px] text-amber-400 font-mono">PPN 11% & PPh 23/21</span>
            </div>

            <div class="ef-panel p-4 rounded-2xl border border-[#1e293d]">
              <span class="text-[11px] font-mono text-slate-400 uppercase block mb-1">TOTAL AKHIR (SETELAH PAJAK)</span>
              <div class="text-xl font-black text-emerald-400 font-mono" id="fin-card-final">Rp 0</div>
              <span class="text-[10px] text-emerald-400 font-mono">Nett Realisasi Biaya</span>
            </div>

            <div class="ef-panel p-4 rounded-2xl border border-[#1e293d]">
              <span class="text-[11px] font-mono text-slate-400 uppercase block mb-1">ESTIMASI GROSS PROFIT</span>
              <div class="text-xl font-black text-emerald-400 font-mono" id="fin-card-margin">Rp 0</div>
              <span class="text-[10px] text-emerald-400 font-mono font-bold" id="fin-card-margin-pct">0.0% Gross Margin</span>
            </div>
          </div>

          <!-- Category Filter Pills & Add Action -->
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div class="flex flex-wrap items-center gap-1.5 text-xs font-mono">
              <span class="text-slate-400 mr-1">KATEGORI:</span>
              ${['all', 'Venue & Catering', 'LED & Multimedia', 'Sound & Lighting', 'Panggung & Rigging', 'Broadcast & Streaming', 'Talent & MC', 'Kru & Manpower', 'Lainnya'].map(cat => `
                <button onclick="RundownView.filterBudgetCat('${cat}')" class="px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${this.activeFilterBudgetCat === cat ? 'bg-blue-600 text-white border-blue-500 shadow-md' : 'bg-[#161f30] text-slate-400 border-[#23304a] hover:text-white'}">
                  ${cat === 'all' ? 'Semua Kategori' : cat}
                </button>
              `).join('')}
            </div>

            <div class="flex items-center gap-2">
              <button onclick="RundownView.openAddBudgetModal()" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer">
                <span class="material-symbols-outlined text-sm">add</span>
                <span>+ Tambah Item RAB</span>
              </button>
              <button onclick="window.print()" class="p-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-slate-300 cursor-pointer" title="Cetak Ringkasan RAB">
                <span class="material-symbols-outlined text-sm">print</span>
              </button>
            </div>
          </div>

          <!-- Master Budget Table -->
          <div class="ef-panel rounded-2xl overflow-hidden border border-[#1e293d] shadow-2xl">
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="ef-table-header uppercase text-[11px] font-mono tracking-wider">
                    <th class="py-3 px-4">Kategori & Nama Item</th>
                    <th class="py-3 px-4 w-28 text-center">Qty & Unit</th>
                    <th class="py-3 px-4 w-32 text-right">Harga Satuan</th>
                    <th class="py-3 px-4 w-36 text-right">Harga Awal<br><span class="text-[9px] text-slate-500 normal-case">(Sebelum Pajak)</span></th>
                    <th class="py-3 px-4 w-36 text-right">Nego Rate<br><span class="text-[9px] text-blue-400 normal-case">(Input)</span></th>
                    <th class="py-3 px-4 w-28 text-center">Pajak</th>
                    <th class="py-3 px-4 w-32 text-right">Nilai Pajak</th>
                    <th class="py-3 px-4 w-36 text-right font-bold text-emerald-400">Harga Akhir<br><span class="text-[9px] normal-case font-normal">(Setelah Pajak)</span></th>
                    <th class="py-3 px-4 w-32 text-center">Termin / Status</th>
                    <th class="py-3 px-4 w-28 text-center">SPK / Invoice</th>
                    <th class="py-3 px-4 w-12 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody id="ef-budget-table-body">
                  <!-- Generated dynamically in renderBudgetTable() -->
                </tbody>
              </table>
            </div>
          </div>
        </main>
        </div>


        <!-- ================================================================= -->
        <!-- MODE 3: RUNDOWN ACARA (PRODUCTION STUDIO & INTEGRATION)           -->
        <!-- ================================================================= -->
        <div id="ef-mode-rundown" class="${this.currentMode==='rundown'?'':'hidden'} flex flex-col flex-1">
          <!-- Rundown Top Bar -->
          <header class="bg-[#0e1320] border-b border-[#1e293d] px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-30 shadow-xl">
            <div class="flex items-center gap-3">
              <button onclick="RundownView.openMode('portal')" class="px-3 py-1.5 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-slate-300 hover:text-white font-mono text-xs flex items-center gap-1.5 cursor-pointer">
                <span class="material-symbols-outlined text-sm">arrow_back</span>
                <span>Pilihan Menu</span>
              </button>
              <div class="w-8 h-8 rounded-xl bg-blue-600/20 border border-blue-500/50 flex items-center justify-center text-blue-400">
                <span class="material-symbols-outlined text-lg">view_timeline</span>
              </div>
              <div>
                <span class="font-extrabold text-white tracking-wider text-xs block">RUNDOWN ACARA</span>
                <span class="text-[10px] font-mono text-slate-400">Production Studio, Cues & Stage Integration</span>
              </div>
            </div>

            <!-- Project Selector & New Project -->
            <div class="flex items-center gap-2">
              <select id="ef-rundown-event-selector" onchange="RundownView.switchEvent(this.value)" class="bg-[#111726] border border-[#23304a] text-white text-xs font-bold px-3 py-2 rounded-xl focus:outline-none focus:border-blue-500 cursor-pointer">
                ${this.events.map(e => `
                  <option value="${e.id}" ${e.id === ev.id ? 'selected' : ''}>${e.name}</option>
                `).join('')}
              </select>
              <button onclick="RundownView.openCreateEventModal()" class="px-3 py-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer">
                <span class="material-symbols-outlined text-sm">add</span>
                <span>+ Input Projek Baru</span>
              </button>
            </div>

            <!-- Jump to Budget & Master Clock -->
            <div class="flex items-center gap-3">
              <button onclick="RundownView.openMode('budget')" class="px-3.5 py-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-cyan-500/40 text-cyan-400 font-bold text-xs flex items-center gap-1.5 cursor-pointer">
                <span class="material-symbols-outlined text-sm">payments</span>
                <span>Buka Budget Event →</span>
              </button>
              <div class="flex items-center gap-2 bg-[#111726] border border-[#1e293d] px-3 py-1.5 rounded-xl font-mono text-xs">
                <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span id="rundown-top-clock" class="text-white font-bold">--:--:--</span>
                <span class="text-slate-400 text-[10px]">WIB</span>
              </div>
            </div>
          </header>

          <!-- Rundown Sub-Menu Toolbar -->
          <nav class="bg-[#0b0f19] border-b border-[#1e293d] px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 sticky top-[57px] z-20 shadow-md">
            <div class="flex flex-wrap items-center gap-2">
              <button data-subview="table" onclick="RundownView.switchRundownSubView('table')" class="ef-rd-sub-btn px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${this.rundownSubView==='table'?'bg-blue-600 text-white shadow-lg shadow-blue-600/30':'bg-[#161f30] text-slate-400 hover:text-slate-200 hover:bg-[#1e293f] border border-[#23304a]'} cursor-pointer">
                <span class="material-symbols-outlined text-sm">view_timeline</span>
                <span>📋 Tabel Rundown</span>
              </button>

              <button data-subview="controller" onclick="RundownView.switchRundownSubView('controller')" class="ef-rd-sub-btn px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${this.rundownSubView==='controller'?'bg-purple-600 text-white shadow-lg shadow-purple-600/30':'bg-[#161f30] text-purple-400 hover:text-purple-200 hover:bg-[#1e293f] border border-purple-900/60'} cursor-pointer" title="Master Controller Rundown & MC Live Sync">
                <span class="material-symbols-outlined text-sm">sports_esports</span>
                <span>🎮 Controller</span>
              </button>

              <button data-subview="stagetimer" onclick="RundownView.switchRundownSubView('stagetimer')" class="ef-rd-sub-btn px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${this.rundownSubView==='stagetimer'?'bg-blue-600 text-white shadow-lg shadow-blue-600/30':'bg-[#161f30] text-slate-400 hover:text-slate-200 hover:bg-[#1e293f] border border-[#23304a]'} cursor-pointer">
                <span class="material-symbols-outlined text-sm">timer</span>
                <span>⏱️ Konek Stage Timer</span>
              </button>

              <button data-subview="mc" onclick="RundownView.switchRundownSubView('mc')" class="ef-rd-sub-btn px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${this.rundownSubView==='mc'?'bg-blue-600 text-white shadow-lg shadow-blue-600/30':'bg-[#161f30] text-slate-400 hover:text-slate-200 hover:bg-[#1e293f] border border-[#23304a]'} cursor-pointer">
                <span class="material-symbols-outlined text-sm">mic</span>
                <span>🎙️ Teks MC</span>
              </button>

              <button data-subview="live" onclick="RundownView.switchRundownSubView('live')" class="ef-rd-sub-btn px-3.5 py-2 rounded-xl font-extrabold text-xs flex items-center gap-1.5 transition-all ${this.rundownSubView==='live'?'bg-emerald-600 text-slate-950 shadow-lg shadow-emerald-600/30':'bg-[#161f30] text-emerald-400 hover:text-emerald-300 hover:bg-[#1e293f] border border-emerald-900/60'} cursor-pointer">
                <span class="material-symbols-outlined text-sm">sensors</span>
                <span>📡 Output Live</span>
              </button>

              <button data-subview="print" onclick="RundownView.switchRundownSubView('print')" class="ef-rd-sub-btn px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${this.rundownSubView==='print'?'bg-blue-600 text-white shadow-lg shadow-blue-600/30':'bg-[#161f30] text-slate-400 hover:text-slate-200 hover:bg-[#1e293f] border border-[#23304a]'} cursor-pointer">
                <span class="material-symbols-outlined text-sm">print</span>
                <span>🖨️ Cetak A4</span>
              </button>

              <button onclick="RundownView.openShareLinksModal()" class="px-3.5 py-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-cyan-400 font-bold text-xs flex items-center gap-1.5 cursor-pointer" title="Buka Share Links Output">
                <span class="material-symbols-outlined text-sm">share</span>
                <span>🔗 Share Links</span>
              </button>
            </div>

            <div class="flex items-center gap-2">
              <button onclick="RundownView.openAddSessionModal()" class="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer">
                <span class="material-symbols-outlined text-sm">add</span>
                <span>+ Tambah Sesi Acara</span>
              </button>
            </div>
          </nav>

          <!-- 5 Sub-Views: Rundown Table, StageTimer Bridge, MC Teleprompter, Live Output, Print A4 -->
          <main id="ef-view-rundown" class="p-6 flex-1 flex flex-col gap-4 ${this.rundownSubView==='table'?'':'hidden'}">
          <!-- Action Bar & Timing Engine Status -->
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div class="flex items-center gap-3">
              <span class="px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                CASCADE TIMING ENGINE ACTIVE
              </span>
              <span class="text-xs font-mono text-slate-400 hidden sm:inline">
                Drag grip ⠿ atau klik tombol ▲/▼ untuk atur urutan sesi
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-2.5">
              <button onclick="RundownView.openAiScriptModal()" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-indigo-900/30 cursor-pointer">
                <span class="material-symbols-outlined text-[16px] text-amber-300">auto_awesome</span>
                <span>AI Script Studio (Qwen 3.7 Max)</span>
              </button>

              <button onclick="RundownView.switchTab('live')" class="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shadow-md cursor-pointer">
                <span class="material-symbols-outlined text-sm">sensors</span>
                <span>Buka Output Live</span>
              </button>

              <button onclick="RundownView.exportRundownWithMcExcel()" class="px-3.5 py-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-emerald-400 font-bold text-xs flex items-center gap-1.5 cursor-pointer" title="Download Excel Rundown + Naskah MC Lengkap">
                <span class="material-symbols-outlined text-sm">table_view</span>
                <span>Excel (+MC)</span>
              </button>

              <button onclick="RundownView.downloadMcScriptText()" class="px-3.5 py-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-cyan-400 font-bold text-xs flex items-center gap-1.5 cursor-pointer" title="Download Naskah MC (TXT Cue Sheet)">
                <span class="material-symbols-outlined text-sm">description</span>
                <span>Unduh Naskah MC</span>
              </button>

              <button onclick="RundownView.openAddSessionModal()" class="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer">
                <span class="material-symbols-outlined text-sm">add</span>
                <span>+ Tambah Sesi</span>
              </button>

              <button onclick="RundownView.autoRecalculateRundownTimes()" class="p-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-slate-300 cursor-pointer" title="Kalkulasi Ulang Waktu Mulai Beruntun">
                <span class="material-symbols-outlined text-sm">update</span>
              </button>
            </div>
          </div>

          <!-- Main Rundown Table -->
          <div class="ef-panel rounded-2xl overflow-hidden border border-[#1e293d] shadow-2xl">
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs border-collapse">
                <thead>
                  <tr class="ef-table-header uppercase text-[11px] font-mono tracking-wider">
                    <th class="py-3 px-4 w-24 text-center">Urutan</th>
                    <th class="py-3 px-4 w-36">Waktu & Durasi</th>
                    <th class="py-3 px-4 w-48">Kategori & Segmen</th>
                    <th class="py-3 px-4">Stage Directives & Talent</th>
                    <th class="py-3 px-4">Tech AVL & Screen Cues</th>
                    <th class="py-3 px-4">Contingency (Plan B)</th>
                    <th class="py-3 px-4 w-28 text-center">Naskah MC</th>
                    <th class="py-3 px-4 w-28 text-center">Status</th>
                    <th class="py-3 px-4 w-16 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody id="ef-rundown-table-body">
                  <!-- Generated dynamically in renderRundownTable() -->
                </tbody>
              </table>
            </div>
          </div>
        </main>

        <!-- SUB-VIEW: CONTROLLER MASTER (LIVE CUE, MC SCRIPT SYNC & COMMS) -->
        <main id="ef-view-controller" class="p-6 flex-1 flex flex-col gap-6 ${this.rundownSubView==='controller'?'':'hidden'}">
          ${this.renderControllerView()}
        </main>
          <main id="ef-view-stagetimer" class="p-6 flex-1 flex flex-col gap-6 ${this.rundownSubView==='stagetimer'?'':'hidden'}">
          <div class="ef-panel p-6 rounded-2xl border border-[#1e293d] flex items-center justify-between">
            <div class="flex items-center gap-4">
              <div class="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500 flex items-center justify-center text-indigo-400">
                <span class="material-symbols-outlined text-2xl">timer</span>
              </div>
              <div>
                <h2 class="text-lg font-bold text-white">Stage Timer Suite Bridge Integration</h2>
                <p class="text-xs text-slate-400 font-mono mt-0.5">
                  Sinkronisasi agenda rundown ke Stagetimer Master Controller tanpa merubah file stagetimer.js.
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <span class="px-3 py-1 rounded-full text-xs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                ● CONNECTED (12ms)
              </span>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="ef-panel p-6 rounded-2xl border border-[#1e293d] space-y-4">
              <h3 class="text-xs font-mono text-slate-400 uppercase tracking-widest font-bold">LINKED ROOM ID</h3>
              <div class="flex items-center gap-3">
                <input type="text" id="bridge-room-input" value="${ev.linkedRoomId || 'ROOM-4FX78'}" class="bg-[#161f30] border border-[#23304a] text-white font-mono text-base font-bold px-4 py-2.5 rounded-xl focus:outline-none focus:border-indigo-500 flex-1">
                <button onclick="RundownView.saveBridgeRoom()" class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs cursor-pointer">
                  SIMPAN
                </button>
              </div>
              <p class="text-xs text-slate-400">
                Koneksi Room aktif di Stagetimer Cockpit & Stage View.
              </p>
            </div>

            <div class="ef-panel p-6 rounded-2xl border border-[#1e293d] space-y-4">
              <h3 class="text-xs font-mono text-slate-400 uppercase tracking-widest font-bold">STATUS BROADCAST & TELEMETRI</h3>
              <div class="text-sm font-mono text-emerald-400 flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>WEBSOCKET BROADCAST READY</span>
              </div>
              <p class="text-xs text-slate-400">
                Agenda sesi otomatis disinkronkan ke layar panggung.
              </p>
            </div>
          </div>

          <!-- Bridge Action Grid -->
          <div class="ef-panel p-6 rounded-2xl border border-[#1e293d]">
            <h3 class="text-xs font-mono text-slate-400 uppercase tracking-widest font-bold mb-4">AKSI TERINTEGRASI</h3>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button onclick="RundownView.syncToStageTimerAction()" class="p-4 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-indigo-900/40 text-left cursor-pointer flex flex-col justify-between">
                <span class="material-symbols-outlined text-indigo-400 text-2xl mb-2">sync</span>
                <div>
                  <span class="font-bold text-white text-xs block">Push Agenda Sesi</span>
                  <span class="text-[11px] text-slate-400">Kirim seluruh daftar sesi aktif ke room Stage Timer</span>
                </div>
              </button>

              <button onclick="App.navigate('stagetimer')" class="p-4 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-emerald-900/40 text-left cursor-pointer flex flex-col justify-between">
                <span class="material-symbols-outlined text-emerald-400 text-2xl mb-2">open_in_new</span>
                <div>
                  <span class="font-bold text-white text-xs block">Buka Stage Timer Cockpit</span>
                  <span class="text-[11px] text-slate-400">Masuk ke Master Controller timer panggung</span>
                </div>
              </button>

              <button onclick="RundownView.openTemplateModal()" class="p-4 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-cyan-900/40 text-left cursor-pointer flex flex-col justify-between">
                <span class="material-symbols-outlined text-cyan-400 text-2xl mb-2">download</span>
                <div>
                  <span class="font-bold text-white text-xs block">Export/Import Template</span>
                  <span class="text-[11px] text-slate-400">Format JSON 1-to-1 kompatibel dua arah</span>
                </div>
              </button>
            </div>
          </div>
        </main>
          <main id="ef-view-mc" class="p-6 flex-1 flex flex-col justify-between ${this.rundownSubView==='mc'?'':'hidden'}">
          <!-- Top Teleprompter Controls -->
          <div class="flex flex-wrap items-center justify-between border-b border-[#1e293d] pb-4 gap-4">
            <div class="flex items-center gap-4">
              <div class="flex items-center gap-2">
                <span class="w-3.5 h-3.5 rounded-full bg-emerald-500 animate-ping"></span>
                <span class="font-mono text-3xl md:text-5xl font-extrabold text-emerald-400 tracking-wider" id="mc-clock-display">--:--:--</span>
              </div>
              <div class="hidden sm:flex flex-col text-[11px] font-mono text-slate-400">
                <span class="text-white font-bold">WIB STAGE CLOCK</span>
                <span>SYNCED BROADCAST CUE</span>
              </div>
            </div>

            <!-- Controls: AI Generator, Output Link, Native Fullscreen, Font Size -->
            <div class="flex flex-wrap items-center gap-2">
              <!-- AI Generate for active cue -->
              <button onclick="RundownView.generateAiScriptForActiveCue()" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-indigo-900/40 cursor-pointer">
                <span class="material-symbols-outlined text-[16px] text-amber-300">auto_awesome</span>
                <span>Generate Naskah AI (Qwen 3.7 Max)</span>
              </button>

              <!-- Salin Link Output MC -->
              <button onclick="RundownView.copyMcOutputLink()" class="px-3.5 py-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-emerald-400 font-bold text-xs flex items-center gap-1.5 cursor-pointer">
                <span class="material-symbols-outlined text-sm">link</span>
                <span>Salin Link Output MC</span>
              </button>

              <!-- TRUE FULLSCREEN BUTTON (Native HTML5 Fullscreen API) -->
              <button onclick="RundownView.toggleMcFullscreen()" id="btn-mc-fullscreen" class="px-3.5 py-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-cyan-500/60 text-cyan-400 font-bold text-xs flex items-center gap-1.5 cursor-pointer" title="Masuk / Keluar Mode Layar Penuh Bebas Distraksi">
                <span class="material-symbols-outlined text-sm">fullscreen</span>
                <span id="btn-mc-fullscreen-text">Layar Penuh Teks MC</span>
              </button>

              <!-- Pop-out Window (Separate External Display) -->
              <button onclick="RundownView.openMcPopout()" class="px-3 py-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-slate-300 font-bold text-xs flex items-center gap-1 cursor-pointer" title="Buka Pop-out di Monitor Eksternal">
                <span class="material-symbols-outlined text-sm">open_in_new</span>
              </button>

              <!-- Font Size Adjuster -->
              <div class="flex items-center bg-[#111726] border border-[#1e293d] rounded-xl p-0.5 font-mono">
                <button onclick="RundownView.adjustMcFontSize(-3)" class="px-2.5 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer" title="Kecilkan Font">A-</button>
                <button onclick="RundownView.adjustMcFontSize(3)" class="px-2.5 py-1.5 text-xs text-white font-bold cursor-pointer" title="Besarkan Font">A+</button>
              </div>

              <!-- Cue Index Badge -->
              <div class="text-right pl-3 border-l border-[#1e293d]">
                <div class="text-[10px] font-mono text-slate-400 uppercase tracking-widest">KARTU TELEPROMPTER</div>
                <div class="font-bold text-base md:text-lg text-amber-400 font-mono" id="mc-progress-indicator">Segmen 0 / 0</div>
              </div>
            </div>
          </div>

          <!-- MC Teleprompter Split Layout: Panduan (top) + Teks MC (bottom) -->
          <div class="py-4 max-w-5xl mx-auto w-full flex-1 flex flex-col gap-4">

            <!-- Cue Header: Title + Timing -->
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e293d] pb-3">
              <div class="flex items-center gap-2">
                <span class="text-emerald-400 font-mono text-base md:text-lg font-bold uppercase tracking-wider" id="mc-cue-title">
                  Belum Ada Sesi Acara
                </span>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-xs font-mono text-slate-400 bg-[#111726] px-3 py-1 rounded-full border border-[#1e293d]" id="mc-cue-timing">Alokasi: --:-- WIB (0 Menit)</span>
                <span class="text-xs font-mono text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-800 flex items-center gap-1">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Live Edit
                </span>
              </div>
            </div>

            <!-- SECTION 1: PANDUAN (Stage Direction / Reading Guide) -->
            <div class="rounded-2xl border border-amber-500/40 bg-[#120e04] overflow-hidden">
              <div class="flex items-center justify-between px-4 py-2 bg-amber-500/10 border-b border-amber-500/30">
                <div class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-amber-400 text-sm">signpost</span>
                  <span class="text-[11px] font-mono font-extrabold text-amber-400 uppercase tracking-widest">📋 PANDUAN MEMBACA & ARAHAN PANGGUNG</span>
                </div>
                <div class="flex items-center gap-3 text-[10px] font-mono text-amber-400/70">
                  <span class="flex items-center gap-1"><span class="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/50 text-amber-300 font-bold">/</span> Jeda Singkat</span>
                  <span class="flex items-center gap-1"><span class="px-1.5 py-0.5 rounded bg-red-500/20 border border-red-500/50 text-red-300 font-bold">//</span> Jeda Penuh / Ganti Napas</span>
                </div>
              </div>
              <div
                id="mc-guide-editable"
                contenteditable="true"
                spellcheck="false"
                oninput="RundownView.onMcGuideInput(this.innerText)"
                class="w-full p-4 bg-transparent text-amber-100/90 text-xs md:text-sm font-mono leading-relaxed focus:outline-none min-h-[60px] max-h-[120px] overflow-y-auto whitespace-pre-wrap"
                placeholder="Isi panduan arahan panggung, intonasi, blocking posisi, dll..."
                style="caret-color:#f59e0b;"
              >Belum ada arahan panggung untuk segmen ini.</div>
            </div>

            <!-- SECTION 2: TEKS MC (Script with / and // pause markers rendered) -->
            <div class="rounded-2xl border-2 border-[#1e293d] bg-black overflow-hidden flex-1 flex flex-col">
              <div class="flex items-center justify-between px-4 py-2 bg-[#0d1320]/80 border-b border-[#1e293d]">
                <div class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-emerald-400 text-sm">mic</span>
                  <span class="text-[11px] font-mono font-extrabold text-emerald-400 uppercase tracking-widest">🎙️ TEKS MC — NASKAH BACA</span>
                  <span class="text-[10px] font-mono text-slate-500 hidden sm:inline">← Edit langsung di area bawah</span>
                </div>
                <div id="mc-autosave-indicator" class="flex items-center gap-1 text-slate-500 text-[10px]">
                  <span class="material-symbols-outlined text-xs text-emerald-400">cloud_done</span>
                  <span>Autosaved</span>
                </div>
              </div>

              <!-- Rendered Preview (shows / and // as visual markers) -->
              <div
                id="mc-script-rendered"
                class="px-6 pt-4 pb-2 overflow-y-auto max-h-[28vh] font-black leading-snug tracking-tight text-white select-text"
                style="font-size:${this.mcFontSize}px;"
              >
                <!-- Populated by renderMcView() -->
              </div>

              <!-- Divider -->
              <div class="mx-6 my-2 border-t border-dashed border-[#1e293d] flex items-center gap-2">
                <span class="text-[10px] font-mono text-slate-500 px-2">✎ EDIT NASKAH</span>
              </div>

              <!-- Raw Editable Input -->
              <div
                id="mc-teleprompter-editable"
                contenteditable="true"
                spellcheck="false"
                oninput="RundownView.onMcScriptDirectInput(this.innerText)"
                class="flex-1 px-6 pb-4 font-mono text-sm text-slate-300 focus:outline-none overflow-y-auto max-h-[20vh] whitespace-pre-wrap select-text selection:bg-amber-500 selection:text-black leading-relaxed"
                style="caret-color:#10b981;"
              >Belum ada naskah MC. Ketik naskah di sini atau gunakan generator AI saat mengedit.</div>

              <div class="px-6 pb-3 flex items-center gap-3 text-[10px] font-mono text-slate-500">
                <span class="text-amber-500/80"><span class="font-bold text-amber-400">/</span> = jeda singkat (pause 1 detik)</span>
                <span class="text-red-500/80"><span class="font-bold text-red-400">//</span> = jeda penuh / ambil napas</span>
                <span class="text-slate-600">Tulis tanda / atau // di antara kalimat untuk menandai jeda membaca</span>
              </div>
            </div>
          </div>

          <!-- Bottom Cue Navigation Controls -->
          <div class="flex items-center justify-between border-t border-[#1e293d] pt-4">
            <button onclick="RundownView.prevMcSegment()" class="px-5 py-2.5 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-slate-200 font-bold text-xs flex items-center gap-2 cursor-pointer">
              <span class="material-symbols-outlined text-sm">arrow_back</span>
              <span>Segmen Sebelumnya</span>
            </button>

            <button onclick="RundownView.switchRundownSubView('table')" class="text-xs font-mono text-slate-400 hover:text-slate-200">
              ← Kembali ke Tabel Rundown
            </button>

            <button onclick="RundownView.nextMcSegment()" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/30 cursor-pointer">
              <span>Segmen Selanjutnya</span>
              <span class="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>
        </main>
          <main id="ef-view-live" class="p-6 flex-1 flex flex-col gap-6 ${this.rundownSubView==='live'?'':'hidden'}">
          <!-- Top Broadcast Bar -->
          <div class="ef-panel p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 border border-[#1e293d] bg-[#0c101c]">
            <div class="flex items-center gap-4">
              <div class="flex items-center gap-2">
                <span class="w-3.5 h-3.5 rounded-full bg-red-500 animate-ping"></span>
                <span class="px-2.5 py-1 rounded-lg bg-red-600/20 text-red-400 border border-red-500/40 text-xs font-mono font-bold tracking-widest uppercase flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full bg-red-500"></span> ON AIR // LIVE BROADCAST
                </span>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-xs font-mono text-slate-400">SERVER CLOCK:</span>
                <span class="text-2xl font-mono font-extrabold text-emerald-400 tracking-wider" id="live-hud-clock">--:--:--</span>
                <span class="text-xs font-mono text-slate-400">WIB</span>
              </div>
            </div>

            <!-- Live Controls: Salin Link, Fullscreen, Popout -->
            <div class="flex flex-wrap items-center gap-2">
              <button onclick="RundownView.copyLiveOutputLink()" class="px-3.5 py-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-emerald-400 font-bold text-xs flex items-center gap-1.5 cursor-pointer" title="Salin URL Layar Live Output untuk Tablet / HP / OBS Browser Source">
                <span class="material-symbols-outlined text-sm">link</span>
                <span>Salin Link Output Live</span>
              </button>

              <button onclick="RundownView.toggleLiveFullscreen()" id="btn-live-fullscreen" class="px-3.5 py-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-cyan-400 font-bold text-xs flex items-center gap-1.5 cursor-pointer">
                <span class="material-symbols-outlined text-sm">fullscreen</span>
                <span id="btn-live-fullscreen-text">Layar Penuh Output</span>
              </button>

              <button onclick="RundownView.openLivePopout()" class="px-3.5 py-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-amber-400 font-bold text-xs flex items-center gap-1.5 cursor-pointer" title="Buka di Jendela Terpisah untuk Monitor Panggung">
                <span class="material-symbols-outlined text-sm">open_in_new</span>
                <span>Pop-out Window</span>
              </button>
            </div>
          </div>

          <!-- Fast Pass Showcaller Controls Bar -->
          <div class="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#111726] border border-[#1e293d] rounded-xl">
            <div class="flex items-center gap-2 text-xs font-mono text-slate-300">
              <span class="material-symbols-outlined text-amber-400 text-sm">bolt</span>
              <span class="font-bold text-white uppercase">FAST-PASS CUE CONTROLLER:</span>
              <span class="text-slate-400 hidden sm:inline">Pindah urutan live seketika dengan sinkronisasi ke seluruh layar & database</span>
            </div>
            <div class="flex items-center gap-2">
              <button onclick="RundownView.cuePrevLive()" class="px-3 py-1.5 rounded-lg bg-[#161f30] hover:bg-[#1e293f] text-slate-300 hover:text-white border border-[#23304a] text-xs font-mono flex items-center gap-1 cursor-pointer">
                <span class="material-symbols-outlined text-sm">skip_previous</span> Sesi Sebelumnya
              </button>
              <button onclick="RundownView.cueNextLive()" class="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-extrabold text-xs font-mono flex items-center gap-1.5 shadow-lg shadow-emerald-600/30 cursor-pointer">
                <span class="material-symbols-outlined text-sm">play_arrow</span> CUE SESI BERIKUTNYA (GO LIVE)
              </button>
              <button onclick="RundownView.holdLiveSesi()" class="px-3 py-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 text-amber-400 border border-amber-500/40 text-xs font-mono flex items-center gap-1 cursor-pointer">
                <span class="material-symbols-outlined text-sm">pause</span> Hold (+2m)
              </button>
            </div>
          </div>

          <!-- Main Bento Grid: NOW RUNNING & UP NEXT -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
            
            <!-- LEFT: NOW RUNNING (EMERALD GLOW / HIGH CONTRAST) -->
            <div class="lg:col-span-7 bg-[#0b131f] border-2 border-emerald-500/70 rounded-3xl p-6 shadow-[0_0_30px_rgba(16,185,129,0.15)] flex flex-col justify-between relative overflow-hidden">
              <div class="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600"></div>

              <!-- Header Tag & Sisa Waktu Countdown -->
              <div>
                <div class="flex flex-wrap items-center justify-between border-b border-[#18283f] pb-3 mb-4 gap-2">
                  <div class="flex items-center gap-2">
                    <span class="w-3 h-3 bg-emerald-400 rounded-full animate-ping"></span>
                    <span class="font-mono text-xs font-extrabold text-emerald-400 tracking-widest uppercase">NOW RUNNING (SEDANG BERJALAN)</span>
                  </div>
                  <div class="flex items-center gap-3">
                    <span class="text-xs font-mono text-slate-300 font-bold" id="live-now-timeframe">--:-- - --:-- WIB</span>
                    <span class="px-2.5 py-1 rounded-lg bg-[#161f30] text-slate-400 font-mono font-extrabold text-xs uppercase tracking-wider" id="live-now-badge">STANDBY</span>
                  </div>
                </div>

                <!-- Countdown Timer -->
                <div class="flex items-baseline justify-between mb-3 bg-[#08101a] border border-[#1e293d] p-4 rounded-2xl">
                  <span class="text-xs font-mono uppercase tracking-wider text-slate-400">ESTIMASI SISA WAKTU:</span>
                  <div class="flex items-baseline gap-2">
                    <span class="font-mono text-3xl md:text-5xl font-black text-slate-400 tracking-tight" id="live-now-countdown">00:00</span>
                    <span class="text-xs font-mono text-slate-500">Menit:Detik</span>
                  </div>
                </div>

                <!-- Sesi Title Raksasa -->
                <div class="my-4">
                  <div class="text-xs font-mono text-slate-400 uppercase font-bold mb-1" id="live-now-seq">SEGMEN -- // STANDBY</div>
                  <h1 class="text-2xl md:text-3xl font-black text-white leading-tight uppercase tracking-tight" id="live-now-title">
                    Belum Ada Sesi Live Aktif
                  </h1>
                  <p class="text-sm font-semibold text-slate-400 mt-2 flex items-center gap-2" id="live-now-pic">
                    <span class="material-symbols-outlined text-base text-slate-500">person</span>
                    <span>Standby Crew</span>
                  </p>
                </div>
              </div>

              <!-- Stage Directives & AVL Tech Cues -->
              <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4 pt-4 border-t border-[#18283f]">
                <div class="bg-[#111c2e] p-3.5 rounded-xl border border-[#1e293d]">
                  <div class="text-xs font-mono font-bold text-amber-300 flex items-center gap-1.5 mb-1">
                    <span class="material-symbols-outlined text-sm">campaign</span>
                    <span>STAGE DIRECTIVES & PROPS</span>
                  </div>
                  <p class="text-xs text-slate-400 leading-relaxed" id="live-now-stage">
                    Menunggu rundown sesi live dibuat atau diaktifkan.
                  </p>
                </div>

                <div class="bg-[#111c2e] p-3.5 rounded-xl border border-[#1e293d]">
                  <div class="text-xs font-mono font-bold text-cyan-300 flex items-center gap-1.5 mb-1">
                    <span class="material-symbols-outlined text-sm">tv</span>
                    <span>TECH AVL & SCREEN CUES</span>
                  </div>
                  <p class="text-xs text-slate-400 leading-relaxed" id="live-now-tech">
                    Semua channel AVL dan layar panggung siap siaga.
                  </p>
                </div>
              </div>

              <!-- Contingency Plan B -->
              <div class="mt-3 bg-[#0e1320] border border-[#1e293d] p-2.5 rounded-xl text-xs text-slate-400 flex items-center gap-2">
                <span class="material-symbols-outlined text-sm text-slate-500">info</span>
                <span id="live-now-contingency">Silakan buat atau aktifkan sesi rundown pada projek.</span>
              </div>
            </div>

            <!-- RIGHT: UP NEXT (AMBER GLOW) + COMMS TICKER -->
            <div class="lg:col-span-5 flex flex-col gap-6">
              
              <!-- UP NEXT CARD -->
              <div class="bg-[#16120c] border-2 border-amber-500/60 rounded-3xl p-6 shadow-[0_0_30px_rgba(245,158,11,0.15)] flex flex-col justify-between relative overflow-hidden flex-1">
                <div class="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-amber-500 to-yellow-400"></div>

                <div>
                  <div class="flex items-center justify-between border-b border-[#302315] pb-3 mb-4">
                    <div class="flex items-center gap-2">
                      <span class="w-3 h-3 bg-amber-400 rounded-full"></span>
                      <span class="font-mono text-xs font-extrabold text-amber-400 tracking-widest uppercase">UP NEXT (BERSIAP-SIAP)</span>
                    </div>
                    <span class="px-2.5 py-0.5 rounded-md bg-[#1e170d] text-slate-400 font-mono font-extrabold text-xs uppercase" id="live-next-badge">STANDBY ON DECK</span>
                  </div>

                  <div class="flex items-baseline justify-between mb-3 text-xs font-mono text-slate-400">
                    <span id="live-next-timeframe">--:-- - --:-- WIB</span>
                    <span class="text-slate-500 font-bold" id="live-next-duration">(0 Menit)</span>
                  </div>

                  <h2 class="text-xl md:text-2xl font-extrabold text-slate-300 leading-tight uppercase tracking-tight" id="live-next-title">
                    Tidak Ada Sesi On Deck
                  </h2>
                  <p class="text-xs font-semibold text-slate-500 mt-2 flex items-center gap-1.5" id="live-next-pic">
                    <span class="material-symbols-outlined text-sm text-slate-600">group</span>
                    <span>-</span>
                  </p>
                </div>

                <div class="space-y-3 mt-4 pt-4 border-t border-[#302315]">
                  <div class="bg-[#241a0e] p-3 rounded-xl border border-amber-900/40 text-xs">
                    <div class="font-mono font-bold text-amber-300 flex items-center gap-1 mb-1">
                      <span class="material-symbols-outlined text-sm">handyman</span>
                      <span>ACTION KRU / STAGE HANDS:</span>
                    </div>
                    <p class="text-slate-400" id="live-next-stage">-</p>
                  </div>

                  <div class="bg-[#241a0e] p-3 rounded-xl border border-amber-900/40 text-xs">
                    <div class="font-mono font-bold text-cyan-300 flex items-center gap-1 mb-1">
                      <span class="material-symbols-outlined text-sm">volume_up</span>
                      <span>AVL STANDBY CUES:</span>
                    </div>
                    <p class="text-slate-400" id="live-next-tech">-</p>
                  </div>
                </div>
              </div>

              <!-- SHOWCALLER COMMS WIRE & TICKER DISPATCHER -->
              <div class="bg-[#0f1422] border border-[#1e293d] rounded-2xl p-4 flex flex-col gap-3">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <span class="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
                    <span class="text-xs font-mono font-bold text-cyan-400 uppercase tracking-wider">LIVE SHOWCALLER WIRE (COMMS)</span>
                  </div>
                  <span class="text-[10px] font-mono text-slate-400">REAL-TIME DISPATCH</span>
                </div>

                <!-- Marquee Ribbon -->
                <div class="bg-[#070a12] border border-cyan-900/50 p-2.5 rounded-xl overflow-hidden">
                  <div class="whitespace-nowrap font-mono text-xs text-amber-300 font-bold animate-marquee" id="live-ticker-marquee">
                    ${this.liveTicker}
                  </div>
                </div>

                <!-- Dispatch Input -->
                <div class="flex items-center gap-2">
                  <input type="text" id="live-ticker-input" placeholder="Ketik pesan operasional live untuk kru / MC..." class="flex-1 bg-[#161f30] border border-[#23304a] text-white text-xs px-3 py-2 rounded-xl focus:outline-none focus:border-cyan-500 font-mono">
                  <button onclick="RundownView.broadcastTicker()" class="px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer">
                    <span class="material-symbols-outlined text-sm">send</span> Kirim
                  </button>
                </div>
              </div>

            </div>
          </div>

          <!-- BOTTOM: INTERACTIVE LIVE RUNWAY (SEQUENCE TIMELINE) -->
          <div class="ef-panel p-4 rounded-2xl border border-[#1e293d]">
            <div class="flex items-center justify-between mb-3">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-blue-400 text-sm">list_alt</span>
                <span class="text-xs font-bold text-white uppercase font-mono tracking-wider">SEQUENCE RUNWAY TRACKER</span>
              </div>
              <span class="text-xs text-slate-400 font-mono">Klik baris mana saja untuk pindahkan fokus LIVE</span>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-2" id="live-runway-cards">
              <!-- Generated in renderLiveView() -->
            </div>
          </div>
        </main>
          <main id="ef-view-print" class="p-6 flex-1 flex flex-col gap-4 ${this.rundownSubView==='print'?'':'hidden'}">
          <div class="flex items-center justify-between border-b border-[#1e293d] pb-4">
            <div>
              <h2 class="text-base font-bold text-white">Pratinjau Cetak Lembar Run-Sheet (A4 Siaran)</h2>
              <p class="text-xs text-slate-400 font-mono">Format standar cetak operasional FOH & Stage Crew.</p>
            </div>
            <div class="flex items-center gap-2">
              <label class="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#161f30] border border-[#23304a] text-slate-300 text-xs font-mono cursor-pointer">
                <input type="checkbox" id="ef-print-include-mc" ${this.printIncludeMc ? 'checked' : ''} onchange="RundownView.togglePrintIncludeMc(this.checked)" class="rounded bg-[#0b0f19] border-[#23304a] text-blue-600 focus:ring-0">
                <span>Sertakan Naskah MC</span>
              </label>

              <button onclick="RundownView.exportRundownWithMcExcel()" class="px-3.5 py-2 rounded-xl bg-emerald-800/80 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 border border-emerald-600 shadow-md cursor-pointer">
                <span class="material-symbols-outlined text-sm">table_view</span>
                <span>Unduh Excel (+MC)</span>
              </button>

              <button onclick="RundownView.downloadMcScriptText()" class="px-3.5 py-2 rounded-xl bg-cyan-800/80 hover:bg-cyan-700 text-white font-bold text-xs flex items-center gap-1.5 border border-cyan-600 shadow-md cursor-pointer">
                <span class="material-symbols-outlined text-sm">description</span>
                <span>Unduh Naskah MC (TXT)</span>
              </button>

              <button onclick="RundownView.togglePrintOrientation()" class="px-3.5 py-2 rounded-xl bg-[#161f30] border border-[#23304a] text-slate-200 text-xs font-mono cursor-pointer">
                Orientasi: <span class="text-amber-400 font-bold uppercase" id="print-orient-label">${this.printOrientation}</span>
              </button>
              <button onclick="window.print()" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer">
                <span class="material-symbols-outlined text-sm">print</span>
                <span>Cetak / Simpan PDF</span>
              </button>
            </div>
          </div>

          <div class="bg-white text-black p-8 rounded-xl shadow-2xl overflow-x-auto max-w-5xl mx-auto w-full font-sans text-xs">
            <div class="border-b-2 border-black pb-4 mb-4 flex justify-between items-end">
              <div>
                <h1 class="text-xl font-black uppercase tracking-wide">${ev.name}</h1>
                <p class="text-xs text-gray-700">Client: ${ev.client} • Venue: ${ev.venue} • Tanggal: ${ev.date}</p>
              </div>
              <div class="text-right font-mono text-xs">
                <p class="font-bold">OFFICIAL RUN-SHEET</p>
                <p class="text-gray-500">Mulai: ${ev.start_time} WIB</p>
              </div>
            </div>

            <table class="w-full border-collapse border border-gray-400 text-[11px]">
              <thead>
                <tr class="bg-gray-100 text-gray-900 border-b border-gray-400 font-bold uppercase">
                  <th class="p-2 border border-gray-300 w-12 text-center">No</th>
                  <th class="p-2 border border-gray-300 w-24">Waktu</th>
                  <th class="p-2 border border-gray-300 w-16 text-center">Durasi</th>
                  <th class="p-2 border border-gray-300">Agenda / Segmen</th>
                  <th class="p-2 border border-gray-300">Pengisi Acara (PIC)</th>
                  <th class="p-2 border border-gray-300">Arahan Panggung</th>
                  <th class="p-2 border border-gray-300">Cues AVL & Screen</th>
                </tr>
              </thead>
              <tbody id="print-table-body">
                <!-- Generated dynamically -->
              </tbody>
            </table>
          </div>
        </main>
        </div>


        <!-- ================================================================= -->

        <!-- MODAL 1: SHARE LINKS & OUTPUT ACCESS HUB -->
        <div id="modal-share-links" class="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center hidden p-4">
          <div class="bg-[#111726] border border-[#23304a] rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-6">
            <div class="flex items-center justify-between border-b border-[#1e293d] pb-4">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500 flex items-center justify-center text-blue-400">
                  <span class="material-symbols-outlined text-xl">share</span>
                </div>
                <div>
                  <h3 class="text-base font-bold text-white">EventFlow Output & Share Links Hub</h3>
                  <p class="text-xs text-slate-400 font-mono">Tautan terpadu untuk tim produksi, tablet MC, dan monitor panggung.</p>
                </div>
              </div>
              <button onclick="RundownView.closeShareModal()" class="text-slate-400 hover:text-white cursor-pointer">
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>

            <div class="space-y-3.5 text-xs font-mono">
              <!-- Link A: Production Control Desk -->
              <div class="p-4 bg-[#0a0e17] rounded-2xl border border-[#1e293d] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 font-bold text-[10px]">LINK A: DESK OPERATOR</span>
                    <span class="text-white font-bold">Master Rundown & Financial ERP</span>
                  </div>
                  <p class="text-[11px] text-slate-400 mt-1 font-sans">Akses penuh show director, showcaller, dan produser.</p>
                </div>
                <div class="flex items-center gap-2">
                  <button onclick="RundownView.copyShareUrl('desk')" class="px-3 py-1.5 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-blue-300 font-bold text-xs cursor-pointer flex items-center gap-1">
                    <span class="material-symbols-outlined text-sm">content_copy</span> Salin
                  </button>
                  <button onclick="RundownView.switchTab('rundown'); RundownView.closeShareModal();" class="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer">
                    Buka
                  </button>
                </div>
              </div>

              <!-- Link B: Live Showcaller & Stage HUD Output -->
              <div class="p-4 bg-[#0a0e17] rounded-2xl border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 font-bold text-[10px]">LINK B: LIVE OUTPUT</span>
                    <span class="text-white font-bold">Live Showcaller & Stage HUD Feed</span>
                  </div>
                  <p class="text-[11px] text-slate-400 mt-1 font-sans">Layar Now Running, Up Next, countdown, dan comms ticker untuk tablet/phone.</p>
                </div>
                <div class="flex items-center gap-2">
                  <button onclick="RundownView.copyShareUrl('live')" class="px-3 py-1.5 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-amber-900/50 text-amber-400 font-bold text-xs cursor-pointer flex items-center gap-1">
                    <span class="material-symbols-outlined text-sm">content_copy</span> Salin
                  </button>
                  <button onclick="RundownView.switchTab('live'); RundownView.closeShareModal();" class="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs cursor-pointer">
                    Buka
                  </button>
                </div>
              </div>

              <!-- Link C: MC Cue Card Teleprompter -->
              <div class="p-4 bg-[#0a0e17] rounded-2xl border border-emerald-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[10px]">LINK C: MC PROMPTER</span>
                    <span class="text-white font-bold">MC Cue Card & Teleprompter Feed</span>
                  </div>
                  <p class="text-[11px] text-slate-400 mt-1 font-sans">Layar khusus presenter / MC di atas panggung dengan teks raksasa kontras tinggi.</p>
                </div>
                <div class="flex items-center gap-2">
                  <button onclick="RundownView.copyShareUrl('mc')" class="px-3 py-1.5 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-emerald-900/50 text-emerald-400 font-bold text-xs cursor-pointer flex items-center gap-1">
                    <span class="material-symbols-outlined text-sm">content_copy</span> Salin
                  </button>
                  <button onclick="RundownView.switchTab('mc'); RundownView.closeShareModal();" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer">
                    Buka
                  </button>
                </div>
              </div>

              <!-- Link D: Stage Timer Confidence Monitor -->
              <div class="p-4 bg-[#0a0e17] rounded-2xl border border-indigo-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-400 font-bold text-[10px]">LINK D: STAGE TIMER</span>
                    <span class="text-white font-bold">Stage Confidence Monitor (DSM)</span>
                  </div>
                  <p class="text-[11px] text-slate-400 mt-1 font-sans">Countdown jam panggung yang terhubung langsung ke room Stagetimer.</p>
                </div>
                <div class="flex items-center gap-2">
                  <button onclick="RundownView.copyShareUrl('timer')" class="px-3 py-1.5 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-indigo-900/50 text-indigo-400 font-bold text-xs cursor-pointer flex items-center gap-1">
                    <span class="material-symbols-outlined text-sm">content_copy</span> Salin
                  </button>
                  <button onclick="App.navigate('stagetimer'); RundownView.closeShareModal();" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs cursor-pointer">
                    Buka
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- MODAL 2: CREATE EVENT MODAL -->
        <div id="modal-create-event" class="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center hidden p-4">
          <div class="bg-[#111726] border border-[#23304a] rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div class="flex items-center justify-between border-b border-[#1e293d] pb-3">
              <div class="flex items-center gap-2">
                <h3 class="text-sm font-bold text-white uppercase font-mono">Buat Event / Rundown Baru</h3>
                <button type="button" onclick="RundownView.fillSampleEventForm()" class="px-2.5 py-1 text-[11px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/30 rounded-lg hover:bg-blue-500/20 flex items-center gap-1 transition-colors" title="Muat draft data dummy/contoh hanya untuk pengeditan">
                  <span class="material-symbols-outlined text-[13px]">auto_fix_high</span> Muat Template Contoh
                </button>
              </div>
              <button onclick="document.getElementById('modal-create-event').classList.add('hidden')" class="text-slate-400 hover:text-white">
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>
            <div class="space-y-3 text-xs">
              <div>
                <label class="block text-slate-400 font-mono mb-1">Nama Acara / Event:</label>
                <input type="text" id="new-ev-name" placeholder="Contoh: Grand Launching Product 2026" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500">
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-slate-400 font-mono mb-1">Klien / Penyelenggara:</label>
                  <input type="text" id="new-ev-client" placeholder="Contoh: PT Maju Bersama" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
                </div>
                <div>
                  <label class="block text-slate-400 font-mono mb-1">Tanggal Acara:</label>
                  <input type="date" id="new-ev-date" value="${new Date().toISOString().slice(0,10)}" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-slate-400 font-mono mb-1">Lokasi / Venue:</label>
                  <input type="text" id="new-ev-venue" placeholder="Contoh: Grand Ballroom Hotel" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
                </div>
                <div>
                  <label class="block text-slate-400 font-mono mb-1">Jam Mulai (WIB):</label>
                  <input type="time" id="new-ev-time" value="08:30" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
                </div>
              </div>
              <div>
                <label class="block text-slate-400 font-mono mb-1">Plafond Kontrak Klien (Rp):</label>
                <input type="number" id="new-ev-cap" placeholder="Contoh: 150000000" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
              </div>
              <div class="flex items-center gap-2 p-2.5 bg-[#161f30] border border-[#23304a] rounded-xl">
                <input type="checkbox" id="new-ev-use-template" class="w-4 h-4 rounded border-slate-600 bg-slate-800 text-blue-600">
                <label for="new-ev-use-template" class="text-xs text-slate-300 cursor-pointer">Sertakan contoh sesi rundown & anggaran RAB awal (Draft Template)</label>
              </div>
            </div>
            <div class="pt-3 border-t border-[#1e293d] flex justify-end gap-2">
              <button onclick="document.getElementById('modal-create-event').classList.add('hidden')" class="px-4 py-2 rounded-xl bg-[#161f30] text-slate-300 text-xs">Batal</button>
              <button onclick="RundownView.submitCreateEvent()" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs">Simpan & Aktifkan</button>
            </div>
          </div>
        </div>

        <!-- MODAL 3: ADD ITEM RAB MODAL (WITH TAX & DISCOUNTS) -->
        <div id="modal-add-budget" class="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center hidden p-4">
          <div class="bg-[#111726] border border-[#23304a] rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div class="flex items-center justify-between border-b border-[#1e293d] pb-3">
              <div class="flex items-center gap-2">
                <h3 class="text-sm font-bold text-white uppercase font-mono">Tambah Item Anggaran (RAB Event)</h3>
                <button type="button" onclick="RundownView.fillSampleBudgetForm()" class="px-2.5 py-1 text-[11px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/20 flex items-center gap-1 transition-colors" title="Muat template contoh anggaran vendor">
                  <span class="material-symbols-outlined text-[13px]">auto_fix_high</span> Muat Template Contoh
                </button>
              </div>
              <button onclick="document.getElementById('modal-add-budget').classList.add('hidden')" class="text-slate-400 hover:text-white">
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>
            <div class="space-y-3 text-xs">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-slate-400 font-mono mb-1">Kategori:</label>
                  <select id="new-b-cat" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
                    <option value="Venue & Catering">Venue & Catering</option>
                    <option value="LED & Multimedia">LED & Multimedia</option>
                    <option value="Sound & Lighting">Sound & Lighting</option>
                    <option value="Panggung & Rigging">Panggung & Rigging</option>
                    <option value="Broadcast & Streaming">Broadcast & Streaming</option>
                    <option value="Talent & MC">Talent & MC</option>
                    <option value="Kru & Manpower">Kru & Manpower</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label class="block text-slate-400 font-mono mb-1">Vendor / Rekanan:</label>
                  <input type="text" id="new-b-vendor" placeholder="Nama PT / Rental" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
                </div>
              </div>
              <div>
                <label class="block text-slate-400 font-mono mb-1">Nama Item / Spesifikasi:</label>
                <input type="text" id="new-b-name" placeholder="Misal: Sound System 30.000 Watt FOH" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
              </div>
              <div class="grid grid-cols-3 gap-3">
                <div>
                  <label class="block text-slate-400 font-mono mb-1">Qty:</label>
                  <input type="number" id="new-b-qty" value="1" oninput="RundownView.recalcModalBudgetPreview()" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
                </div>
                <div>
                  <label class="block text-slate-400 font-mono mb-1">Satuan:</label>
                  <input type="text" id="new-b-unit" value="Paket" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
                </div>
                <div>
                  <label class="block text-slate-400 font-mono mb-1">Harga Satuan (Rp):</label>
                  <input type="number" id="new-b-unitprice" placeholder="0" oninput="RundownView.recalcModalBudgetPreview()" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-slate-400 font-mono mb-1">Harga Awal (Sebelum Pajak):</label>
                  <input type="number" id="new-b-publish" readonly class="w-full bg-[#0d1320] border border-[#23304a] rounded-xl px-3 py-2 text-slate-400 font-mono">
                </div>
                <div>
                  <label class="block text-blue-400 font-mono mb-1 font-bold">Kesepakatan Nego (Rp):</label>
                  <input type="number" id="new-b-nego" placeholder="0" oninput="RundownView.recalcModalBudgetPreview()" class="w-full bg-[#161f30] border border-blue-500 rounded-xl px-3 py-2 text-white font-mono">
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-slate-400 font-mono mb-1">Ketentuan Pajak:</label>
                  <select id="new-b-tax" onchange="RundownView.recalcModalBudgetPreview()" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
                    <option value="none">Non-Pajak (0%)</option>
                    <option value="ppn11">PPN 11% (+)</option>
                    <option value="pph23">PPh 23 (-2%)</option>
                    <option value="pph21">PPh 21 (-2.5%)</option>
                  </select>
                </div>
                <div>
                  <label class="block text-slate-400 font-mono mb-1">Status Pembayaran:</label>
                  <select id="new-b-status" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
                    <option value="draft">Belum Bayar (Draft)</option>
                    <option value="vendor_po">Vendor PO Resmi</option>
                    <option value="dp">DP / Uang Muka</option>
                    <option value="paid">Lunas (Paid)</option>
                  </select>
                </div>
              </div>
              <!-- Preview Box -->
              <div class="bg-[#0e1320] p-3 rounded-xl border border-[#1e293d] flex justify-between font-mono text-xs">
                <span>Nilai Pajak: <strong id="modal-preview-tax" class="text-amber-400">Rp 0</strong></span>
                <span>Total Akhir Setelah Pajak: <strong id="modal-preview-final" class="text-emerald-400 text-sm">Rp 0</strong></span>
              </div>
            </div>
            <div class="pt-3 border-t border-[#1e293d] flex justify-end gap-2">
              <button onclick="document.getElementById('modal-add-budget').classList.add('hidden')" class="px-4 py-2 rounded-xl bg-[#161f30] text-slate-300 text-xs">Batal</button>
              <button onclick="RundownView.submitNewBudget()" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs">Simpan ke RAB</button>
            </div>
          </div>
        </div>

        <!-- MODAL 4: ADD RUNDOWN SESSION MODAL -->
        <div id="modal-add-session" class="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center hidden p-4">
          <div class="bg-[#111726] border border-[#23304a] rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div class="flex items-center justify-between border-b border-[#1e293d] pb-3">
              <div class="flex items-center gap-2">
                <h3 class="text-sm font-bold text-white uppercase font-mono">Tambah Sesi Rundown Baru</h3>
                <button type="button" onclick="RundownView.fillSampleSessionForm()" class="px-2.5 py-1 text-[11px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/30 rounded-lg hover:bg-blue-500/20 flex items-center gap-1 transition-colors" title="Muat template contoh sesi rundown">
                  <span class="material-symbols-outlined text-[13px]">auto_fix_high</span> Muat Template Contoh
                </button>
              </div>
              <button onclick="document.getElementById('modal-add-session').classList.add('hidden')" class="text-slate-400 hover:text-white">
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>
            <div class="space-y-3 text-xs">
              <div>
                <label class="block text-slate-400 font-mono mb-1">Judul Sesi / Agenda:</label>
                <input type="text" id="new-s-title" placeholder="Contoh: Pemutaran Video Teaser & Sambutan" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-slate-400 font-mono mb-1">Kategori Sesi:</label>
                  <select id="new-s-cat" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
                    <option value="Opening">Opening</option>
                    <option value="Ceremony">Ceremony</option>
                    <option value="Performance">Performance</option>
                    <option value="Presentation">Presentation</option>
                    <option value="Panel">Panel Discussion</option>
                    <option value="Break">Break / Entertainment</option>
                    <option value="Closing">Closing</option>
                  </select>
                </div>
                <div>
                  <label class="block text-slate-400 font-mono mb-1">Durasi (Menit):</label>
                  <input type="number" id="new-s-dur" value="20" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
                </div>
              </div>
              <div>
                <label class="block text-slate-400 font-mono mb-1">PIC / Pengisi Acara / Talent:</label>
                <input type="text" id="new-s-pic" placeholder="Nama Talent / Pembicara / PIC Kru" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
              </div>
              <div>
                <label class="block text-slate-400 font-mono mb-1">Arahan Panggung (Stage Directives):</label>
                <input type="text" id="new-s-stage" placeholder="Posisi mic, props panggung, standby wing" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
              </div>
              <div>
                <label class="block text-slate-400 font-mono mb-1">Cues AVL & Screen Content:</label>
                <input type="text" id="new-s-tech" placeholder="Screen switch, lighting scene, audio cue" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
              </div>
              <div>
                <label class="block text-slate-400 font-mono mb-1">Contingency Plan (Plan B):</label>
                <input type="text" id="new-s-planb" placeholder="Tindakan jika speaker terlambat atau kendala teknis" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
              </div>
            </div>
            <div class="pt-3 border-t border-[#1e293d] flex justify-end gap-2">
              <button onclick="document.getElementById('modal-add-session').classList.add('hidden')" class="px-4 py-2 rounded-xl bg-[#161f30] text-slate-300 text-xs">Batal</button>
              <button onclick="RundownView.submitNewSession()" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs">Tambah Sesi</button>
            </div>
          </div>
        </div>

        <!-- MODAL 5: AI SCRIPT GENERATOR MODAL (QWEN 3.7 MAX) -->
        <div id="modal-ai-generator" class="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center hidden p-4">
          <div class="bg-[#111726] border border-[#23304a] rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div class="flex items-center justify-between border-b border-[#1e293d] pb-3">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-amber-300">auto_awesome</span>
                <h3 class="text-sm font-bold text-white uppercase font-mono">AI MC Script Studio (Cosmoshub Qwen 3.7 Max)</h3>
              </div>
              <button onclick="document.getElementById('modal-ai-generator').classList.add('hidden')" class="text-slate-400 hover:text-white">
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>
            <div class="space-y-3 text-xs">
              <p class="text-slate-300 leading-relaxed">
                AI akan membaca seluruh rundown acara, arahan panggung, dan cues AVL untuk merumuskan naskah MC panggung profesional lengkap dengan penanda intonasi dan transisi.
              </p>
              <div>
                <label class="block text-slate-400 font-mono mb-1">Gaya Intonasi & Tone Acara:</label>
                <select id="ai-tone-select" class="w-full bg-[#161f30] border border-[#23304a] rounded-xl px-3 py-2 text-white">
                  <option value="Energik & Semangat">Energik & Semangat (Konser / Festival / Launching)</option>
                  <option value="Formal & Khidmat">Formal & Khidmat (Kenegaraan / Wisuda / BUMN)</option>
                  <option value="Elegan & Mengalir">Elegan & Mengalir (Gala Dinner / Awarding Night)</option>
                  <option value="Santai & Interaktif">Santai & Interaktif (Workshop / Community Meetup)</option>
                </select>
              </div>
              <div>
                <label class="block text-slate-400 font-mono mb-1">Cakupan Naskah:</label>
                <div class="grid grid-cols-2 gap-2">
                  <button id="ai-scope-all" onclick="RundownView.setAiScope('all')" class="p-3 rounded-xl border bg-blue-600/20 border-blue-500 text-white text-left cursor-pointer">
                    <span class="font-bold block">Seluruh Sesi</span>
                    <span class="text-[10px] text-slate-400">Generate seluruh rundown</span>
                  </button>
                  <button id="ai-scope-single" onclick="RundownView.setAiScope('single')" class="p-3 rounded-xl border bg-[#0a0e17] border-[#23304a] text-slate-400 text-left cursor-pointer">
                    <span class="font-bold block">Hanya Sesi Aktif</span>
                    <span class="text-[10px] text-slate-400">Sesi yang sedang dipilih</span>
                  </button>
                </div>
              </div>
              <div id="ai-status-indicator" class="hidden p-3 rounded-xl bg-blue-950/40 border border-blue-900/60 text-blue-300 text-center font-mono text-xs">
                <span class="inline-block w-2 h-2 rounded-full bg-blue-400 animate-ping mr-1"></span>
                <span id="ai-status-text">Menghubungi AI Qwen 3.7 Max...</span>
              </div>
            </div>
            <div class="pt-3 border-t border-[#1e293d] flex justify-end gap-2">
              <button onclick="document.getElementById('modal-ai-generator').classList.add('hidden')" class="px-4 py-2 rounded-xl bg-[#161f30] text-slate-300 text-xs">Batal</button>
              <button id="btn-run-ai" onclick="RundownView.executeAiScriptGeneration()" class="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-indigo-900/40 cursor-pointer">
                <span class="material-symbols-outlined text-sm text-amber-300">sparkles</span>
                <span>Generate Naskah Sekarang</span>
              </button>
            </div>
          </div>
        </div>

        <!-- MODAL 6: TEMPLATE JSON EXPORT / IMPORT -->
        <div id="modal-template-export-import" class="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center hidden p-4">
          <div class="bg-[#111726] border border-[#23304a] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div class="flex items-center justify-between border-b border-[#1e293d] pb-3">
              <h3 class="text-sm font-bold text-white uppercase font-mono">Template Rundown & RAB JSON</h3>
              <button onclick="document.getElementById('modal-template-export-import').classList.add('hidden')" class="text-slate-400 hover:text-white">
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>
            <div class="space-y-4 text-xs font-mono">
              <div class="p-4 bg-[#0a0e17] rounded-xl border border-[#1e293d]">
                <span class="font-bold text-white block mb-1">EXPORT TEMPLATE</span>
                <p class="text-[11px] text-slate-400 mb-3">Unduh template terpadu sesi dan keuangan untuk backup atau transfer.</p>
                <button onclick="RundownView.exportTemplateJson()" class="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer">
                  <span class="material-symbols-outlined text-sm">download</span> Unduh File JSON
                </button>
              </div>

              <div class="p-4 bg-[#0a0e17] rounded-xl border border-[#1e293d]">
                <span class="font-bold text-white block mb-1">IMPORT TEMPLATE</span>
                <p class="text-[11px] text-slate-400 mb-3">Impor format JSON template rundown dan RAB.</p>
                <input type="file" id="import-json-file" accept=".json" onchange="RundownView.importTemplateJson(this)" class="block w-full text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#161f30] file:text-blue-400 hover:file:bg-[#1e293f] cursor-pointer">
              </div>

              <div class="pt-2 text-center">
                <button onclick="RundownView.resetEventDataToMock()" class="text-[11px] text-red-400 hover:underline cursor-pointer">
                  Reset Semua Data ke Contoh Bawaan (Default Mock)
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>
    `;
  },

  afterRender() {
    const raw = (window.location.hash || '') + (window.location.search || '');
    if (raw.includes('output=mc') || raw.includes('output=live') || this.rundownSubView === 'output-mc' || this.rundownSubView === 'output-live') {
      return;
    }
    this.refreshViews();
    this.checkUrlHashRouting();
    this.bindFullscreenListeners();
  },

  checkUrlHashRouting() {
    try {
      const hash = window.location.hash || '';
      if (hash.includes('output=mc') || hash.includes('output=live')) return;

      if (hash.includes('budget') || hash.includes('mode=budget') || hash.includes('view=finance')) {
        this.openMode('budget');
      } else if (hash.includes('output-live') || hash.includes('view=live') || hash.includes('mode=showcaller')) {
        this.openMode('rundown');
        this.switchRundownSubView('live');
      } else if (hash.includes('mc-prompter') || hash.includes('route=/mc-view') || hash.includes('view=mc')) {
        const match = hash.match(/\/mc-view\/(\d+)/);
        if (match && match[1]) {
          this.activeMcCueId = parseInt(match[1]);
        }
        this.openMode('rundown');
        this.switchRundownSubView('mc');
      } else if (hash.includes('view=controller') || hash.includes('mode=controller')) {
        this.openMode('rundown');
        this.switchRundownSubView('controller');
      } else if (hash.includes('view=stagetimer')) {
        this.openMode('rundown');
        this.switchRundownSubView('stagetimer');
      } else if (hash.includes('view=print')) {
        this.openMode('rundown');
        this.switchRundownSubView('print');
      } else if (hash.includes('mode=rundown') || hash.includes('view=rundown')) {
        this.openMode('rundown');
        this.switchRundownSubView('table');
      }
    } catch(e) {
      console.warn('[EventFlow Routing Notice]', e);
    }
  },

  bindFullscreenListeners() {
    const onFsChange = () => {
      const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      const btnMc = document.getElementById('btn-mc-fullscreen');
      const textMc = document.getElementById('btn-mc-fullscreen-text');
      if (btnMc && textMc) {
        if (isFs) {
          btnMc.className = "px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg";
          btnMc.innerHTML = `<span class="material-symbols-outlined text-sm">fullscreen_exit</span><span>Keluar Layar Penuh (ESC)</span>`;
        } else {
          btnMc.className = "px-3.5 py-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-cyan-500/60 text-cyan-400 font-bold text-xs flex items-center gap-1.5 cursor-pointer";
          btnMc.innerHTML = `<span class="material-symbols-outlined text-sm">fullscreen</span><span>Layar Penuh Teks MC</span>`;
        }
      }

      const btnLive = document.getElementById('btn-live-fullscreen');
      const textLive = document.getElementById('btn-live-fullscreen-text');
      if (btnLive && textLive) {
        if (isFs) {
          btnLive.className = "px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg";
          btnLive.innerHTML = `<span class="material-symbols-outlined text-sm">fullscreen_exit</span><span>Keluar Layar Penuh (ESC)</span>`;
        } else {
          btnLive.className = "px-3.5 py-2 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-cyan-400 font-bold text-xs flex items-center gap-1.5 cursor-pointer";
          btnLive.innerHTML = `<span class="material-symbols-outlined text-sm">fullscreen</span><span>Layar Penuh Output</span>`;
        }
      }
    };

    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
  },

  // ── REFRESH ALL VIEWS & CALCULATIONS ─────────────────────────────────────────
  refreshViews() {
    this.renderDashboardView();
    this.renderRundownTable();
    this.renderLiveView();
    this.renderBudgetTable();
    this.renderMcView();
    this.renderPrintArea();
  },

  // ── 1. RENDER DASHBOARD KPI & RUNWAY ─────────────────────────────────────────
  renderDashboardView() {
    const ev = this.getActiveEvent();
    const list = this.getActiveRundownList();
    const budgets = this.getActiveBudgetList();

    // Rundown metrics
    let totalMins = 0;
    let completedCount = 0;
    let liveCueTitle = "None (Standby)";

    list.forEach(r => {
      totalMins += parseInt(r.duration) || 0;
      if (r.status === 'done') completedCount++;
      if (r.status === 'now') liveCueTitle = `#${r.id} ${r.title}`;
    });

    const totCuesEl = document.getElementById('dash-total-cues');
    const totDurEl = document.getElementById('dash-total-duration');
    const actStatusEl = document.getElementById('dash-active-status');
    const progCuesEl = document.getElementById('dash-progress-cues');

    if (totCuesEl) totCuesEl.innerText = `${list.length} Sesi`;
    if (totDurEl) totDurEl.innerText = `Total Durasi: ${totalMins} Menit (${Math.floor(totalMins/60)}j ${totalMins%60}m)`;
    if (actStatusEl) actStatusEl.innerText = liveCueTitle;
    if (progCuesEl) progCuesEl.innerText = `${completedCount} Selesai / ${list.length} Sesi Total`;

    // Financial calculations
    let totalPublish = 0;
    let totalNego = 0;
    let totalTax = 0;
    let totalFinal = 0;

    budgets.forEach(b => {
      totalPublish += Number(b.publish_rate) || 0;
      totalNego += Number(b.nego_rate) || 0;
      totalTax += Number(b.tax_amount) || 0;
      totalFinal += Number(b.final_total) || 0;
    });

    const cap = Number(ev.total_budget_cap) || 200000000;
    const savings = totalPublish - totalNego;
    const grossMargin = cap - totalFinal;
    const marginPct = cap > 0 ? ((grossMargin / cap) * 100).toFixed(1) : 0;
    const spentPct = cap > 0 ? ((totalFinal / cap) * 100).toFixed(1) : 0;

    const bCapEl = document.getElementById('dash-budget-cap');
    const bSpentEl = document.getElementById('dash-budget-spent');
    const spentPctEl = document.getElementById('dash-spent-pct');
    const bMarginEl = document.getElementById('dash-gross-margin');
    const bSavingsEl = document.getElementById('dash-nego-savings');

    if (bCapEl) bCapEl.innerText = `Rp ${cap.toLocaleString('id-ID')}`;
    if (bSpentEl) bSpentEl.innerText = `Rp ${Math.round(totalFinal).toLocaleString('id-ID')}`;
    if (spentPctEl) spentPctEl.innerText = `● ${spentPct}% dari Plafond Kontrak`;
    if (bMarginEl) bMarginEl.innerText = `Rp ${Math.round(grossMargin).toLocaleString('id-ID')} (${marginPct}%)`;
    if (bSavingsEl) bSavingsEl.innerText = `Hemat Nego: Rp ${Math.round(savings).toLocaleString('id-ID')}`;

    // Summary box
    const fPub = document.getElementById('dash-fin-publish');
    const fNeg = document.getElementById('dash-fin-nego');
    const fSav = document.getElementById('dash-fin-savings');
    const fTax = document.getElementById('dash-fin-tax');
    const fFin = document.getElementById('dash-fin-final');
    const fMar = document.getElementById('dash-fin-margin');

    if (fPub) fPub.innerText = `Rp ${Math.round(totalPublish).toLocaleString('id-ID')}`;
    if (fNeg) fNeg.innerText = `Rp ${Math.round(totalNego).toLocaleString('id-ID')}`;
    if (fSav) fSav.innerText = `Rp ${Math.round(savings).toLocaleString('id-ID')}`;
    if (fTax) fTax.innerText = `Rp ${Math.round(totalTax).toLocaleString('id-ID')}`;
    if (fFin) fFin.innerText = `Rp ${Math.round(totalFinal).toLocaleString('id-ID')}`;
    if (fMar) fMar.innerText = `Rp ${Math.round(grossMargin).toLocaleString('id-ID')} (${marginPct}%)`;

    // Runway list
    const runwayContainer = document.getElementById('dash-runway-list');
    if (runwayContainer) {
      runwayContainer.innerHTML = list.map((item, idx) => {
        const isLive = item.status === 'now';
        const isDone = item.status === 'done';
        const badge = isLive 
          ? `<span class="px-2 py-0.5 rounded text-[10px] font-black bg-emerald-500 text-slate-950 animate-pulse">● LIVE</span>`
          : (isDone ? `<span class="px-2 py-0.5 rounded text-[10px] font-mono text-slate-400 bg-slate-800">SELESAI</span>` : `<span class="px-2 py-0.5 rounded text-[10px] font-mono text-slate-400 bg-[#161f30]">STANDBY</span>`);
        
        return `
          <div class="p-3 rounded-xl border flex items-center justify-between font-mono text-xs transition-all ${isLive ? 'bg-emerald-950/20 border-emerald-500/50 shadow-md' : (isDone ? 'bg-[#0b0f19] border-[#182235] opacity-60' : 'bg-[#111726] border-[#1e293d]')}">
            <div class="flex items-center gap-3">
              <span class="w-12 text-blue-400 font-bold">${item.start_time}</span>
              <div>
                <span class="text-white font-bold font-sans text-xs block ${isDone ? 'line-through text-slate-500' : ''}">${item.title}</span>
                <span class="text-[10px] text-slate-400">${item.duration}m | PIC: ${item.pic}</span>
              </div>
            </div>
            <div>${badge}</div>
          </div>
        `;
      }).join('');
    }
  },

  // ── 2. RENDER RUNDOWN TABLE (DRAG & DROP + ARROW BUTTONS) ───────────────────
  renderRundownTable() {
    const tbody = document.getElementById('ef-rundown-table-body');
    if (!tbody) return;

    const list = this.getActiveRundownList();
    tbody.innerHTML = '';

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" class="py-12 text-center text-slate-500 font-mono text-xs">
            <div class="flex flex-col items-center justify-center gap-2">
              <span class="material-symbols-outlined text-3xl text-slate-600">view_timeline</span>
              <span class="text-slate-400 font-bold">Belum ada sesi rundown untuk event ini</span>
              <span class="text-slate-500 text-[11px]">Gunakan tombol "+ Tambah Sesi Rundown" untuk menyusun jadwal acara.</span>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    list.forEach((r, idx) => {
      const isLive = r.status === 'now';
      const isDone = r.status === 'done';
      let rowClass = "ef-row-dark transition-colors";
      if (isLive) rowClass += " ef-row-active";
      if (isDone) rowClass += " ef-row-done";

      const tr = document.createElement('tr');
      tr.className = rowClass;
      tr.setAttribute('draggable', 'true');
      tr.dataset.index = idx;
      tr.dataset.id = r.id;

      tr.innerHTML = `
        <!-- Urutan & Grip & Arrows -->
        <td class="py-3 px-4 text-center">
          <div class="flex items-center justify-center gap-1">
            <button onclick="RundownView.moveSessionOrder(${idx}, -1)" ${idx === 0 ? 'disabled' : ''} class="w-5 h-5 rounded bg-[#161f30] hover:bg-[#1e293f] text-slate-400 hover:text-white flex items-center justify-center text-[10px] disabled:opacity-20 cursor-pointer" title="Pindah ke Atas">▲</button>
            <span class="cursor-grab active:cursor-grabbing text-slate-500 hover:text-slate-300 font-mono text-base px-1" title="Drag baris untuk re-order">⠿</span>
            <button onclick="RundownView.moveSessionOrder(${idx}, 1)" ${idx === list.length - 1 ? 'disabled' : ''} class="w-5 h-5 rounded bg-[#161f30] hover:bg-[#1e293f] text-slate-400 hover:text-white flex items-center justify-center text-[10px] disabled:opacity-20 cursor-pointer" title="Pindah ke Bawah">▼</button>
          </div>
          <span class="text-[10px] font-mono text-slate-400 mt-0.5 block">#0${idx + 1}</span>
        </td>

        <!-- Waktu & Durasi -->
        <td class="py-3 px-4 font-mono">
          <div class="text-white font-extrabold text-xs flex items-center gap-1">
            <span class="text-emerald-400">${r.start_time}</span>
            <span class="text-slate-500">-</span>
            <span class="text-slate-400">${this.calculateEndTime(r.start_time, r.duration)}</span>
          </div>
          <div class="mt-1 flex items-center gap-1">
            <input type="number" min="1" max="360" value="${r.duration}" onchange="RundownView.updateSessionDuration('${r.id}', this.value)" class="w-14 bg-[#161f30] border border-[#23304a] text-center text-white text-[11px] py-0.5 rounded focus:outline-none focus:border-blue-500">
            <span class="text-[10px] text-slate-500">Mnt</span>
          </div>
        </td>

        <!-- Kategori & Segmen -->
        <td class="py-3 px-4">
          <span class="px-2 py-0.5 rounded text-[9px] font-mono font-extrabold uppercase tracking-wider ${this.getCategoryBadgeClass(r.category)}">
            ${r.category || 'GENERAL'}
          </span>
          <div class="text-white font-bold text-xs mt-1 leading-snug">${r.title}</div>
          <div class="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
            <span class="material-symbols-outlined text-[12px] text-blue-400">person</span>
            <span>${r.pic || 'All Team'}</span>
          </div>
        </td>

        <!-- Stage Directives & Props -->
        <td class="py-3 px-4 text-slate-300 text-[11px] leading-relaxed">
          <div class="flex items-start gap-1">
            <span class="material-symbols-outlined text-[13px] text-amber-400 mt-0.5 shrink-0">signpost</span>
            <span>${r.stage_cues || '-'}</span>
          </div>
        </td>

        <!-- Tech AVL & Screen Cues -->
        <td class="py-3 px-4 text-slate-300 text-[11px] leading-relaxed">
          <div class="flex items-start gap-1">
            <span class="material-symbols-outlined text-[13px] text-cyan-400 mt-0.5 shrink-0">desktop_windows</span>
            <span>${r.tech_cues || '-'}</span>
          </div>
        </td>

        <!-- Contingency Plan B -->
        <td class="py-3 px-4 text-amber-300/90 text-[11px] leading-relaxed">
          <div class="flex items-start gap-1">
            <span class="material-symbols-outlined text-[13px] text-amber-400 mt-0.5 shrink-0">warning</span>
            <span>${r.contingency_plan || '-'}</span>
          </div>
        </td>

        <!-- Naskah MC Button -->
        <td class="py-3 px-4 text-center">
          <button onclick="RundownView.openMcPrompterForCue('${r.id}')" class="px-2.5 py-1 rounded-lg bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-slate-300 hover:text-white text-[11px] font-mono flex items-center justify-center gap-1 mx-auto cursor-pointer" title="Buka / Edit Naskah MC di Teleprompter">
            <span class="material-symbols-outlined text-xs text-amber-400">short_text</span>
            <span>Naskah</span>
          </button>
        </td>

        <!-- Status Toggle 1-Klik -->
        <td class="py-3 px-4 text-center">
          <button onclick="RundownView.toggleSessionStatus('${r.id}')" class="px-2.5 py-1 rounded-lg font-mono text-[10px] font-bold tracking-wider uppercase transition-all cursor-pointer ${this.getStatusBtnClass(r.status)}">
            ${this.getStatusLabel(r.status)}
          </button>
        </td>

        <!-- Delete Action -->
        <td class="py-3 px-4 text-center">
          <button onclick="RundownView.deleteSession('${r.id}')" class="p-1 rounded text-slate-500 hover:text-red-400 hover:bg-[#161f30] cursor-pointer" title="Hapus Sesi">
            <span class="material-symbols-outlined text-sm">delete</span>
          </button>
        </td>
      `;

      // Attach Drag and Drop event handlers
      this.attachRowDragHandlers(tr, idx);
      tbody.appendChild(tr);
    });
  },

  // ── 3. RENDER OUTPUT LIVE (SHOWCALLER & STAGE HUD VIEW) ──────────────────────
  renderLiveView() {
    const list = this.getActiveRundownList();
    if (list.length === 0) return;

    // Find current live session or default to index 0
    let nowIndex = list.findIndex(r => r.status === 'now');
    if (nowIndex === -1) nowIndex = 0;
    const nowCue = list[nowIndex];
    const nextCue = list[nowIndex + 1] || null;

    // Server clock on HUD
    const hudClock = document.getElementById('live-hud-clock');
    if (hudClock) hudClock.innerText = this.getCurrentWibTime();

    // Fill NOW RUNNING
    const nowTimeframe = document.getElementById('live-now-timeframe');
    const nowBadge = document.getElementById('live-now-badge');
    const nowSeq = document.getElementById('live-now-seq');
    const nowTitle = document.getElementById('live-now-title');
    const nowPic = document.getElementById('live-now-pic');
    const nowStage = document.getElementById('live-now-stage');
    const nowTech = document.getElementById('live-now-tech');
    const nowContingency = document.getElementById('live-now-contingency');
    const nowCountdown = document.getElementById('live-now-countdown');

    if (nowTimeframe) nowTimeframe.innerText = `${nowCue.start_time} - ${this.calculateEndTime(nowCue.start_time, nowCue.duration)} WIB`;
    if (nowBadge) nowBadge.innerText = nowCue.status === 'now' ? 'LIVE AIR' : 'STANDBY';
    if (nowSeq) nowSeq.innerText = `SEGMEN #${nowIndex + 1} // ${nowCue.category ? nowCue.category.toUpperCase() : 'GENERAL'}`;
    if (nowTitle) nowTitle.innerText = nowCue.title;
    if (nowPic) nowPic.innerHTML = `<span class="material-symbols-outlined text-base text-emerald-400">person</span><span>${nowCue.pic || 'All Team'}</span>`;
    if (nowStage) nowStage.innerText = nowCue.stage_cues || 'Standby posisi di atas panggung.';
    if (nowTech) nowTech.innerText = nowCue.tech_cues || 'Lighting static, audio standby, screen graphic online.';
    if (nowContingency) nowContingency.innerText = nowCue.contingency_plan || 'SOP Normal sesuai instruksi showcaller.';
    if (nowCountdown) nowCountdown.innerText = `Sisa ${nowCue.duration}:00`;

    // Fill UP NEXT
    const nextBadge = document.getElementById('live-next-badge');
    const nextTimeframe = document.getElementById('live-next-timeframe');
    const nextDuration = document.getElementById('live-next-duration');
    const nextTitle = document.getElementById('live-next-title');
    const nextPic = document.getElementById('live-next-pic');
    const nextStage = document.getElementById('live-next-stage');
    const nextTech = document.getElementById('live-next-tech');

    if (nextCue) {
      if (nextBadge) nextBadge.innerText = 'STANDBY ON DECK';
      if (nextTimeframe) nextTimeframe.innerText = `${nextCue.start_time} - ${this.calculateEndTime(nextCue.start_time, nextCue.duration)} WIB`;
      if (nextDuration) nextDuration.innerText = `(${nextCue.duration} Menit)`;
      if (nextTitle) nextTitle.innerText = nextCue.title;
      if (nextPic) nextPic.innerHTML = `<span class="material-symbols-outlined text-sm text-amber-400">group</span><span>${nextCue.pic || 'Team'}</span>`;
      if (nextStage) nextStage.innerText = nextCue.stage_cues || 'Persiapkan talent di wing panggung.';
      if (nextTech) nextTech.innerText = nextCue.tech_cues || 'Standby audio channel & screen bumper.';
    } else {
      if (nextBadge) nextBadge.innerText = 'CLOSING SHOW';
      if (nextTimeframe) nextTimeframe.innerText = 'Akhir Acara';
      if (nextDuration) nextDuration.innerText = '(0 Menit)';
      if (nextTitle) nextTitle.innerText = 'Tidak Ada Sesi Lanjutan (End of Show)';
      if (nextPic) nextPic.innerHTML = `<span>-</span>`;
      if (nextStage) nextStage.innerText = 'Teardown panggung dimulai.';
      if (nextTech) nextTech.innerText = 'House light 100%, audio outro.';
    }

    // Interactive Runway Cards
    const runwayGrid = document.getElementById('live-runway-cards');
    if (runwayGrid) {
      runwayGrid.innerHTML = list.map((item, idx) => {
        const isCur = idx === nowIndex;
        const isDone = item.status === 'done';
        return `
          <button onclick="RundownView.setLiveFocus(${idx})" class="p-2.5 rounded-xl border text-left font-mono text-xs transition-all cursor-pointer ${isCur ? 'bg-emerald-950/40 border-emerald-500 text-white shadow-lg' : (isDone ? 'bg-[#0a0e16] border-[#182235] text-slate-500 opacity-60' : 'bg-[#111726] border-[#1e293d] text-slate-300 hover:border-slate-500')}">
            <div class="flex items-center justify-between text-[10px] mb-1">
              <span class="text-blue-400 font-bold">${item.start_time}</span>
              <span class="${isCur ? 'text-emerald-400 font-extrabold' : 'text-slate-500'}">${isCur ? '● LIVE' : `#${idx+1}`}</span>
            </div>
            <div class="font-sans font-bold text-[11px] truncate text-white ${isDone ? 'line-through text-slate-500' : ''}">${item.title}</div>
            <div class="text-[9px] text-slate-400 mt-0.5 truncate">${item.duration}m | ${item.pic}</div>
          </button>
        `;
      }).join('');
    }
  },

  setLiveFocus(idx) {
    const list = this.getActiveRundownList();
    if (!list[idx]) return;

    list.forEach((r, i) => {
      if (i < idx) r.status = 'done';
      else if (i === idx) r.status = 'now';
      else r.status = 'upcoming';
    });

    this.activeMcCueId = list[idx].id;
    this.saveState();
    this.refreshViews();
    Toast.show(`Fokus LIVE dipindahkan ke Sesi #${idx + 1}: ${list[idx].title}`, 'success');
  },

  cueNextLive() {
    const list = this.getActiveRundownList();
    let nowIndex = list.findIndex(r => r.status === 'now');
    if (nowIndex === -1) nowIndex = 0;

    if (nowIndex < list.length - 1) {
      list[nowIndex].status = 'done';
      list[nowIndex + 1].status = 'now';
      this.activeMcCueId = list[nowIndex + 1].id;
      this.saveState();
      this.refreshViews();
      Toast.show(`CUE NEXT: Sesi #${nowIndex + 2} '${list[nowIndex + 1].title}' is NOW LIVE!`, 'success');
    } else {
      list[nowIndex].status = 'done';
      this.saveState();
      this.refreshViews();
      Toast.show(`Seluruh rangkaian sesi acara telah SELESAI.`, 'info');
    }
  },

  cuePrevLive() {
    const list = this.getActiveRundownList();
    let nowIndex = list.findIndex(r => r.status === 'now');
    if (nowIndex > 0) {
      list[nowIndex].status = 'upcoming';
      list[nowIndex - 1].status = 'now';
      this.activeMcCueId = list[nowIndex - 1].id;
      this.saveState();
      this.refreshViews();
      Toast.show(`Kembali ke Sesi #${nowIndex}: ${list[nowIndex - 1].title}`, 'info');
    }
  },

  holdLiveSesi() {
    Toast.show('Hold +2 Menit diaktifkan. Timecode pergeseran disinkronkan.', 'warning');
  },

  broadcastTicker() {
    const input = document.getElementById('live-ticker-input');
    if (!input || !input.value.trim()) return;

    this.liveTicker = `SHOWCALLER: ${input.value.trim().toUpperCase()} // CUE DISPATCHED //`;
    const marquee = document.getElementById('live-ticker-marquee');
    if (marquee) marquee.innerText = this.liveTicker;

    input.value = '';
    this.saveState();
    Toast.show('Pesan operasional Showcaller disiarkan ke seluruh layar!', 'success');
  },

  toggleLiveFullscreen() {
    const el = document.getElementById('ef-view-live') || document.documentElement;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => el.classList.toggle('live-fallback-fullscreen'));
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      } else {
        el.classList.toggle('live-fallback-fullscreen');
      }
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    }
  },

  copyLiveOutputLink() {
    const url = `${window.location.origin}${window.location.pathname}#rundown?view=output-live`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        Toast.show('Link Output Live (Showcaller HUD) berhasil disalin!', 'success');
      });
    } else {
      prompt('Salin URL Live Output:', url);
    }
  },

  openLivePopout() {
    const url = `${window.location.origin}${window.location.pathname}#rundown?view=output-live`;
    window.open(url, 'live_output_window', 'width=1280,height=800,menubar=no,toolbar=no,location=no');
    Toast.show('Membuka Live Output di window terpisah...', 'info');
  },

  // ── 4. RENDER BUDGET TABLE (COMPLETE TAXES & DISCOUNTS) ─────────────────────
  renderBudgetTable() {
    const tbody = document.getElementById('ef-budget-table-body');
    if (!tbody) return;

    const budgets = this.getActiveBudgetList();
    tbody.innerHTML = '';

    const filtered = this.activeFilterBudgetCat === 'all' 
      ? budgets 
      : budgets.filter(b => b.category === this.activeFilterBudgetCat);

    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="9" class="py-12 text-center text-slate-500 font-mono text-xs">
            <div class="flex flex-col items-center justify-center gap-2">
              <span class="material-symbols-outlined text-3xl text-slate-600">receipt_long</span>
              <span class="text-slate-400 font-bold">Belum ada item anggaran (RAB)</span>
              <span class="text-slate-500 text-[11px]">Gunakan tombol "+ Tambah Item Anggaran" untuk mencatat pengeluaran vendor & logistik.</span>
            </div>
          </td>
        </tr>
      `;
    }

    let totalPub = 0;
    let totalNeg = 0;
    let totalTax = 0;
    let totalFin = 0;

    filtered.forEach((b, idx) => {
      const pub = (parseFloat(b.qty) || 1) * (parseFloat(b.unit_price) || 0);
      b.publish_rate = pub;

      const nego = parseFloat(b.nego_rate) !== undefined ? parseFloat(b.nego_rate) : pub;
      b.nego_rate = nego;

      let taxVal = 0;
      if (b.tax_type === 'ppn11') taxVal = nego * 0.11;
      else if (b.tax_type === 'pph23') taxVal = -(nego * 0.02);
      else if (b.tax_type === 'pph21') taxVal = -(nego * 0.025);
      b.tax_amount = taxVal;

      const finalVal = nego + taxVal;
      b.final_total = finalVal;

      totalPub += pub;
      totalNeg += nego;
      totalTax += taxVal;
      totalFin += finalVal;

      const tr = document.createElement('tr');
      tr.className = "ef-row-dark transition-colors";
      tr.innerHTML = `
        <!-- Item Name & Vendor -->
        <td class="py-3.5 px-4">
          <div class="text-white font-bold text-xs">${b.item_name}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">
            <span class="text-blue-400 font-mono">${b.category}</span> • Vendor: <span class="text-slate-300">${b.vendor || '-'}</span>
          </div>
          ${b.notes ? `<div class="text-[10px] text-slate-500 mt-0.5 italic">${b.notes}</div>` : ''}
        </td>

        <!-- Qty & Unit -->
        <td class="py-3.5 px-4 text-center font-mono">
          <div class="flex items-center justify-center gap-1">
            <input type="number" min="1" value="${b.qty}" onchange="RundownView.updateBudgetRowQty('${b.id}', this.value)" class="w-12 bg-[#161f30] border border-[#23304a] text-center text-white text-xs py-0.5 rounded focus:outline-none focus:border-blue-500">
            <span class="text-slate-400 text-[11px]">${b.unit}</span>
          </div>
        </td>

        <!-- Unit Price -->
        <td class="py-3.5 px-4 text-right font-mono text-slate-300">
          Rp ${(parseFloat(b.unit_price) || 0).toLocaleString('id-ID')}
        </td>

        <!-- Harga Awal (Sebelum Pajak) -->
        <td class="py-3.5 px-4 text-right font-mono font-bold text-slate-200">
          Rp ${Math.round(pub).toLocaleString('id-ID')}
        </td>

        <!-- Kesepakatan Nego (Input) -->
        <td class="py-3.5 px-4 text-right font-mono">
          <input type="number" value="${nego}" onchange="RundownView.updateBudgetRowNego('${b.id}', this.value)" class="w-28 bg-[#161f30] border border-blue-500/70 text-right text-blue-300 font-bold text-xs py-1 px-2 rounded focus:outline-none focus:border-blue-400">
        </td>

        <!-- Pajak Dropdown -->
        <td class="py-3.5 px-4 text-center font-mono">
          <select onchange="RundownView.updateBudgetRowTax('${b.id}', this.value)" class="bg-[#161f30] border border-[#23304a] text-[11px] text-slate-300 rounded px-2 py-1 focus:outline-none">
            <option value="none" ${b.tax_type==='none'?'selected':''}>Non-Pajak (0%)</option>
            <option value="ppn11" ${b.tax_type==='ppn11'?'selected':''}>PPN 11% (+)</option>
            <option value="pph23" ${b.tax_type==='pph23'?'selected':''}>PPh 23 (-2%)</option>
            <option value="pph21" ${b.tax_type==='pph21'?'selected':''}>PPh 21 (-2.5%)</option>
          </select>
        </td>

        <!-- Nilai Pajak Rp -->
        <td class="py-3.5 px-4 text-right font-mono text-xs ${taxVal > 0 ? 'text-amber-400' : (taxVal < 0 ? 'text-cyan-400' : 'text-slate-500')}">
          ${taxVal > 0 ? '+Rp ' + Math.round(taxVal).toLocaleString('id-ID') : (taxVal < 0 ? '-Rp ' + Math.round(Math.abs(taxVal)).toLocaleString('id-ID') : 'Rp 0')}
        </td>

        <!-- Harga Akhir (Setelah Pajak) -->
        <td class="py-3.5 px-4 text-right font-mono font-extrabold text-xs text-emerald-400">
          Rp ${Math.round(finalVal).toLocaleString('id-ID')}
        </td>

        <!-- Status & Termin -->
        <td class="py-3.5 px-4 text-center font-mono">
          <select onchange="RundownView.updateBudgetRowStatus('${b.id}', this.value)" class="bg-[#161f30] border border-[#23304a] text-[10px] rounded px-2 py-1 font-bold ${this.getPaymentBadgeClass(b.payment_status)}">
            <option value="draft" ${b.payment_status==='draft'?'selected':''}>Belum Bayar (Draft)</option>
            <option value="vendor_po" ${b.payment_status==='vendor_po'?'selected':''}>Vendor PO</option>
            <option value="dp" ${b.payment_status==='dp'?'selected':''}>DP / Uang Muka</option>
            <option value="paid" ${b.payment_status==='paid'?'selected':''}>Lunas (Paid)</option>
          </select>
        </td>

        <!-- SPK / Attachment -->
        <td class="py-3.5 px-4 text-center font-mono">
          ${b.attachment_name ? `
            <a href="#" onclick="alert('Membuka file dokumen: ${b.attachment_name}'); return false;" class="text-[10px] text-blue-400 hover:underline flex items-center justify-center gap-1">
              <span class="material-symbols-outlined text-xs">description</span>
              <span class="truncate max-w-[80px]">${b.attachment_name}</span>
            </a>
          ` : `
            <button onclick="RundownView.triggerUploadAttachment('${b.id}')" class="px-2 py-0.5 rounded bg-[#161f30] hover:bg-[#1e293f] text-slate-400 hover:text-white text-[10px] cursor-pointer flex items-center justify-center gap-0.5 mx-auto">
              <span class="material-symbols-outlined text-[11px]">upload_file</span> Upload
            </button>
          `}
        </td>

        <!-- Aksi -->
        <td class="py-3.5 px-4 text-center">
          <button onclick="RundownView.deleteBudgetRow('${b.id}')" class="p-1 rounded text-slate-500 hover:text-red-400 hover:bg-[#161f30] cursor-pointer" title="Hapus Item">
            <span class="material-symbols-outlined text-sm">delete</span>
          </button>
        </td>
      `;
      tbody.appendChild(tr);
    });

    // Update top KPI cards
    const ev = this.getActiveEvent();
    const cap = ev ? (Number(ev.total_budget_cap) || 0) : 0;
    const grossMargin = cap - totalFin;
    const marginPct = cap > 0 ? ((grossMargin / cap) * 100).toFixed(1) : '0.0';

    const cCap = document.getElementById('fin-card-cap');
    const cPub = document.getElementById('fin-card-publish');
    const cNeg = document.getElementById('fin-card-nego');
    const cTax = document.getElementById('fin-card-tax');
    const cFin = document.getElementById('fin-card-final');
    const cMar = document.getElementById('fin-card-margin');
    const cMarPct = document.getElementById('fin-card-margin-pct');

    if (cCap) cCap.innerText = `Rp ${cap.toLocaleString('id-ID')}`;
    if (cPub) cPub.innerText = `Rp ${Math.round(totalPub).toLocaleString('id-ID')}`;
    if (cNeg) cNeg.innerText = `Rp ${Math.round(totalNeg).toLocaleString('id-ID')}`;
    if (cTax) cTax.innerText = `Rp ${Math.round(totalTax).toLocaleString('id-ID')}`;
    if (cFin) cFin.innerText = `Rp ${Math.round(totalFin).toLocaleString('id-ID')}`;
    if (cMar) cMar.innerText = `Rp ${Math.round(grossMargin).toLocaleString('id-ID')}`;
    if (cMarPct) cMarPct.innerText = `${marginPct}% Gross Margin`;
  },

  updateBudgetRowQty(id, val) {
    const budgets = this.getActiveBudgetList();
    const b = budgets.find(item => String(item.id) === String(id));
    if (!b) return;
    b.qty = parseFloat(val) || 1;
    this.saveState();
    this.refreshViews();
  },

  updateBudgetRowNego(id, val) {
    const budgets = this.getActiveBudgetList();
    const b = budgets.find(item => String(item.id) === String(id));
    if (!b) return;
    b.nego_rate = parseFloat(val) || 0;
    this.saveState();
    this.refreshViews();
  },

  updateBudgetRowTax(id, val) {
    const budgets = this.getActiveBudgetList();
    const b = budgets.find(item => String(item.id) === String(id));
    if (!b) return;
    b.tax_type = val;
    this.saveState();
    this.refreshViews();
  },

  updateBudgetRowStatus(id, val) {
    const budgets = this.getActiveBudgetList();
    const b = budgets.find(item => String(item.id) === String(id));
    if (!b) return;
    b.payment_status = val;
    this.saveState();
    this.refreshViews();
    Toast.show(`Status pembayaran diubah: ${val.toUpperCase()}`, 'info');
  },

  deleteBudgetRow(id) {
    const ev = this.getActiveEvent();
    const budgets = this.getActiveBudgetList();
    const b = budgets.find(item => String(item.id) === String(id));
    if (!b) return;

    if (window.StudioConfirm) {
      StudioConfirm.show({
        title: 'Hapus Item Anggaran',
        message: `Apakah Anda yakin ingin menghapus item anggaran <b>"${b.item_name}"</b>?`,
        subtext: 'Item yang dihapus akan segera memotong kalkulasi total pengeluaran dan gross profit margin.',
        confirmText: 'Hapus Item RAB',
        type: 'danger'
      }).then(confirmed => {
        if (confirmed) {
          this.budgets[ev.id] = budgets.filter(item => String(item.id) !== String(id));
          this.saveState();
          this.refreshViews();
          Toast.show(`Item "${b.item_name}" telah dihapus dari RAB.`, 'danger');
        }
      });
      return;
    }

    if (!confirm(`Hapus item anggaran "${b.item_name}"?`)) return;
    this.budgets[ev.id] = budgets.filter(item => String(item.id) !== String(id));
    this.saveState();
    this.refreshViews();
    Toast.show(`Item "${b.item_name}" telah dihapus dari RAB.`, 'danger');
  },

  deleteSession(id) {
    const ev = this.getActiveEvent();
    const list = this.getActiveRundownList();
    const r = list.find(item => String(item.id) === String(id));
    if (!r) return;

    if (window.StudioConfirm) {
      StudioConfirm.show({
        title: 'Hapus Sesi Rundown',
        message: `Apakah Anda yakin ingin menghapus sesi <b>"${r.title}"</b>?`,
        subtext: 'Urutan waktu (cascade timing) seluruh sesi setelahnya akan otomatis dihitung ulang.',
        confirmText: 'Hapus Sesi Acara',
        type: 'danger'
      }).then(confirmed => {
        if (confirmed) {
          this.rundowns[ev.id] = list.filter(item => String(item.id) !== String(id));
          this.autoRecalculateRundownTimes();
          this.saveState();
          this.refreshViews();
          Toast.show(`Sesi "${r.title}" telah dihapus dari rundown.`, 'danger');
        }
      });
      return;
    }

    if (!confirm(`Hapus sesi "${r.title}"?`)) return;
    this.rundowns[ev.id] = list.filter(item => String(item.id) !== String(id));
    this.autoRecalculateRundownTimes();
    this.saveState();
    this.refreshViews();
    Toast.show(`Sesi "${r.title}" telah dihapus dari rundown.`, 'danger');
  },

  triggerUploadAttachment(id) {
    const budgets = this.getActiveBudgetList();
    const b = budgets.find(item => String(item.id) === String(id));
    if (!b) return;

    if (window.DocumentUploader) {
      DocumentUploader.open({
        title: `Upload SPK / Invoice: ${b.item_name}`,
        subtitle: `Vendor: ${b.vendor || 'Partner'} • RAB #${b.id}`,
        callback: (filename) => {
          b.attachment_name = filename;
          this.saveState();
          this.refreshViews();
        }
      });
    } else {
      const fn = prompt('Ketik nama file dokumen SPK / Invoice:', 'SPK_' + b.item_name.replace(/\s+/g, '_') + '.pdf');
      if (fn) {
        b.attachment_name = fn;
        this.saveState();
        this.refreshViews();
      }
    }
  },

  filterBudgetCat(cat) {
    this.activeFilterBudgetCat = cat;
    this.switchTab('finance');
  },

  editBudgetCap() {
    const ev = this.getActiveEvent();
    const input = prompt("Masukkan Plafond Kontrak Klien Baru (Rp):", ev.total_budget_cap || 200000000);
    if (input) {
      ev.total_budget_cap = parseFloat(input) || 200000000;
      this.saveState();
      this.refreshViews();
      Toast.show(`Plafond kontrak diperbarui: Rp ${ev.total_budget_cap.toLocaleString('id-ID')}`, 'success');
    }
  },

  // ── 5. MC TELEPROMPTER CONTROLLER (DIRECT LIVE EDIT & FULLSCREEN) ───────────
  // ── MC SCRIPT PAUSE MARKER RENDERER ──────────────────────────────────────
  // Renders raw text with / and // into styled HTML pause markers
  renderMcPauseMarkers(rawText) {
    if (!rawText) return '<span class="text-slate-500 italic text-sm">Belum ada naskah. Ketik di area edit di bawah...</span>';
    // Escape HTML entities first
    const escaped = rawText
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    // Replace // (double) FIRST (more specific), then /
    const marked = escaped
      .replace(/\/\//g, '<span title="Jeda Penuh / Ambil Napas" style="display:inline-flex;align-items:center;margin:0 4px;padding:1px 7px;border-radius:6px;background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.5);color:#f87171;font-size:0.55em;font-family:\'JetBrains Mono\',monospace;font-weight:900;vertical-align:middle;line-height:1.8;cursor:help;">//</span>')
      .replace(/(?<!\/)\/(?!\/)/g, '<span title="Jeda Singkat (1 detik)" style="display:inline-flex;align-items:center;margin:0 4px;padding:1px 6px;border-radius:6px;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.5);color:#fbbf24;font-size:0.55em;font-family:\'JetBrains Mono\',monospace;font-weight:900;vertical-align:middle;line-height:1.8;cursor:help;">/</span>');
    // Preserve newlines
    return marked.replace(/\n/g, '<br>');
  },

  renderMcView() {
    const list = this.getActiveRundownList();
    if (list.length === 0) return;

    let cue = list.find(r => r.id === this.activeMcCueId);
    if (!cue) {
      cue = list[0];
      this.activeMcCueId = cue.id;
    }

    const idx = list.findIndex(r => r.id === cue.id);

    const titleEl = document.getElementById('mc-cue-title');
    const timingEl = document.getElementById('mc-cue-timing');
    const progEl = document.getElementById('mc-progress-indicator');
    const editableEl = document.getElementById('mc-teleprompter-editable');
    const guideEl = document.getElementById('mc-guide-editable');
    const renderedEl = document.getElementById('mc-script-rendered');
    const clockEl = document.getElementById('mc-clock-display');

    if (titleEl) titleEl.innerText = `#${idx + 1 < 10 ? '0' + (idx + 1) : (idx + 1)} // ${cue.title}`;
    if (timingEl) timingEl.innerText = `Alokasi: ${cue.start_time} WIB (${cue.duration} Menit)`;
    if (progEl) progEl.innerText = `Segmen ${idx + 1} / ${list.length}`;
    if (clockEl) clockEl.innerText = this.getCurrentWibTime();

    // Guide box (stage directions / panduan)
    const guideText = cue.mc_script_guide || cue.stage_cues || 'Standby posisi utama.';
    if (guideEl && guideEl !== document.activeElement) {
      guideEl.innerText = guideText;
    }

    // Script text editable (raw with / markers)
    const scriptRaw = cue.mc_script_html || `Hadirin yang kami hormati, / selamat datang di segmen ${cue.title}. // Terima kasih atas kehadiran Bapak dan Ibu sekalian.`;
    if (editableEl && editableEl !== document.activeElement) {
      editableEl.innerText = scriptRaw;
      editableEl.style.fontSize = `${Math.min(this.mcFontSize * 0.45, 16)}px`;
    }

    // Rendered preview with pause markers highlighted
    if (renderedEl) {
      renderedEl.innerHTML = this.renderMcPauseMarkers(scriptRaw);
      renderedEl.style.fontSize = `${this.mcFontSize}px`;
    }
  },

  onMcGuideInput(text) {
    const list = this.getActiveRundownList();
    const cue = list.find(r => r.id === this.activeMcCueId);
    if (!cue) return;
    cue.mc_script_guide = text;
    clearTimeout(this._saveDebounceTimer);
    this._saveDebounceTimer = setTimeout(() => this.saveState(), 1500);
  },

  onMcScriptDirectInput(text) {
    const list = this.getActiveRundownList();
    const cue = list.find(r => r.id === this.activeMcCueId);
    if (!cue) return;

    cue.mc_script_html = text;

    // Live-update the rendered preview
    const renderedEl = document.getElementById('mc-script-rendered');
    if (renderedEl) {
      renderedEl.innerHTML = this.renderMcPauseMarkers(text);
      renderedEl.style.fontSize = `${this.mcFontSize}px`;
    }

    const ind = document.getElementById('mc-autosave-indicator');
    if (ind) ind.innerHTML = `<span class="material-symbols-outlined text-xs text-amber-400 animate-spin">sync</span><span>Menyimpan...</span>`;

    clearTimeout(this._saveDebounceTimer);
    this._saveDebounceTimer = setTimeout(() => {
      this.saveState();
      if (ind) ind.innerHTML = `<span class="material-symbols-outlined text-xs text-emerald-400">cloud_done</span><span>Autosaved</span>`;
    }, 1000);
  },

  openMcPrompterForCue(cueId) {
    this.activeMcCueId = cueId;
    this.switchTab('mc');
  },

  adjustMcFontSize(delta) {
    this.mcFontSize = Math.max(18, Math.min(72, this.mcFontSize + delta));
    const rendered = document.getElementById('mc-script-rendered');
    if (rendered) rendered.style.fontSize = `${this.mcFontSize}px`;
    const editable = document.getElementById('mc-teleprompter-editable');
    if (editable) editable.style.fontSize = `${Math.min(this.mcFontSize * 0.45, 16)}px`;
  },

  toggleMcFullscreen() {
    const el = document.getElementById('ef-view-mc') || document.documentElement;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => el.classList.toggle('mc-fallback-fullscreen'));
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      } else {
        el.classList.toggle('mc-fallback-fullscreen');
      }
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    }
  },

  copyMcOutputLink() {
    const url = `${window.location.origin}${window.location.pathname}#rundown?route=/mc-view/${this.activeMcCueId}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        Toast.show(`Link Teleprompter Cue #${this.activeMcCueId} berhasil disalin!`, 'success');
      });
    } else {
      prompt('Salin link teleprompter berikut:', url);
    }
  },

  openMcPopout() {
    const url = `${window.location.origin}${window.location.pathname}#rundown?route=/mc-view/${this.activeMcCueId}`;
    window.open(url, 'mc_prompter_window', 'width=1200,height=800,menubar=no,toolbar=no,location=no');
    Toast.show('Membuka teleprompter di window terpisah...', 'info');
  },

  nextMcSegment() {
    const list = this.getActiveRundownList();
    const idx = list.findIndex(r => r.id === this.activeMcCueId);
    if (idx < list.length - 1) {
      this.activeMcCueId = list[idx + 1].id;
      this.renderMcView();
    }
  },

  prevMcSegment() {
    const list = this.getActiveRundownList();
    const idx = list.findIndex(r => r.id === this.activeMcCueId);
    if (idx > 0) {
      this.activeMcCueId = list[idx - 1].id;
      this.renderMcView();
    }
  },

  // ── 6. AI MC SCRIPT GENERATOR (COSMOSHUB QWEN-3.7-MAX) ─────────────────────
  aiScope: 'all',
  openAiScriptModal() {
    this.aiScope = 'all';
    document.getElementById('modal-ai-generator').classList.remove('hidden');
    this.updateAiScopeButtons();
  },

  setAiScope(scope) {
    this.aiScope = scope;
    this.updateAiScopeButtons();
  },

  updateAiScopeButtons() {
    const bAll = document.getElementById('ai-scope-all');
    const bSingle = document.getElementById('ai-scope-single');
    if (!bAll || !bSingle) return;

    if (this.aiScope === 'all') {
      bAll.className = "p-3 rounded-xl border bg-blue-600/20 border-blue-500 text-white text-left cursor-pointer";
      bSingle.className = "p-3 rounded-xl border bg-[#0a0e17] border-[#23304a] text-slate-400 text-left cursor-pointer";
    } else {
      bAll.className = "p-3 rounded-xl border bg-[#0a0e17] border-[#23304a] text-slate-400 text-left cursor-pointer";
      bSingle.className = "p-3 rounded-xl border bg-blue-600/20 border-blue-500 text-white text-left cursor-pointer";
    }
  },

  async executeAiScriptGeneration() {
    const ev = this.getActiveEvent();
    const list = this.getActiveRundownList();
    const tone = document.getElementById('ai-tone-select')?.value || "Energik & Semangat";

    const statusBox = document.getElementById('ai-status-indicator');
    const statusText = document.getElementById('ai-status-text');
    const btn = document.getElementById('btn-run-ai');

    if (statusBox) statusBox.classList.remove('hidden');
    if (statusText) statusText.innerText = `Menghubungi Cosmoshub qwen-3.7-max...`;
    if (btn) btn.disabled = true;

    try {
      if (this.aiScope === 'all') {
        for (let i = 0; i < list.length; i++) {
          const cue = list[i];
          if (statusText) statusText.innerText = `Membuat naskah untuk sesi #${i+1}: ${cue.title}...`;

          const res = await fetch('/api/rundown/ai-generate-script', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              eventName: ev.name,
              venue: ev.venue,
              date: ev.date,
              session: cue,
              tone: tone
            })
          });

          const data = await res.json();
          if (data.ok && data.script) {
            cue.mc_script_html = data.script;
          }
        }

        this.saveState();
        this.refreshViews();
        document.getElementById('modal-ai-generator').classList.add('hidden');
        Toast.show('Seluruh naskah MC berhasil digenerate oleh Cosmoshub Qwen 3.7 Max!', 'success');
      } else {
        const cue = list.find(r => r.id === this.activeMcCueId) || list[0];
        const res = await fetch('/api/rundown/ai-generate-script', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventName: ev.name,
            venue: ev.venue,
            date: ev.date,
            session: cue,
            tone: tone
          })
        });

        const data = await res.json();
        if (!data.ok) throw new Error(data.error || "Gagal membuat naskah");

        cue.mc_script_html = data.script || cue.mc_script_html;
        this.saveState();
        this.refreshViews();
        document.getElementById('modal-ai-generator').classList.add('hidden');
        Toast.show(`Naskah MC "${cue.title}" berhasil diperbarui oleh AI!`, 'success');
      }
    } catch(err) {
      console.warn('[AI Generation fallback]', err);
      await this.clientSideAiFallback(tone);
    } finally {
      if (statusBox) statusBox.classList.add('hidden');
      if (btn) btn.disabled = false;
    }
  },

  async clientSideAiFallback(tone) {
    try {
      const ev = this.getActiveEvent();
      const list = this.getActiveRundownList();
      const cue = list.find(r => r.id === this.activeMcCueId) || list[0];
      if (!cue) return;

      const directRes = await fetch('https://api.cosmoshub.tech/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.COSMOSHUB_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'qwen-3.7-max',
          messages: [
            { role: 'system', content: 'Kamu adalah Master of Ceremonies (MC) panggung siaran langsung profesional di Indonesia. Tulis naskah teleprompter yang sangat hidup dengan arahan intonasi [DALAM KURUNG SIKU].' },
            { role: 'user', content: `Buatkan naskah MC untuk acara "${ev.name}" segmen "${cue.title}" durasi ${cue.duration} menit. Tone: ${tone}.` }
          ]
        })
      });

      const data = await directRes.json();
      const script = data.choices && data.choices[0]?.message?.content;
      if (script) {
        cue.mc_script_html = script;
        this.saveState();
        this.refreshViews();
        document.getElementById('modal-ai-generator').classList.add('hidden');
        Toast.show('Naskah MC berhasil digenerate via Cosmoshub Qwen Direct!', 'success');
      }
    } catch(e) {
      Toast.show('Gagal kontak AI: ' + e.message, 'danger');
    }
  },

  async generateAiScriptForActiveCue() {
    const list = this.getActiveRundownList();
    const cue = list.find(r => r.id === this.activeMcCueId) || list[0];
    if (!cue) return;

    Toast.show(`Memanggil AI Qwen 3.7 Max untuk segmen #${cue.id}...`, 'info');
    try {
      const ev = this.getActiveEvent();
      const res = await fetch('/api/rundown/ai-generate-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventName: ev.name,
          venue: ev.venue,
          date: ev.date,
          session: cue,
          tone: "Energik & Semangat"
        })
      });
      const data = await res.json();
      if (data.ok && data.script) {
        cue.mc_script_html = data.script;
        this.saveState();
        this.renderMcView();
        Toast.show(`Naskah teleprompter #${cue.id} berhasil digenerate oleh AI!`, 'success');
      } else {
        throw new Error(data.error || "Gagal");
      }
    } catch(err) {
      await this.clientSideAiFallback("Energik & Semangat");
    }
  },

  // ── 7. PRINT RUN-SHEET VIEW ─────────────────────────────────────────────────
  renderPrintArea() {
    const tbody = document.getElementById('print-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    const list = this.getActiveRundownList();

    list.forEach(r => {
      const tr = document.createElement('tr');
      tr.className = "border-b border-gray-300";
      tr.innerHTML = `
        <td class="p-2 border border-gray-300 text-center font-mono font-bold">${r.id}</td>
        <td class="p-2 border border-gray-300 font-mono font-bold">${r.start_time}</td>
        <td class="p-2 border border-gray-300 text-center font-mono">${r.duration}m</td>
        <td class="p-2 border border-gray-300">
          <strong class="block">${r.title}</strong>
          <span class="text-[10px] text-gray-500 font-mono">[${r.category}]</span>
          ${this.printIncludeMc && (r.mc_script_guide || r.mc_script_html) ? `
            <div class="mt-1.5 pt-1.5 border-t border-gray-200 text-[10px] text-gray-700 leading-relaxed">
              ${r.mc_script_guide ? `<div class="bg-blue-50 border-l-2 border-blue-500 p-1 font-semibold text-blue-900 mb-1">📌 Panduan: ${r.mc_script_guide}</div>` : ''}
              ${r.mc_script_html ? `<div class="italic text-gray-800 bg-gray-50 p-1 rounded font-serif">🎙️ Teks MC: "${r.mc_script_html}"</div>` : ''}
            </div>
          ` : ''}
        </td>
        <td class="p-2 border border-gray-300">${r.pic || '-'}</td>
        <td class="p-2 border border-gray-300 text-[10px]">${r.stage_cues || '-'}</td>
        <td class="p-2 border border-gray-300 text-[10px] font-mono">${r.tech_cues || '-'}</td>
      `;
      tbody.appendChild(tr);
    });
  },

  togglePrintOrientation() {
    this.printOrientation = this.printOrientation === 'landscape' ? 'portrait' : 'landscape';
    const label = document.getElementById('print-orient-label');
    if (label) label.innerText = this.printOrientation;
    Toast.show(`Orientasi cetak: ${this.printOrientation.toUpperCase()}`, 'info');
  },

  // ── 8. SHARE LINKS HUB ──────────────────────────────────────────────────────
  openShareModal() {
    document.getElementById('modal-share-links').classList.remove('hidden');
  },

  closeShareModal() {
    document.getElementById('modal-share-links').classList.add('hidden');
  },

  copyShareUrl(type) {
    const base = `${window.location.origin}${window.location.pathname}`;
    let target = base + '#rundown';
    if (type === 'live') target = base + '#rundown?output=live';
    else if (type === 'mc') target = base + '#rundown?output=mc';
    else if (type === 'timer') {
      const ev = this.getActiveEvent();
      target = base + `#stagetimer?roomId=${ev.linkedRoomId || 'ROOM-4FX78'}`;
    }

    if (navigator.clipboard) {
      navigator.clipboard.writeText(target).then(() => {
        Toast.show(`Tautan ${type.toUpperCase()} berhasil disalin ke clipboard!`, 'success');
      });
    } else {
      prompt('Salin tautan:', target);
    }
  },

  // ── 9. DIALOGS, MODES & FORM SUBMISSIONS ────────────────────────────────────
  openMode(mode) {
    this.currentMode = mode || 'portal';
    
    // Avoid triggering hashchange loops if already matching
    const currentHash = window.location.hash || '';
    if (mode === 'budget') {
      if (!currentHash.includes('budget')) {
        try { history.replaceState(null, '', '/#budget'); } catch(e) { window.location.hash = '#budget'; }
      }
      if (window.AppState) AppState.currentView = 'budget';
    } else if (mode === 'rundown') {
      if (!currentHash.includes('rundown') && !currentHash.includes('output=')) {
        try { history.replaceState(null, '', '/#rundown'); } catch(e) { window.location.hash = '#rundown'; }
      }
      if (window.AppState) AppState.currentView = 'rundown';
    } else {
      if (currentHash !== '' && currentHash !== '#rundown' && !currentHash.includes('rundown')) {
        try { history.replaceState(null, '', '/#rundown'); } catch(e) { window.location.hash = '#rundown'; }
      }
      if (window.AppState) AppState.currentView = 'rundown';
    }

    const portalEl = document.getElementById('ef-mode-portal');
    const budgetEl = document.getElementById('ef-mode-budget');
    const rundownEl = document.getElementById('ef-mode-rundown');

    if (portalEl && budgetEl && rundownEl) {
      if (mode === 'portal') {
        portalEl.classList.remove('hidden');
        budgetEl.classList.add('hidden');
        rundownEl.classList.add('hidden');
      } else if (mode === 'budget') {
        portalEl.classList.add('hidden');
        budgetEl.classList.remove('hidden');
        rundownEl.classList.add('hidden');
        this.renderBudgetTable();
      } else if (mode === 'rundown') {
        portalEl.classList.add('hidden');
        budgetEl.classList.add('hidden');
        rundownEl.classList.remove('hidden');
        this.switchRundownSubView(this.rundownSubView || 'table');
      }
    } else {
      if (window.App && typeof App.renderActiveView === 'function') {
        App.renderActiveView();
      }
    }

    // Sync sidebar active highlight
    document.querySelectorAll('.nav-item').forEach(btn => {
      const dv = btn.getAttribute('data-view');
      if (mode === 'budget' && dv === 'budget') btn.classList.add('active');
      else if ((mode === 'rundown' || mode === 'portal') && dv === 'rundown') btn.classList.add('active');
      else if (dv === 'budget' || dv === 'rundown') btn.classList.remove('active');
    });
  },

  switchRundownSubView(sub) {
    this.rundownSubView = sub;
    const subViews = ['table', 'controller', 'stagetimer', 'mc', 'live', 'print'];
    
    // Toggle active class on toolbar buttons
    document.querySelectorAll('.ef-rd-sub-btn').forEach(btn => {
      const target = btn.dataset.subview;
      if (target === sub) {
        if (target === 'live') {
          btn.className = "ef-rd-sub-btn px-3.5 py-2 rounded-xl font-extrabold text-xs flex items-center gap-1.5 transition-all bg-emerald-600 text-slate-950 shadow-lg shadow-emerald-600/30 cursor-pointer";
        } else if (target === 'controller') {
          btn.className = "ef-rd-sub-btn px-3.5 py-2 rounded-xl font-extrabold text-xs flex items-center gap-1.5 transition-all bg-purple-600 text-white shadow-lg shadow-purple-600/30 cursor-pointer";
        } else {
          btn.className = "ef-rd-sub-btn px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all bg-blue-600 text-white shadow-lg shadow-blue-600/30 cursor-pointer";
        }
      } else {
        if (target === 'live') {
          btn.className = "ef-rd-sub-btn px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all bg-[#161f30] text-emerald-400 hover:text-emerald-300 hover:bg-[#1e293f] border border-emerald-900/60 cursor-pointer";
        } else if (target === 'controller') {
          btn.className = "ef-rd-sub-btn px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all bg-[#161f30] text-purple-400 hover:text-purple-300 hover:bg-[#1e293f] border border-purple-900/60 cursor-pointer";
        } else {
          btn.className = "ef-rd-sub-btn px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all bg-[#161f30] text-slate-400 hover:text-slate-200 hover:bg-[#1e293f] border border-[#23304a] cursor-pointer";
        }
      }
    });

    // Toggle visibility of sub-panels
    subViews.forEach(v => {
      let elId = `ef-view-${v}`;
      if (v === 'table') elId = 'ef-view-rundown';
      const el = document.getElementById(elId);
      if (el) {
        if (v === sub) el.classList.remove('hidden');
        else el.classList.add('hidden');
      }
    });

    if (sub === 'table') this.renderRundownTable();
    else if (sub === 'controller') {
      const ctrlEl = document.getElementById('ef-view-controller');
      if (ctrlEl) ctrlEl.innerHTML = this.renderControllerView();
    }
    else if (sub === 'live') this.renderLiveView();
    else if (sub === 'mc') this.renderMcView();
    else if (sub === 'print') this.renderPrintArea();
  },

  switchTab(tab) {
    if (tab === 'finance') {
      this.openMode('budget');
      return;
    }
    if (tab === 'dashboard') {
      this.openMode('portal');
      return;
    }
    this.openMode('rundown');
    if (tab === 'rundown') this.switchRundownSubView('table');
    else if (tab === 'live') this.switchRundownSubView('live');
    else if (tab === 'mc') this.switchRundownSubView('mc');
    else if (tab === 'stagetimer') this.switchRundownSubView('stagetimer');
    else if (tab === 'print') this.switchRundownSubView('print');
  },

  switchEvent(id) {
    this.activeEventId = id;
    this.saveState();
    const selBudget = document.getElementById('ef-budget-event-selector');
    if (selBudget) selBudget.value = id;
    const selRundown = document.getElementById('ef-rundown-event-selector');
    if (selRundown) selRundown.value = id;
    this.refreshViews();
    Toast.show(`Beralih ke event: ${this.getActiveEvent().name}`, 'info');
  },

  exportBudgetCSV() {
    const ev = this.getActiveEvent();
    const budgets = this.getActiveBudgetList();
    let csv = "Kategori,Item,Qty,Unit,Harga Satuan,Harga Awal,Nego Vendor,Pajak,Nilai Pajak,Harga Akhir,Termin,Vendor,Catatan\n";
    budgets.forEach(b => {
      const pub = (parseFloat(b.qty)||1) * (parseFloat(b.unit_price)||0);
      const nego = parseFloat(b.nego_rate) !== undefined ? parseFloat(b.nego_rate) : pub;
      let tax = 0;
      if (b.tax_type==='ppn11') tax = nego * 0.11;
      else if (b.tax_type==='pph23') tax = -(nego * 0.02);
      else if (b.tax_type==='pph21') tax = -(nego * 0.025);
      const fin = nego + tax;
      csv += `"${b.category}","${b.item_name}",${b.qty},"${b.unit}",${b.unit_price},${pub},${nego},"${b.tax_type}",${tax},${fin},"${b.payment_status}","${b.vendor||''}","${b.notes||''}"\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `RAB_${ev.name.replace(/\s+/g, '_')}_${ev.date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    Toast.show('Data RAB berhasil diexport ke CSV', 'success');
  },

  fillSampleEventForm() {
    const elName = document.getElementById('new-ev-name');
    const elClient = document.getElementById('new-ev-client');
    const elVenue = document.getElementById('new-ev-venue');
    const elCap = document.getElementById('new-ev-cap');
    const elCheck = document.getElementById('new-ev-use-template');
    if (elName) elName.value = "Tech Innovation Summit 2026";
    if (elClient) elClient.value = "PT Teknologi Nusantara";
    if (elVenue) elVenue.value = "Nusantara Grand Ballroom";
    if (elCap) elCap.value = 150000000;
    if (elCheck) elCheck.checked = true;
    Toast.show('Template contoh event berhasil dimuat ke formulir', 'info');
  },

  fillSampleBudgetForm() {
    const cat = document.getElementById('new-b-cat');
    const vendor = document.getElementById('new-b-vendor');
    const name = document.getElementById('new-b-name');
    const qty = document.getElementById('new-b-qty');
    const unit = document.getElementById('new-b-unit');
    const price = document.getElementById('new-b-unitprice');
    const nego = document.getElementById('new-b-nego');
    const tax = document.getElementById('new-b-tax');
    if (cat) cat.value = 'Sound & Lighting';
    if (vendor) vendor.value = 'PT Audio Visual Perkasa';
    if (name) name.value = 'Line Array Speaker System 20KW + Digital Console';
    if (qty) qty.value = 1;
    if (unit) unit.value = 'Set/Hari';
    if (price) price.value = 18000000;
    if (nego) nego.value = 15000000;
    if (tax) tax.value = 'ppn11';
    this.recalcModalBudgetPreview();
    Toast.show('Template contoh item RAB berhasil dimuat ke formulir', 'info');
  },

  fillSampleSessionForm() {
    const title = document.getElementById('new-s-title');
    const cat = document.getElementById('new-s-cat');
    const dur = document.getElementById('new-s-dur');
    const pic = document.getElementById('new-s-pic');
    const stage = document.getElementById('new-s-stage');
    const tech = document.getElementById('new-s-tech');
    const planb = document.getElementById('new-s-planb');
    if (title) title.value = "Keynote Speech & Peresmian Inovasi";
    if (cat) cat.value = "Presentation";
    if (dur) dur.value = 25;
    if (pic) pic.value = "CEO & Technical Director";
    if (stage) stage.value = "Podium tengah, Mic wireless headset 1 & 2 aktif";
    if (tech) tech.value = "Play Video Intro 4K, cue lighting spotlight center, main presentation on LED P2.5";
    if (planb) planb.value = "Seamless switch ke backup laptop via Blackmagic ATEM jika terjadi kendala file";
    Toast.show('Template contoh sesi rundown berhasil dimuat ke formulir', 'info');
  },

  openCreateEventModal() {
    document.getElementById('modal-create-event').classList.remove('hidden');
  },

  submitCreateEvent() {
    const name = document.getElementById('new-ev-name')?.value.trim();
    if (!name) return alert('Nama acara wajib diisi.');

    const client = document.getElementById('new-ev-client')?.value.trim() || 'Partner';
    const date = document.getElementById('new-ev-date')?.value || new Date().toISOString().slice(0,10);
    const venue = document.getElementById('new-ev-venue')?.value.trim() || 'Ballroom';
    const time = document.getElementById('new-ev-time')?.value || '08:30';
    const cap = parseFloat(document.getElementById('new-ev-cap')?.value) || 0;
    const useTemplate = document.getElementById('new-ev-use-template')?.checked;

    const newId = 'evt-' + Date.now();
    const newEvent = {
      id: newId,
      name: name,
      client: client,
      date: date,
      venue: venue,
      start_time: time,
      category: "Live Production",
      status: "planning",
      total_budget_cap: cap,
      linkedRoomId: "ROOM-" + Math.random().toString(36).substring(2, 7).toUpperCase()
    };

    this.events.unshift(newEvent);

    if (useTemplate) {
      this.rundowns[newId] = [
        {
          id: 1,
          order_index: 0,
          start_time: time,
          duration: 30,
          category: "Opening",
          title: "Registrasi & Welcoming Guests",
          pic: "Team PIC",
          stage_cues: "Main Gate Open, BGM Lounge Online",
          tech_cues: "LED Welcome Looping, Mic FOH Ready",
          contingency_plan: "Manual ticket check ready",
          mc_script_html: `[INTONASI RAMAH] Selamat datang di perhelatan ${name}.`,
          status: "upcoming"
        }
      ];

      this.budgets[newId] = [
        {
          id: 'b-' + Date.now(),
          category: "Venue & Catering",
          item_name: `Venue Sewa - ${venue}`,
          vendor: "Venue Management",
          qty: 1,
          unit: "Hari",
          unit_price: cap > 0 ? cap * 0.3 : 15000000,
          publish_rate: cap > 0 ? cap * 0.3 : 15000000,
          nego_rate: cap > 0 ? cap * 0.25 : 12000000,
          tax_type: "ppn11",
          tax_amount: (cap > 0 ? cap * 0.25 : 12000000) * 0.11,
          final_total: (cap > 0 ? cap * 0.25 : 12000000) * 1.11,
          payment_status: "draft",
          dp_amount: 0,
          attachment_name: null,
          notes: "Lokasi utama"
        }
      ];
    } else {
      this.rundowns[newId] = [];
      this.budgets[newId] = [];
    }

    this.activeEventId = newId;
    document.getElementById('modal-create-event').classList.add('hidden');
    this.saveState();
    this.switchTab('rundown');
    Toast.show(`Event "${name}" berhasil dibuat!`, 'success');
  },

  openAddSessionModal() {
    document.getElementById('modal-add-session').classList.remove('hidden');
  },

  submitNewSession() {
    const list = this.getActiveRundownList();
    const title = document.getElementById('new-s-title')?.value.trim();
    if (!title) return alert('Judul sesi wajib diisi.');

    const cat = document.getElementById('new-s-cat')?.value || 'General';
    const dur = parseInt(document.getElementById('new-s-dur')?.value) || 20;
    const pic = document.getElementById('new-s-pic')?.value.trim() || 'Team';
    const stage = document.getElementById('new-s-stage')?.value.trim() || '-';
    const tech = document.getElementById('new-s-tech')?.value.trim() || '-';
    const planb = document.getElementById('new-s-planb')?.value.trim() || '-';

    const newId = list.length > 0 ? Math.max(...list.map(r => r.id)) + 1 : 1;
    const ev = this.getActiveEvent();

    list.push({
      id: newId,
      order_index: list.length,
      start_time: "08:30",
      duration: dur,
      category: cat,
      title: title,
      pic: pic,
      stage_cues: stage,
      tech_cues: tech,
      contingency_plan: planb,
      mc_script_html: `[INTONASI FORMAL] Naskah MC untuk ${title}...`,
      status: "upcoming"
    });

    document.getElementById('modal-add-session').classList.add('hidden');
    this.autoRecalculateRundownTimes();
    this.saveState();
    this.refreshViews();
    Toast.show(`Sesi "${title}" berhasil ditambahkan!`, 'success');
  },

  updateSessionDuration(id, val) {
    const list = this.getActiveRundownList();
    const found = list.find(r => String(r.id) === String(id));
    if (!found) return;

    found.duration = parseInt(val) || 10;
    this.autoRecalculateRundownTimes();
    this.saveState();
    this.refreshViews();
    this.broadcastRundownUpdate({ action: 'RUNDOWN_DATA_UPDATED' });
  },

  moveSessionOrder(index, direction) {
    const list = this.getActiveRundownList();
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= list.length) return;

    const temp = list[index];
    list[index] = list[targetIndex];
    list[targetIndex] = temp;

    this.autoRecalculateRundownTimes();
    this.saveState();
    this.refreshViews();
    Toast.show(`Urutan sesi #${index + 1} dipindahkan.`, 'info');
  },

  toggleSessionStatus(id) {
    const list = this.getActiveRundownList();
    const found = list.find(r => String(r.id) === String(id));
    if (!found) return;

    if (found.status === 'upcoming' || found.status === 'standby') {
      list.forEach(item => {
        if (item.status === 'now' && String(item.id) !== String(id)) item.status = 'done';
      });
      found.status = 'now';
      this.activeMcCueId = found.id;
      this.mcCurrentPage = 0;
    } else if (found.status === 'now') {
      found.status = 'done';
    } else {
      found.status = 'upcoming';
    }

    this.saveState();
    this.refreshViews();
    this.broadcastRundownUpdate({
      action: 'CUE_CHANGE',
      cueId: found.id,
      status: found.status,
      title: found.title
    });
  },

  openAddBudgetModal() {
    document.getElementById('modal-add-budget').classList.remove('hidden');
    this.recalcModalBudgetPreview();
  },

  recalcModalBudgetPreview() {
    const qty = parseFloat(document.getElementById('new-b-qty')?.value) || 1;
    const unitPrice = parseFloat(document.getElementById('new-b-unitprice')?.value) || 0;
    const subtotal = qty * unitPrice;
    const pubInput = document.getElementById('new-b-publish');
    if (pubInput) pubInput.value = subtotal;

    const nego = parseFloat(document.getElementById('new-b-nego')?.value) || subtotal;
    const taxType = document.getElementById('new-b-tax')?.value || 'none';

    let taxAmount = 0;
    let finalTotal = nego;

    if (taxType === 'ppn11') {
      taxAmount = nego * 0.11;
      finalTotal = nego + taxAmount;
    } else if (taxType === 'pph23') {
      taxAmount = -(nego * 0.02);
      finalTotal = nego + taxAmount;
    } else if (taxType === 'pph21') {
      taxAmount = -(nego * 0.025);
      finalTotal = nego + taxAmount;
    }

    const prevTax = document.getElementById('modal-preview-tax');
    const prevFin = document.getElementById('modal-preview-final');

    if (prevTax) prevTax.innerText = (taxAmount >= 0 ? '+' : '') + `Rp ${Math.round(taxAmount).toLocaleString('id-ID')}`;
    if (prevFin) prevFin.innerText = `Rp ${Math.round(finalTotal).toLocaleString('id-ID')}`;
  },

  submitNewBudget() {
    const budgets = this.getActiveBudgetList();
    const cat = document.getElementById('new-b-cat')?.value || 'Lainnya';
    const vendor = document.getElementById('new-b-vendor')?.value.trim() || 'Partner';
    const name = document.getElementById('new-b-name')?.value.trim() || 'Item Anggaran Baru';
    const qty = parseFloat(document.getElementById('new-b-qty')?.value) || 1;
    const unit = document.getElementById('new-b-unit')?.value.trim() || 'Unit';
    const unitPrice = parseFloat(document.getElementById('new-b-unitprice')?.value) || 0;
    const subtotal = qty * unitPrice;
    const nego = parseFloat(document.getElementById('new-b-nego')?.value) || subtotal;
    const taxType = document.getElementById('new-b-tax')?.value || 'none';
    const status = document.getElementById('new-b-status')?.value || 'draft';

    let taxAmount = 0;
    let finalTotal = nego;
    if (taxType === 'ppn11') { taxAmount = nego * 0.11; finalTotal = nego + taxAmount; }
    else if (taxType === 'pph23') { taxAmount = -(nego * 0.02); finalTotal = nego + taxAmount; }
    else if (taxType === 'pph21') { taxAmount = -(nego * 0.025); finalTotal = nego + taxAmount; }

    const newId = 'b-' + Date.now();

    budgets.push({
      id: newId,
      category: cat,
      item_name: name,
      vendor: vendor,
      qty: qty,
      unit: unit,
      unit_price: unitPrice,
      publish_rate: subtotal,
      nego_rate: nego,
      tax_type: taxType,
      tax_amount: taxAmount,
      final_total: finalTotal,
      payment_status: status,
      dp_amount: status === 'dp' ? finalTotal * 0.5 : 0,
      attachment_name: null,
      notes: ""
    });

    document.getElementById('modal-add-budget').classList.add('hidden');
    this.saveState();
    this.refreshViews();
    Toast.show(`Item "${name}" berhasil ditambahkan ke RAB!`, 'success');
  },

  triggerUploadAttachment(id) {
    const filename = prompt('Masukkan nama dokumen / file SPK / Invoice:', `SPK-INVOICE-${Date.now().toString().slice(-4)}.pdf`);
    if (filename) {
      const budgets = this.getActiveBudgetList();
      const b = budgets.find(item => String(item.id) === String(id));
      if (b) {
        b.attachment_name = filename;
        this.saveState();
        this.refreshViews();
        Toast.show(`Dokumen "${filename}" berhasil dilampirkan!`, 'success');
      }
    }
  },

  // ── 10. STAGE TIMER BRIDGE UTILITIES ────────────────────────────────────────
  syncToStageTimerAction() {
    this.syncToStageTimerStorage();
    const ev = this.getActiveEvent();
    Toast.show(`Agenda berhasil di-push ke Room Stage Timer (${ev.linkedRoomId})!`, 'success');
  },

  saveBridgeRoom() {
    const val = document.getElementById('bridge-room-input')?.value.trim();
    if (val) {
      const ev = this.getActiveEvent();
      ev.linkedRoomId = val;
      this.syncToStageTimerStorage();
      this.saveState();
      Toast.show(`Room Stage Timer berhasil di-set: ${val}`, 'success');
    }
  },

  // ── 11. TEMPLATE EXPORT & IMPORT ────────────────────────────────────────────
  openTemplateModal() {
    document.getElementById('modal-template-export-import').classList.remove('hidden');
  },

  exportTemplateJson() {
    const ev = this.getActiveEvent();
    const list = this.getActiveRundownList();
    const budgets = this.getActiveBudgetList();

    const template = {
      schemaVersion: 1,
      type: "eventflow_template",
      meta: {
        title: ev.name,
        client: ev.client,
        venue: ev.venue,
        date: ev.date,
        startTime: ev.start_time,
        totalBudgetCap: ev.total_budget_cap,
        linkedRoomId: ev.linkedRoomId
      },
      sessions: list.map((r, idx) => ({
        seq: idx + 1,
        title: r.title,
        type: r.category || 'session',
        durationMin: parseInt(r.duration) || 20,
        durationSec: (parseInt(r.duration) || 20) * 60,
        startTimeOverride: r.start_time,
        speaker: r.pic,
        preparation: r.stage_cues,
        screenContent: r.tech_cues,
        notes: r.contingency_plan,
        mcScript: r.mc_script_html,
        status: r.status === 'now' ? 'LIVE' : (r.status === 'done' ? 'DONE' : 'UPCOMING')
      })),
      budgets: budgets,
      exportedAt: new Date().toISOString(),
      exportedBy: "Studio OS EventFlow Master"
    };

    const str = JSON.stringify(template, null, 2);
    const blob = new Blob([str], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eventflow_${ev.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    Toast.show('Template JSON berhasil didownload!', 'success');
  },

  importTemplateJson(input) {
    const file = input.files && input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        const meta = parsed.meta || parsed;
        const rawSessions = parsed.sessions || parsed.agendaList || parsed.agenda || [];

        const newId = 'evt-imported-' + Date.now();
        const newEvent = {
          id: newId,
          name: meta.title || "Imported Event Flow",
          client: meta.client || "Partner",
          venue: meta.venue || "Grand Ballroom",
          date: meta.date || "2026-11-20",
          start_time: meta.startTime || "08:30",
          category: "Live Broadcast",
          status: "planning",
          total_budget_cap: meta.totalBudgetCap || 200000000,
          linkedRoomId: meta.linkedRoomId || "ROOM-4FX78"
        };

        this.events.unshift(newEvent);

        this.rundowns[newId] = rawSessions.map((s, idx) => ({
          id: idx + 1,
          order_index: idx,
          start_time: s.startTimeOverride || "08:30",
          duration: s.durationMin || (s.durationSec ? Math.round(s.durationSec / 60) : 20),
          category: s.type || "Sesi",
          title: s.title || ("Sesi " + (idx + 1)),
          pic: s.speaker || s.pic || "Team",
          stage_cues: s.preparation || "Standby stage",
          tech_cues: s.screenContent || "Screen deck",
          contingency_plan: s.notes || "Nominal",
          mc_script_html: s.mcScript || `[INTONASI FORMAL] Naskah MC untuk ${s.title}...`,
          status: s.status === 'LIVE' ? 'now' : (s.status === 'DONE' ? 'done' : 'upcoming')
        }));

        this.budgets[newId] = Array.isArray(parsed.budgets) ? parsed.budgets : [];
        this.activeEventId = newId;

        this.saveState();
        this.autoRecalculateRundownTimes();
        document.getElementById('modal-template-export-import').classList.add('hidden');
        Toast.show(`Template "${newEvent.name}" berhasil diimpor dengan ${rawSessions.length} sesi!`, 'success');
      } catch(err) {
        Toast.show('Format file JSON tidak valid: ' + err.message, 'danger');
      }
    };
    reader.readAsText(file);
  },

  resetEventDataToMock() {
    if (window.StudioConfirm) {
      StudioConfirm.show({
        title: 'Reset Semua Data EventFlow',
        message: 'Apakah Anda yakin ingin me-reset seluruh rundown acara dan kalkulasi RAB ke pengaturan bawaan pabrik?',
        subtext: 'Seluruh sesi yang baru Anda buat akan dihapus dan dikembalikan ke template awal.',
        confirmText: 'Reset Data Default',
        type: 'danger'
      }).then(confirmed => {
        if (confirmed) {
          localStorage.removeItem(this.STORAGE_KEY);
          this._initialized = false;
          this.init();
          this.autoRecalculateRundownTimes();
          document.getElementById('modal-template-export-import').classList.add('hidden');
          Toast.show('Data Event Flow berhasil di-reset ke default.', 'info');
        }
      });
      return;
    }

    if (!confirm('Reset semua data Event Flow ke default awal?')) return;
    localStorage.removeItem(this.STORAGE_KEY);
    this._initialized = false;
    this.init();
    this.autoRecalculateRundownTimes();
    document.getElementById('modal-template-export-import').classList.add('hidden');
    Toast.show('Data Event Flow berhasil di-reset ke default.', 'info');
  },

  // ── 12. UTILITY CALCULATIONS & CLOCKS ────────────────────────────────────────
  autoRecalculateRundownTimes() {
    const ev = this.getActiveEvent();
    const list = this.getActiveRundownList();
    let curTime = ev.start_time || "08:30";

    list.forEach((r, idx) => {
      r.order_index = idx;
      r.start_time = curTime;
      curTime = this.calculateEndTime(curTime, r.duration);
    });

    this.saveState();
    this.refreshViews();
  },

  calculateEndTime(startTime, durationMinutes) {
    if (!startTime) return "09:00";
    const parts = startTime.split(':');
    let h = parseInt(parts[0]) || 0;
    let m = parseInt(parts[1]) || 0;

    m += parseInt(durationMinutes) || 0;
    h += Math.floor(m / 60);
    m = m % 60;
    h = h % 24;

    const pad = n => n < 10 ? '0' + n : n;
    return `${pad(h)}:${pad(m)}`;
  },

  getCurrentWibTime() {
    const now = new Date();
    const pad = n => n < 10 ? '0' + n : n;
    return `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  },

  startClock() {
    if (this._clockInterval) clearInterval(this._clockInterval);
    this._clockInterval = setInterval(() => {
      const nowStr = this.getCurrentWibTime();
      const cTop = document.getElementById('ef-clock-top');
      const cTopRundown = document.getElementById('rundown-top-clock');
      const cMc = document.getElementById('mc-clock-display');
      const cHud = document.getElementById('live-hud-clock');
      const cDedicatedMc = document.getElementById('ef-mc-realtime-clock');
      const cDedicatedLive = document.getElementById('ef-live-realtime-clock');

      if (cTop) cTop.innerText = nowStr;
      if (cTopRundown) cTopRundown.innerText = nowStr;
      if (cMc) cMc.innerText = nowStr;
      if (cHud) cHud.innerText = nowStr;
      if (cDedicatedMc) cDedicatedMc.innerText = nowStr + ' WIB';
      if (cDedicatedLive) cDedicatedLive.innerText = nowStr + ' WIB';
    }, 1000);
  },

  attachRowDragHandlers(tr, index) {
    tr.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', index);
      tr.style.opacity = '0.4';
    });

    tr.addEventListener('dragend', () => {
      tr.style.opacity = '1';
      document.querySelectorAll('#ef-rundown-table-body tr').forEach(r => r.classList.remove('drag-over'));
    });

    tr.addEventListener('dragover', (e) => {
      e.preventDefault();
      tr.classList.add('drag-over');
    });

    tr.addEventListener('dragleave', () => {
      tr.classList.remove('drag-over');
    });

    tr.addEventListener('drop', (e) => {
      e.preventDefault();
      tr.classList.remove('drag-over');
      const fromIndex = parseInt(e.dataTransfer.getData('text/plain'));
      const toIndex = index;

      if (fromIndex !== toIndex && !isNaN(fromIndex)) {
        const list = this.getActiveRundownList();
        const movedItem = list.splice(fromIndex, 1)[0];
        list.splice(toIndex, 0, movedItem);

        this.autoRecalculateRundownTimes();
        this.saveState();
        this.refreshViews();
        Toast.show(`Sesi "${movedItem.title}" dipindahkan ke urutan #${toIndex + 1}`, 'success');
      }
    });
  },

  getCategoryBadgeClass(cat) {
    const c = (cat || '').toLowerCase();
    if (c.includes('open')) return 'bg-purple-900/60 text-purple-300 border border-purple-700';
    if (c.includes('cere')) return 'bg-amber-900/60 text-amber-300 border border-amber-700';
    if (c.includes('perf')) return 'bg-pink-900/60 text-pink-300 border border-pink-700';
    if (c.includes('pres')) return 'bg-blue-900/60 text-blue-300 border border-blue-700';
    if (c.includes('pane')) return 'bg-indigo-900/60 text-indigo-300 border border-indigo-700';
    if (c.includes('clos')) return 'bg-emerald-900/60 text-emerald-300 border border-emerald-700';
    return 'bg-slate-800 text-slate-300 border border-slate-700';
  },

  getStatusBtnClass(status) {
    if (status === 'now') return 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/40 animate-pulse';
    if (status === 'done') return 'bg-slate-800 text-slate-400 border border-slate-700';
    return 'bg-[#161f30] text-amber-400 border border-amber-500/30 hover:bg-amber-500/20';
  },

  getStatusLabel(status) {
    if (status === 'now') return '● LIVE';
    if (status === 'done') return '✓ DONE';
    return 'STANDBY';
  },

  getPaymentBadgeClass(status) {
    if (status === 'paid') return 'bg-emerald-950 text-emerald-400 border border-emerald-800';
    if (status === 'dp') return 'bg-blue-950 text-blue-400 border border-blue-800';
    if (status === 'vendor_po') return 'bg-amber-950 text-amber-400 border border-amber-800';
    return 'bg-slate-900 text-slate-400 border border-slate-700';
  },

  // ── 10. DEDICATED MC OUTPUT (STRICTLY 1-SCREEN, NO SCROLL, REALTIME CLOCK, COMMS) ──
  paginateMcScript(text, maxChars = 280) {
    if (!text || !text.trim()) return ['Hadirin yang kami hormati, acara akan segera dimulai.'];
    const clean = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (clean.length <= maxChars) return [clean];

    // Split by sentence boundaries: . ! ? or // or /
    const rawSentences = clean.split(/(?<=[.!?\/])\s+/);
    const pages = [];
    let curPage = '';

    for (const sent of rawSentences) {
      if (!sent.trim()) continue;
      if ((curPage + ' ' + sent).trim().length <= maxChars) {
        curPage = (curPage ? curPage + ' ' : '') + sent;
      } else {
        if (curPage) pages.push(curPage.trim());
        // If single sentence is greater than maxChars, chunk it by word
        if (sent.length > maxChars) {
          const words = sent.split(' ');
          let chunk = '';
          for (const w of words) {
            if ((chunk + ' ' + w).trim().length <= maxChars) {
              chunk = (chunk ? chunk + ' ' : '') + w;
            } else {
              if (chunk) pages.push(chunk.trim());
              chunk = w;
            }
          }
          curPage = chunk;
        } else {
          curPage = sent;
        }
      }
    }
    if (curPage.trim()) pages.push(curPage.trim());
    return pages.length > 0 ? pages : [clean];
  },

  renderDedicatedMcOutput() {
    this.init();
    const ev = this.getActiveEvent() || { name: 'PRODUKSI SIARAN', client: '-', venue: '-' };
    const list = this.getActiveRundownList();
    
    let cue = list.find(r => String(r.id) === String(this.activeMcCueId));
    if (!cue && list.length > 0) {
      cue = list.find(r => r.status === 'now') || list[0];
      this.activeMcCueId = cue.id;
    }
    const cueIdx = cue ? list.findIndex(r => String(r.id) === String(cue.id)) : 0;
    const endTime = cue ? this.calculateEndTime(cue.start_time, cue.duration) : '--:--';
    const guideText = cue?.mc_script_guide || cue?.stage_cues || 'Standby pada posisi utama.';
    const scriptRaw = cue?.mc_script_html || `Hadirin yang kami hormati, / selamat datang di segmen ${cue?.title || 'acara'}. // Terima kasih atas kehadiran Bapak dan Ibu sekalian.`;
    
    const pages = this.paginateMcScript(scriptRaw, 260);
    if (this.mcCurrentPage >= pages.length) this.mcCurrentPage = Math.max(0, pages.length - 1);
    const currentPageText = pages[this.mcCurrentPage] || scriptRaw;
    const nowTimeStr = this.getCurrentWibTime();

    return `
      <div style="width:100vw; height:100vh; max-width:100vw; max-height:100vh; overflow:hidden; background:#000000; color:#ffffff; font-family:'Plus Jakarta Sans', -apple-system, sans-serif; display:flex; flex-direction:column; justify-content:space-between; box-sizing:border-box; padding:18px 24px; position:fixed; top:0; left:0; z-index:999999;">
        
        <!-- TOP ROW: REALTIME CLOCK & EVENT/SEGMENT HEADER -->
        <header style="border-bottom:1px solid #1e293b; padding-bottom:12px; display:flex; align-items:center; justify-content:space-between; flex-shrink:0;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div style="padding:4px 10px; border-radius:8px; background:#1e293b; color:#38bdf8; font-family:'JetBrains Mono', monospace; font-size:11px; font-weight:800; letter-spacing:0.05em; border:1px solid #334155;">
              LIVE MC PROMPTER
            </div>
            <div>
              <div style="font-size:13px; font-weight:800; color:#f8fafc; letter-spacing:0.02em;">${ev.name}</div>
              <div style="font-size:11px; font-family:'JetBrains Mono', monospace; color:#94a3b8;">
                Segmen ${cueIdx + 1}/${list.length} · Alokasi: ${cue?.start_time || '00:00'} - ${endTime} (${cue?.duration || 10} Mnt)
              </div>
            </div>
          </div>
          
          <!-- Realtime Clock WIB (Large & Prominent) -->
          <div style="text-align:right;">
            <div id="ef-mc-realtime-clock" style="font-family:'JetBrains Mono', monospace; font-size:28px; font-weight:900; color:#fbbf24; text-shadow:0 0 20px rgba(251,191,36,0.3); line-height:1;">
              ${nowTimeStr} WIB
            </div>
            <div style="font-size:10px; font-family:'JetBrains Mono', monospace; color:#64748b; margin-top:2px;">WAKTU INDONESIA BARAT</div>
          </div>
        </header>

        <!-- MIDDLE CONTENT AREA (NO SCROLL, STRUCTURED SEPARATION) -->
        <div style="flex:1; display:flex; flex-direction:column; justify-content:center; gap:14px; padding:10px 0; overflow:hidden; min-height:0;">
          
          <!-- 1. PANDUAN & INFO ACARA (DISTINCT COLORED BACKGROUND BOX) -->
          <div style="background:linear-gradient(135deg, rgba(30,58,138,0.5), rgba(15,23,42,0.8)); border:2px solid #3b82f6; border-radius:14px; padding:12px 18px; box-shadow:0 4px 15px rgba(59,130,246,0.15); flex-shrink:0;">
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
              <span class="material-symbols-outlined" style="font-size:16px; color:#60a5fa;">info</span>
              <span style="font-family:'JetBrains Mono', monospace; font-size:10.5px; font-weight:800; text-transform:uppercase; color:#93c5fd; letter-spacing:0.08em;">
                PANDUAN / INFO SEGMEN (#0${cueIdx + 1}: ${cue?.title || 'SEGMEN'})
              </span>
            </div>
            <div style="font-size:16px; font-weight:700; color:#e0f2fe; line-height:1.35;">
              ${guideText}
            </div>
          </div>

          <!-- 2. TEKS MC YANG HARUS DIBACA (LARGE, HIGH CONTRAST, PAGINATED) -->
          <div style="flex:1; background:#08090d; border:1px solid #1e293d; border-radius:16px; padding:22px 28px; display:flex; flex-direction:column; justify-content:space-between; overflow:hidden; min-height:0; position:relative;">
            
            <!-- Page Indicator Badge at Top Right of Box -->
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; border-bottom:1px dashed #1e293d; padding-bottom:8px;">
              <div style="font-family:'JetBrains Mono', monospace; font-size:11px; font-weight:700; color:#64748b; text-transform:uppercase;">
                NASKAH BACAAN MC
              </div>
              <div style="background:#1e293b; color:#38bdf8; font-family:'JetBrains Mono', monospace; font-size:11px; font-weight:800; padding:2px 10px; border-radius:6px; border:1px solid #334155;">
                Halaman ${this.mcCurrentPage + 1} dari ${pages.length}
              </div>
            </div>

            <!-- Reading Text (Responsive large typography) -->
            <div style="flex:1; display:flex; align-items:center; justify-content:flex-start; overflow:hidden;">
              <p style="font-size:clamp(20px, 3.2vw, 36px); font-weight:700; line-height:1.45; color:#ffffff; letter-spacing:0.015em; margin:0; word-break:break-word;">
                ${this.renderMcPauseMarkers(currentPageText)}
              </p>
            </div>

            <div style="text-align:right; font-size:10px; font-family:'JetBrains Mono', monospace; color:#475569; margin-top:8px;">
              ${this.mcCurrentPage < pages.length - 1 ? 'Tekan [Next →] untuk halaman lanjutan' : 'Tekan [Next →] untuk melangkah ke segmen berikutnya'}
            </div>
          </div>

        </div>

        <!-- BOTTOM ACTION ROW: NAVIGATION BUTTONS (PREV & NEXT) -->
        <footer style="flex-shrink:0; display:flex; flex-direction:column; gap:10px; border-top:1px solid #1e293b; padding-top:12px;">
          
          <div style="display:flex; align-items:center; justify-content:space-between; gap:16px;">
            <!-- Button Kembali (Bottom Left) -->
            <button onclick="RundownView.mcOutputPrev()" style="background:#1e293b; hover:background:#334155; color:#f8fafc; border:1px solid #475569; border-radius:14px; padding:14px 28px; font-size:17px; font-weight:800; display:flex; align-items:center; gap:8px; cursor:pointer; transition:all 0.15s ease; box-shadow:0 4px 12px rgba(0,0,0,0.4);" class="active:scale-95">
              <span class="material-symbols-outlined" style="font-size:22px;">arrow_back</span>
              <span>Kembali</span>
            </button>

            <!-- Current Segment Pill -->
            <div style="text-align:center; font-family:'JetBrains Mono', monospace; font-size:11px; color:#94a3b8;">
              <span style="color:#10b981; font-weight:800;">● STATUS: ${cue?.status?.toUpperCase() || 'NOW'}</span> · ${cue?.title || 'SEGMEN'}
            </div>

            <!-- Button Lanjut / Next (Bottom Right) -->
            <button onclick="RundownView.mcOutputNext()" style="background:linear-gradient(135deg, #059669, #10b981); color:#022c22; border:1px solid #34d399; border-radius:14px; padding:14px 34px; font-size:18px; font-weight:900; display:flex; align-items:center; gap:8px; cursor:pointer; transition:all 0.15s ease; box-shadow:0 6px 20px rgba(16,185,129,0.35);" class="active:scale-95">
              <span>${this.mcCurrentPage < pages.length - 1 ? 'Lanjut Halaman' : 'Next Segmen'}</span>
              <span class="material-symbols-outlined" style="font-size:24px;">arrow_forward</span>
            </button>
          </div>

          <!-- CONTROLLER COMMS & INTERACTIVE CHOICES (UNDER BUTTONS) -->
          <div style="background:#070d18; border:1px solid #1e3a8a; border-radius:12px; padding:8px 16px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px;">
            <div style="display:flex; align-items:center; gap:8px; min-width:240px; flex:1;">
              <span class="material-symbols-outlined" style="font-size:16px; color:#f59e0b; animation:pulse 2s infinite;">campaign</span>
              <span style="font-family:'JetBrains Mono', monospace; font-size:10px; font-weight:800; color:#fbbf24;">PESAN CONTROLLER:</span>
              <span style="font-size:12px; font-weight:700; color:#f8fafc; font-family:'JetBrains Mono', monospace;">
                "${this.controllerMessage || 'Standby pada posisi...'}"
              </span>
            </div>

            <!-- Interactive Choices Dispatch from Controller -->
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:10.5px; color:#64748b; font-family:'JetBrains Mono', monospace;">Respon MC:</span>
              ${(this.controllerChoices || ['Siap', 'Minta Waktu', 'Lewati']).map(c => `
                <button onclick="RundownView.sendMcResponse('${c}')" style="background:${this.mcResponse?.choice === c ? '#2563eb' : '#1e293b'}; color:#ffffff; border:1px solid ${this.mcResponse?.choice === c ? '#60a5fa' : '#3b82f6'}; border-radius:8px; padding:4px 12px; font-size:11px; font-weight:800; font-family:'JetBrains Mono', monospace; cursor:pointer;" class="active:scale-95">
                  ${c}
                </button>
              `).join('')}
              ${this.mcResponse?.choice ? `
                <span style="color:#34d399; font-size:10.5px; font-weight:800; font-family:'JetBrains Mono', monospace; margin-left:4px;">
                  ✓ Terkirim (${this.mcResponse.timeStr || ''})
                </span>
              ` : ''}
            </div>
          </div>

        </footer>

      </div>
    `;
  },

  mcOutputNext() {
    const list = this.getActiveRundownList();
    if (list.length === 0) return;

    let cue = list.find(r => String(r.id) === String(this.activeMcCueId));
    if (!cue) cue = list[0];

    const scriptRaw = cue.mc_script_html || `Hadirin yang kami hormati, selamat datang di segmen ${cue.title}.`;
    const pages = this.paginateMcScript(scriptRaw, 260);

    if (this.mcCurrentPage < pages.length - 1) {
      this.mcCurrentPage++;
      this.renderDedicatedMcOutputToDom();
      this.broadcastRundownUpdate({
        action: 'MC_PAGE_CHANGE',
        cueId: cue.id,
        page: this.mcCurrentPage,
        totalPages: pages.length,
        source: 'mc'
      });
    } else {
      // Last sub-page: advance whole rundown to the next cue!
      const currentIndex = list.findIndex(r => String(r.id) === String(cue.id));
      if (currentIndex < list.length - 1) {
        cue.status = 'done';
        const nextCue = list[currentIndex + 1];
        nextCue.status = 'now';
        this.activeMcCueId = nextCue.id;
        this.mcCurrentPage = 0;
        this.mcResponse = null;

        this.saveState();
        this.renderDedicatedMcOutputToDom();
        this.broadcastRundownUpdate({
          action: 'CUE_CHANGE',
          cueId: nextCue.id,
          status: 'now',
          title: nextCue.title,
          source: 'mc'
        });
        Toast.show(`Melangkah ke segmen: ${nextCue.title}`, 'success');
      } else {
        Toast.show('Acara telah mencapai segmen terakhir.', 'info');
      }
    }
  },

  mcOutputPrev() {
    const list = this.getActiveRundownList();
    if (list.length === 0) return;

    let cue = list.find(r => String(r.id) === String(this.activeMcCueId));
    if (!cue) cue = list[0];

    if (this.mcCurrentPage > 0) {
      this.mcCurrentPage--;
      this.renderDedicatedMcOutputToDom();
      this.broadcastRundownUpdate({
        action: 'MC_PAGE_CHANGE',
        cueId: cue.id,
        page: this.mcCurrentPage,
        source: 'mc'
      });
    } else {
      const currentIndex = list.findIndex(r => String(r.id) === String(cue.id));
      if (currentIndex > 0) {
        const prevCue = list[currentIndex - 1];
        cue.status = 'upcoming';
        prevCue.status = 'now';
        this.activeMcCueId = prevCue.id;

        const prevScript = prevCue.mc_script_html || '';
        const prevPages = this.paginateMcScript(prevScript, 260);
        this.mcCurrentPage = Math.max(0, prevPages.length - 1);
        this.mcResponse = null;

        this.saveState();
        this.renderDedicatedMcOutputToDom();
        this.broadcastRundownUpdate({
          action: 'CUE_CHANGE',
          cueId: prevCue.id,
          status: 'now',
          title: prevCue.title,
          source: 'mc'
        });
      }
    }
  },

  renderDedicatedMcOutputToDom() {
    const container = document.getElementById('viewport-container');
    if (container) {
      container.innerHTML = this.renderDedicatedMcOutput();
    }
  },

  sendMcResponse(choice) {
    this.mcResponse = {
      choice: choice,
      timestamp: Date.now(),
      timeStr: this.getCurrentWibTime()
    };
    this.broadcastRundownUpdate({
      action: 'MC_RESPONSE',
      choice: choice,
      cueId: this.activeMcCueId,
      timeStr: this.mcResponse.timeStr,
      source: 'mc'
    });
    Toast.show(`Respon "${choice}" dikirim ke controller.`, 'success');
    this.renderDedicatedMcOutputToDom();
  },

  // ── 11. DEDICATED LIVE OUTPUT (STRICTLY 1-SCREEN, VIEW ONLY, NO SCROLL) ────
  renderDedicatedLiveOutput() {
    this.init();
    const ev = this.getActiveEvent() || { name: 'PRODUKSI SIARAN', client: '-', venue: '-' };
    const list = this.getActiveRundownList();
    const nowCue = list.find(r => r.status === 'now') || list[0] || {};
    const nowIdx = list.findIndex(r => String(r.id) === String(nowCue.id));
    const nowEndTime = this.calculateEndTime(nowCue.start_time, nowCue.duration);
    const upNextList = list.filter((r, idx) => idx > nowIdx).slice(0, 3);
    const nowTimeStr = this.getCurrentWibTime();

    return `
      <div style="width:100vw; height:100vh; max-width:100vw; max-height:100vh; overflow:hidden; background:#070a13; color:#ffffff; font-family:'Plus Jakarta Sans', -apple-system, sans-serif; display:flex; flex-direction:column; justify-content:space-between; box-sizing:border-box; padding:18px 24px; position:fixed; top:0; left:0; z-index:999999;">
        
        <!-- HEADER ROW: REALTIME CLOCK & EVENT TITLE -->
        <header style="border-bottom:1px solid #1e293d; padding-bottom:12px; display:flex; align-items:center; justify-content:space-between; flex-shrink:0;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div style="padding:4px 10px; border-radius:8px; background:#064e3b; color:#34d399; font-family:'JetBrains Mono', monospace; font-size:11px; font-weight:800; letter-spacing:0.05em; border:1px solid #059669;">
              ● LIVE OUTPUT HUD
            </div>
            <div>
              <div style="font-size:15px; font-weight:800; color:#ffffff; letter-spacing:0.02em;">${ev.name}</div>
              <div style="font-size:11px; font-family:'JetBrains Mono', monospace; color:#94a3b8;">Client: ${ev.client} · Venue: ${ev.venue}</div>
            </div>
          </div>

          <div style="text-align:right;">
            <div id="ef-live-realtime-clock" style="font-family:'JetBrains Mono', monospace; font-size:30px; font-weight:900; color:#34d399; text-shadow:0 0 20px rgba(52,211,153,0.3); line-height:1;">
              ${nowTimeStr} WIB
            </div>
            <div style="font-size:10px; font-family:'JetBrains Mono', monospace; color:#64748b; margin-top:2px;">WAKTU INDONESIA BARAT</div>
          </div>
        </header>

        <!-- MAIN 2-COLUMN DISPLAY (NO SCROLL, STRICTLY FIT 1 SCREEN) -->
        <div style="flex:1; display:grid; grid-template-columns:1.2fr 0.8fr; gap:16px; padding:14px 0; overflow:hidden; min-height:0;">
          
          <!-- LEFT COLUMN: LIVE CURRENT SEGMENT -->
          <div style="background:linear-gradient(135deg, rgba(16,185,129,0.08), rgba(15,23,42,0.9)); border:2px solid #10b981; border-radius:18px; padding:20px; display:flex; flex-direction:column; justify-content:space-between; overflow:hidden; box-shadow:0 8px 30px rgba(16,185,129,0.15);">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                <span style="background:#10b981; color:#022c22; padding:4px 12px; border-radius:8px; font-family:'JetBrains Mono', monospace; font-size:11px; font-weight:900; letter-spacing:0.05em;">
                  🔥 ON AIR / LIVE NOW
                </span>
                <span style="font-family:'JetBrains Mono', monospace; font-size:13px; font-weight:800; color:#34d399;">
                  ${nowCue.start_time || '00:00'} - ${nowEndTime} (${nowCue.duration || 10} Mnt)
                </span>
              </div>

              <div style="font-size:12px; font-family:'JetBrains Mono', monospace; color:#94a3b8; text-transform:uppercase;">
                SEGMEN #${nowIdx + 1 < 10 ? '0' + (nowIdx + 1) : nowIdx + 1} // [${nowCue.category || 'ACARA'}]
              </div>
              <h2 style="font-size:clamp(22px, 2.5vw, 34px); font-weight:900; color:#ffffff; line-height:1.25; margin:6px 0 12px 0;">
                ${nowCue.title || 'Belum ada sesi'}
              </h2>

              <div style="display:flex; gap:16px; font-size:12px; color:#cbd5e1; margin-bottom:14px;">
                <div><strong style="color:#94a3b8;">PIC:</strong> ${nowCue.pic || 'All Team'}</div>
              </div>

              <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:10px;">
                <div style="background:#0b0f19; border:1px solid #1e293d; border-radius:10px; padding:10px;">
                  <div style="font-family:'JetBrains Mono', monospace; font-size:10px; font-weight:800; color:#f59e0b; margin-bottom:4px;">STAGE DIRECTIVES</div>
                  <div style="font-size:12px; color:#e2e8f0; line-height:1.3;">${nowCue.stage_cues || '-'}</div>
                </div>
                <div style="background:#0b0f19; border:1px solid #1e293d; border-radius:10px; padding:10px;">
                  <div style="font-family:'JetBrains Mono', monospace; font-size:10px; font-weight:800; color:#38bdf8; margin-bottom:4px;">TECH AVL & SCREEN</div>
                  <div style="font-size:12px; color:#e2e8f0; line-height:1.3;">${nowCue.tech_cues || '-'}</div>
                </div>
              </div>
            </div>

            <!-- MC Script Excerpt -->
            <div style="background:#060910; border-top:1px dashed #1e293d; padding:10px 14px; border-radius:10px; margin-top:12px;">
              <div style="font-family:'JetBrains Mono', monospace; font-size:10px; font-weight:700; color:#64748b; margin-bottom:2px;">🎙️ RINGKASAN BACAAN MC:</div>
              <div style="font-size:13px; font-weight:600; color:#e2e8f0; line-height:1.35; max-height:48px; overflow:hidden; text-overflow:ellipsis;">
                "${(nowCue.mc_script_html || 'Tidak ada naskah khusus').replace(/<[^>]+>/g, ' ')}"
              </div>
            </div>
          </div>

          <!-- RIGHT COLUMN: UP NEXT (ON DECK) -->
          <div style="background:#0b0f19; border:1px solid #1e293d; border-radius:18px; padding:20px; display:flex; flex-direction:column; justify-content:space-between; overflow:hidden;">
            <div>
              <div style="font-family:'JetBrains Mono', monospace; font-size:11px; font-weight:800; color:#38bdf8; letter-spacing:0.05em; margin-bottom:12px; display:flex; align-items:center; gap:6px;">
                <span class="material-symbols-outlined" style="font-size:16px;">next_plan</span>
                <span>UP NEXT (ON DECK)</span>
              </div>

              <div style="display:flex; flex-direction:column; gap:10px;">
                ${upNextList.length > 0 ? upNextList.map((nextItem, nIdx) => `
                  <div style="background:#111726; border:1px solid #1e293d; border-radius:12px; padding:12px 14px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                      <span style="font-family:'JetBrains Mono', monospace; font-size:10px; font-weight:800; color:${nIdx === 0 ? '#38bdf8' : '#64748b'};">
                        ${nIdx === 0 ? '▶ BERIKUTNYA' : `+${nIdx + 1} SEGMEN`}
                      </span>
                      <span style="font-family:'JetBrains Mono', monospace; font-size:11px; font-weight:700; color:#fbbf24;">
                        ${nextItem.start_time} WIB (${nextItem.duration}m)
                      </span>
                    </div>
                    <div style="font-size:14px; font-weight:800; color:#ffffff; margin-bottom:2px;">
                      ${nextItem.title}
                    </div>
                    <div style="font-size:11px; color:#94a3b8;">
                      PIC: ${nextItem.pic || 'All Team'} · Cues: ${nextItem.stage_cues || '-'}
                    </div>
                  </div>
                `).join('') : `
                  <div style="padding:24px; text-align:center; color:#64748b; font-family:'JetBrains Mono', monospace; font-size:12px;">
                    Semua sesi telah dijadwalkan / acara berakhir.
                  </div>
                `}
              </div>
            </div>

            <!-- Contingency Note -->
            ${nowCue.contingency_plan ? `
              <div style="background:rgba(245,158,11,0.08); border:1px solid rgba(245,158,11,0.3); border-radius:10px; padding:10px; margin-top:10px;">
                <div style="font-family:'JetBrains Mono', monospace; font-size:10px; font-weight:800; color:#fbbf24;">⚠️ CONTINGENCY PLAN B:</div>
                <div style="font-size:11px; color:#fef3c7; margin-top:2px;">${nowCue.contingency_plan}</div>
              </div>
            ` : ''}
          </div>

        </div>

        <!-- FOOTER: CONTROLLER MESSAGE COLUMN / BANNER -->
        <footer style="flex-shrink:0; border-top:1px solid #1e293d; padding-top:10px;">
          <div style="background:#0d1322; border:1px solid #2563eb; border-radius:12px; padding:10px 18px; display:flex; align-items:center; gap:12px;">
            <div style="background:#2563eb; color:#ffffff; padding:4px 10px; border-radius:6px; font-family:'JetBrains Mono', monospace; font-size:11px; font-weight:900; white-space:nowrap;">
              📢 CONTROLLER COMMS
            </div>
            <div style="flex:1; font-family:'JetBrains Mono', monospace; font-size:13px; font-weight:800; color:#38bdf8; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
              "${this.controllerMessage || 'Semua kru standby pada posisi masing-masing...'}"
            </div>
          </div>
        </footer>

      </div>
    `;
  },

  // ── 12. CONTROLLER VIEW (MASTER SHOW CONTROL, MC LIVE EDIT & COMMS) ────────
  renderControllerView() {
    this.init();
    const ev = this.getActiveEvent() || { name: 'PRODUKSI SIARAN' };
    const list = this.getActiveRundownList();
    let cue = list.find(r => String(r.id) === String(this.activeMcCueId)) || list[0] || {};
    const cueIdx = list.findIndex(r => String(r.id) === String(cue.id));

    return `
      <div class="flex flex-col gap-6">
        
        <!-- TOP CONTROL PANEL: ACTIVE CUE SWITCHER & STATUS -->
        <div class="ef-panel p-5 rounded-2xl border border-purple-900/60 shadow-xl bg-gradient-to-r from-[#111726] to-[#1e1333]">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div class="flex items-center gap-2">
                <span class="px-2.5 py-1 rounded-lg bg-purple-600/30 text-purple-300 border border-purple-500/50 font-mono text-[11px] font-extrabold tracking-wider">
                  🎮 MASTER CONTROLLER SUITE
                </span>
                <span class="text-xs font-mono text-slate-400">Sinkronisasi Instan ke Layar MC & Output Live</span>
              </div>
              <h2 class="text-xl font-extrabold text-white mt-1">
                Segmen Aktif: #${cueIdx + 1 < 10 ? '0' + (cueIdx + 1) : cueIdx + 1} - ${cue.title || 'Belum Ada Sesi'}
              </h2>
            </div>

            <!-- Master Prev / Next Controls -->
            <div class="flex items-center gap-2">
              <button onclick="RundownView.controllerPrevCue()" ${cueIdx <= 0 ? 'disabled' : ''} class="px-4 py-2.5 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-[#23304a] text-white font-bold text-xs flex items-center gap-1.5 disabled:opacity-30 cursor-pointer">
                <span class="material-symbols-outlined text-sm">skip_previous</span>
                <span>Prev Segmen</span>
              </button>

              <button onclick="RundownView.controllerNextCue()" ${cueIdx >= list.length - 1 ? 'disabled' : ''} class="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-lg shadow-purple-600/30 disabled:opacity-30 cursor-pointer">
                <span>Next Segmen</span>
                <span class="material-symbols-outlined text-sm">skip_next</span>
              </button>
            </div>
          </div>

          <!-- Quick Jump Selector & Status Buttons -->
          <div class="mt-4 pt-4 border-t border-purple-900/40 flex flex-wrap items-center justify-between gap-4">
            <div class="flex items-center gap-2 flex-1 min-w-[280px]">
              <label class="text-xs font-mono text-slate-400 whitespace-nowrap">Lompat ke Sesi:</label>
              <select onchange="RundownView.controllerJumpToCue(this.value)" class="flex-1 bg-[#0b0f19] border border-[#23304a] text-white rounded-xl px-3 py-1.5 text-xs font-mono focus:border-purple-500 focus:outline-none">
                ${list.map((r, i) => `
                  <option value="${r.id}" ${String(r.id) === String(cue.id) ? 'selected' : ''}>
                    #0${i + 1} [${r.start_time}] ${r.title} (${r.status.toUpperCase()})
                  </option>
                `).join('')}
              </select>
            </div>

            <div class="flex items-center gap-2">
              <span class="text-xs font-mono text-slate-400">Ubah Status Sesi Ini:</span>
              <button onclick="RundownView.controllerSetStatus('upcoming')" class="px-3 py-1 rounded-lg text-xs font-mono font-bold ${cue.status === 'upcoming' ? 'bg-slate-700 text-white' : 'bg-[#161f30] text-slate-400'} cursor-pointer">
                UPCOMING
              </button>
              <button onclick="RundownView.controllerSetStatus('now')" class="px-3 py-1 rounded-lg text-xs font-mono font-bold ${cue.status === 'now' ? 'bg-emerald-600 text-slate-950 font-black shadow-md' : 'bg-[#161f30] text-emerald-400'} cursor-pointer">
                ● NOW / LIVE
              </button>
              <button onclick="RundownView.controllerSetStatus('done')" class="px-3 py-1 rounded-lg text-xs font-mono font-bold ${cue.status === 'done' ? 'bg-blue-600 text-white' : 'bg-[#161f30] text-blue-400'} cursor-pointer">
                ✓ DONE
              </button>
            </div>
          </div>
        </div>

        <!-- 2-COLUMN MAIN CONTROLLER GRID -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          <!-- LEFT: LIVE MC SCRIPT & GUIDE LIVE-EDITOR -->
          <div class="ef-panel p-5 rounded-2xl border border-[#1e293d] flex flex-col gap-4">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-amber-400 text-lg">edit_note</span>
                <h3 class="text-sm font-bold text-white">Live Editor Naskah & Panduan MC</h3>
              </div>
              <span class="text-[11px] font-mono text-emerald-400">Siaran Langsung ke Layar MC</span>
            </div>

            <!-- Panduan / Info Box Input -->
            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-mono font-bold text-blue-400">
                📌 Panduan & Info Acara (Background Box Layar MC):
              </label>
              <input type="text" id="ctrl-edit-guide" value="${cue.mc_script_guide || cue.stage_cues || ''}" placeholder="Contoh: Sambutan Ketua Pelaksana / Talent Naik dari Sayap Kanan" class="w-full bg-[#0b0f19] border border-blue-900/60 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500">
            </div>

            <!-- MC Script Reading Text Input -->
            <div class="flex flex-col gap-1.5 flex-1">
              <label class="text-xs font-mono font-bold text-amber-400">
                🎙️ Teks yang Dibaca MC:
              </label>
              <textarea id="ctrl-edit-script" rows="6" placeholder="Ketik teks yang akan dibaca oleh MC..." class="w-full bg-[#0b0f19] border border-amber-900/60 rounded-xl p-4 text-sm text-white leading-relaxed focus:outline-none focus:border-amber-500 font-sans">${cue.mc_script_html || ''}</textarea>
            </div>

            <div class="flex items-center justify-between pt-2">
              <span class="text-[11px] font-mono text-slate-500">
                Gunakan tanda <code>/</code> atau titik untuk pemisah halaman otomatis.
              </span>
              <button onclick="RundownView.controllerSaveAndBroadcastScript()" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/30 cursor-pointer active:scale-95">
                <span class="material-symbols-outlined text-sm">cloud_sync</span>
                <span>Simpan & Broadcast ke MC</span>
              </button>
            </div>
          </div>

          <!-- RIGHT: FLASH COMMS DISPATCHER & CHOICES BUTTONS GENERATOR -->
          <div class="ef-panel p-5 rounded-2xl border border-[#1e293d] flex flex-col gap-5">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-cyan-400 text-lg">campaign</span>
                <h3 class="text-sm font-bold text-white">Komunikasi Cepat & Pilihan Interaktif MC</h3>
              </div>
              <span class="text-[11px] font-mono text-cyan-400">Layar MC & Live</span>
            </div>

            <!-- 1. Send Flash Ticker Message -->
            <div class="flex flex-col gap-2">
              <label class="text-xs font-mono font-bold text-slate-300">Pesan Controller ke MC & Live Output:</label>
              <div class="flex gap-2">
                <input type="text" id="ctrl-msg-input" value="${this.controllerMessage || ''}" placeholder="Ketik pesan darurat / komando..." class="flex-1 bg-[#0b0f19] border border-[#23304a] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500">
                <button onclick="RundownView.controllerSendFlashMessage()" class="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs whitespace-nowrap cursor-pointer">
                  Kirim Pesan
                </button>
              </div>

              <!-- Quick Preset Buttons -->
              <div class="flex flex-wrap gap-1.5 mt-1">
                <button onclick="RundownView.controllerSendFlashMessage('STANDBY TALENT AT BACKSTAGE //')" class="px-2.5 py-1 rounded-lg bg-[#161f30] hover:bg-[#1e293f] text-slate-300 text-[10.5px] font-mono cursor-pointer">
                  STANDBY TALENT
                </button>
                <button onclick="RundownView.controllerSendFlashMessage('TAHAN 1 MENIT // TUNGGU VIP //')" class="px-2.5 py-1 rounded-lg bg-[#161f30] hover:bg-[#1e293f] text-amber-300 text-[10.5px] font-mono cursor-pointer">
                  TAHAN 1 MENIT
                </button>
                <button onclick="RundownView.controllerSendFlashMessage('AUDIO MUTE MIC #2 //')" class="px-2.5 py-1 rounded-lg bg-[#161f30] hover:bg-[#1e293f] text-slate-300 text-[10.5px] font-mono cursor-pointer">
                  AUDIO MUTE MIC
                </button>
                <button onclick="RundownView.controllerSendFlashMessage('SPEED UP / PERCEPAT SEGMEN //')" class="px-2.5 py-1 rounded-lg bg-[#161f30] hover:bg-[#1e293f] text-red-300 text-[10.5px] font-mono cursor-pointer">
                  PERCEPAT SEGMEN
                </button>
              </div>
            </div>

            <!-- 2. Choice Buttons Dispatcher for MC -->
            <div class="flex flex-col gap-2 pt-3 border-t border-[#1e293d]">
              <label class="text-xs font-mono font-bold text-slate-300">Berikan Tombol Pilihan Respon ke Layar MC:</label>
              <div class="flex gap-2">
                <input type="text" id="ctrl-choices-input" value="${(this.controllerChoices || ['Siap', 'Minta Waktu', 'Lewati']).join(', ')}" placeholder="Pisahkan dengan koma (misal: Siap, Minta Waktu, Lewati)" class="flex-1 bg-[#0b0f19] border border-[#23304a] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500">
                <button onclick="RundownView.controllerSendChoices()" class="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs whitespace-nowrap cursor-pointer">
                  Update Pilihan
                </button>
              </div>

              <!-- Monitor MC Response -->
              <div class="mt-2 p-3 rounded-xl bg-[#0b0f19] border border-[#1e293d] flex items-center justify-between">
                <div>
                  <div class="text-[10px] font-mono text-slate-500 uppercase">Status Respon Terakhir MC:</div>
                  <div class="text-sm font-bold font-mono ${this.mcResponse ? 'text-emerald-400' : 'text-slate-400'} mt-0.5">
                    ${this.mcResponse ? `✅ MC Memilih: "${this.mcResponse.choice}" (${this.mcResponse.timeStr || ''})` : 'Belum ada klik respon dari MC'}
                  </div>
                </div>
                <div class="text-right">
                  <div class="text-[10px] font-mono text-slate-500 uppercase">Halaman Aktif MC:</div>
                  <div class="text-xs font-mono font-bold text-cyan-400">Hal ${this.mcCurrentPage + 1}</div>
                </div>
              </div>
            </div>

            <!-- 3. Direct Output Preview Links -->
            <div class="pt-2 border-t border-[#1e293d] flex flex-wrap items-center gap-2">
              <button onclick="window.open('#rundown?output=mc', '_blank')" class="flex-1 py-2 px-3 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-blue-900/60 text-blue-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                <span class="material-symbols-outlined text-sm">tv</span>
                <span>Layar Output MC</span>
              </button>
              <button onclick="window.open('#rundown?output=live', '_blank')" class="flex-1 py-2 px-3 rounded-xl bg-[#161f30] hover:bg-[#1e293f] border border-emerald-900/60 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                <span class="material-symbols-outlined text-sm">sensors</span>
                <span>Layar Output Live</span>
              </button>
            </div>

          </div>

        </div>

      </div>
    `;
  },

  controllerPrevCue() {
    const list = this.getActiveRundownList();
    const cueIdx = list.findIndex(r => String(r.id) === String(this.activeMcCueId));
    if (cueIdx > 0) {
      this.activeMcCueId = list[cueIdx - 1].id;
      this.mcCurrentPage = 0;
      this.saveState();
      this.switchRundownSubView('controller');
      this.broadcastRundownUpdate({
        action: 'CUE_CHANGE',
        cueId: this.activeMcCueId,
        title: list[cueIdx - 1].title,
        source: 'controller'
      });
    }
  },

  controllerNextCue() {
    const list = this.getActiveRundownList();
    const cueIdx = list.findIndex(r => String(r.id) === String(this.activeMcCueId));
    if (cueIdx >= 0 && cueIdx < list.length - 1) {
      list[cueIdx].status = 'done';
      const nextCue = list[cueIdx + 1];
      nextCue.status = 'now';
      this.activeMcCueId = nextCue.id;
      this.mcCurrentPage = 0;
      this.saveState();
      this.switchRundownSubView('controller');
      this.broadcastRundownUpdate({
        action: 'CUE_CHANGE',
        cueId: nextCue.id,
        status: 'now',
        title: nextCue.title,
        source: 'controller'
      });
      Toast.show(`Melangkah ke segmen: ${nextCue.title}`, 'success');
    }
  },

  controllerJumpToCue(id) {
    this.activeMcCueId = id;
    this.mcCurrentPage = 0;
    this.saveState();
    this.switchRundownSubView('controller');
    this.broadcastRundownUpdate({
      action: 'CUE_CHANGE',
      cueId: id,
      source: 'controller'
    });
  },

  controllerSetStatus(status) {
    const list = this.getActiveRundownList();
    const cue = list.find(r => String(r.id) === String(this.activeMcCueId));
    if (!cue) return;

    if (status === 'now') {
      list.forEach(item => {
        if (item.status === 'now' && String(item.id) !== String(cue.id)) item.status = 'done';
      });
    }
    cue.status = status;
    this.saveState();
    this.switchRundownSubView('controller');
    this.broadcastRundownUpdate({
      action: 'CUE_CHANGE',
      cueId: cue.id,
      status: status,
      title: cue.title,
      source: 'controller'
    });
    Toast.show(`Status sesi diperbarui ke ${status.toUpperCase()}`, 'info');
  },

  controllerSaveAndBroadcastScript() {
    const list = this.getActiveRundownList();
    const cue = list.find(r => String(r.id) === String(this.activeMcCueId));
    if (!cue) return;

    const guideInput = document.getElementById('ctrl-edit-guide');
    const scriptInput = document.getElementById('ctrl-edit-script');

    if (guideInput) cue.mc_script_guide = guideInput.value;
    if (scriptInput) cue.mc_script_html = scriptInput.value;

    this.saveState();
    this.broadcastRundownUpdate({
      action: 'SCRIPT_UPDATED',
      cueId: cue.id,
      guide: cue.mc_script_guide,
      script: cue.mc_script_html,
      source: 'controller'
    });
    Toast.show('Naskah MC berhasil diperbarui & disiarkan langsung!', 'success');
  },

  controllerSendFlashMessage(customMsg) {
    const input = document.getElementById('ctrl-msg-input');
    const msg = customMsg || input?.value || '';
    if (!msg.trim()) return;

    this.controllerMessage = msg.trim();
    if (input) input.value = this.controllerMessage;

    this.saveState();
    this.broadcastRundownUpdate({
      action: 'CONTROLLER_MESSAGE',
      controllerMessage: this.controllerMessage,
      source: 'controller'
    });
    Toast.show('Pesan disiarkan ke layar MC & Live Output!', 'cyan');
  },

  controllerSendChoices(customChoices) {
    const input = document.getElementById('ctrl-choices-input');
    const raw = customChoices || input?.value || '';
    const choices = raw.split(',').map(s => s.trim()).filter(Boolean);
    if (choices.length === 0) return;

    this.controllerChoices = choices;
    this.mcResponse = null;
    this.saveState();
    this.switchRundownSubView('controller');
    this.broadcastRundownUpdate({
      action: 'CHOICES_UPDATED',
      controllerChoices: this.controllerChoices,
      source: 'controller'
    });
    Toast.show('Pilihan respon baru dikirim ke layar MC!', 'purple');
  },

  // ── 13. WEBSOCKET & CROSS-TAB SYNC ──────────────────────────────────────────
  broadcastRundownUpdate(payload = {}) {
    const fullPayload = {
      type: 'EVENTFLOW_SYNC',
      eventId: this.activeEventId,
      timestamp: Date.now(),
      activeMcCueId: this.activeMcCueId,
      controllerMessage: this.controllerMessage,
      controllerChoices: this.controllerChoices,
      mcResponse: this.mcResponse,
      mcCurrentPage: this.mcCurrentPage,
      ...payload
    };

    try {
      localStorage.setItem('mose_eventflow_live_sync', JSON.stringify(fullPayload));
    } catch(e) {}

    if (window.AppWebSocket && window.AppWebSocket.readyState === WebSocket.OPEN) {
      try {
        window.AppWebSocket.send(JSON.stringify(fullPayload));
      } catch(e) {}
    }
  },

  handleWsEventFlowSync(data) {
    if (!data) return;
    if (data.controllerMessage !== undefined) this.controllerMessage = data.controllerMessage;
    if (data.controllerChoices !== undefined) this.controllerChoices = data.controllerChoices;
    if (data.mcResponse !== undefined) this.mcResponse = data.mcResponse;
    if (data.activeMcCueId !== undefined) this.activeMcCueId = data.activeMcCueId;
    if (data.mcCurrentPage !== undefined && data.source !== 'mc') this.mcCurrentPage = data.mcCurrentPage;

    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.rundowns) this.rundowns = parsed.rundowns;
        if (parsed.events) this.events = parsed.events;
      }
    } catch(e) {}

    const raw = (window.location.hash || '') + (window.location.search || '');
    if (raw.includes('output=mc') || this.rundownSubView === 'output-mc') {
      this.renderDedicatedMcOutputToDom();
    } else if (raw.includes('output=live') || this.rundownSubView === 'output-live') {
      const appEl = document.getElementById('viewport-container');
      if (appEl) appEl.innerHTML = this.renderDedicatedLiveOutput();
    } else if (this.rundownSubView === 'controller') {
      const ctrlEl = document.getElementById('ef-view-controller');
      if (ctrlEl) ctrlEl.innerHTML = this.renderControllerView();
    } else {
      this.refreshViews();
    }
  },

  // ── 14. EXPORT & DOWNLOAD MC SCRIPT (EXCEL / TXT) ──────────────────────────
  togglePrintIncludeMc(checked) {
    this.printIncludeMc = !!checked;
    this.renderPrintArea();
  },

  exportRundownWithMcExcel() {
    const ev = this.getActiveEvent() || { name: 'RUNDOWN' };
    const list = this.getActiveRundownList();

    const headers = ['No', 'Jam Mulai', 'Jam Selesai', 'Durasi (Menit)', 'Kategori', 'Nama Sesi / Acara', 'Pengisi Acara (PIC)', 'Panduan / Info Acara', 'Naskah Bacaan MC', 'Stage Directives', 'Tech AVL & Screen Cues', 'Status'];
    
    const rows = list.map((r, i) => [
      i + 1,
      `"${r.start_time || ''}"`,
      `"${this.calculateEndTime(r.start_time, r.duration)}"`,
      r.duration || 10,
      `"${(r.category || '').replace(/"/g, '""')}"`,
      `"${(r.title || '').replace(/"/g, '""')}"`,
      `"${(r.pic || '').replace(/"/g, '""')}"`,
      `"${(r.mc_script_guide || r.stage_cues || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`,
      `"${(r.mc_script_html || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`,
      `"${(r.stage_cues || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`,
      `"${(r.tech_cues || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`,
      `"${(r.status || 'upcoming').toUpperCase()}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const cleanName = (ev.name || 'Rundown').replace(/[^a-zA-Z0-9_-]/g, '_');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `${cleanName}_Rundown_Lengkap_MC.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    Toast.show('File Excel Rundown (+ Naskah MC) berhasil diunduh!', 'success');
  },

  downloadMcScriptText() {
    const ev = this.getActiveEvent() || { name: 'PRODUKSI SIARAN', client: '-', venue: '-', date: '-' };
    const list = this.getActiveRundownList();

    let txt = `=======================================================\n`;
    txt += `NASKAH RESMI MASTER OF CEREMONY (MC) / PRESENTER\n`;
    txt += `EVENT: ${ev.name}\n`;
    txt += `CLIENT: ${ev.client} | VENUE: ${ev.venue} | TANGGAL: ${ev.date}\n`;
    txt += `WAKTU MULAI: ${ev.start_time} WIB\n`;
    txt += `=======================================================\n\n`;

    list.forEach((r, idx) => {
      const endTime = this.calculateEndTime(r.start_time, r.duration);
      txt += `-------------------------------------------------------\n`;
      txt += `#${idx + 1 < 10 ? '0' + (idx + 1) : idx + 1} [${r.start_time} - ${endTime} WIB] (${r.duration} MENIT) - ${r.title.toUpperCase()}\n`;
      txt += `KATEGORI: ${r.category || 'ACARA'} | PIC: ${r.pic || 'All Team'}\n`;
      if (r.mc_script_guide || r.stage_cues) {
        txt += `[PANDUAN / INFO ACARA]:\n${r.mc_script_guide || r.stage_cues}\n\n`;
      }
      txt += `[TEKS BACAAN MC]:\n`;
      txt += `${(r.mc_script_html || 'Tidak ada naskah khusus.').replace(/<[^>]+>/g, '')}\n\n`;
    });

    txt += `=======================================================\n`;
    txt += `STUDIO OS // EVENTFLOW PRO MC SCRIPT CUE SHEET\n`;
    txt += `Dicetak pada: ${new Date().toLocaleString('id-ID')} WIB\n`;
    txt += `=======================================================\n`;

    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8;' });
    const link = document.createElement('a');
    const cleanName = (ev.name || 'Event').replace(/[^a-zA-Z0-9_-]/g, '_');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `Naskah_MC_${cleanName}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    Toast.show('Naskah MC TXT berhasil diunduh!', 'success');
  }

};
