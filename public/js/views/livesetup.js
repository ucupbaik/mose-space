// ============================================================================
// MOSE STUDIO // WIRE PRO v5.5 – BROADCAST & LIVE SIGNAL ROUTING STUDIO
// Features:
// 1. Studio Dashboard (Projects, Metrics, Templates, Quick Actions)
// 2. Interactive Signal Canvas with Full Node Rotation (0°, 90°, 180°, 270°)
//    - Labels and Port Text rotate together with the node!
//    - Rotated Bezier Wire Connections & Hit-Testing
// 3. HTML5 Drag & Drop from Library to Canvas
// 4. Accurate Hardware Database (5,906 devices from Master Excel with real ports)
// 5. Cable Cut-Sheet & Automated BOM Generator
// ============================================================================

window.LiveSetupView = {
  // Navigation & View Mode
  activeTab: 'dashboard',
  backendProjects: [],     // 'dashboard' | 'canvas' | 'devices' | 'bom'
  currentProjectName: 'Skema Sinyal Baru',
  currentProjectId: null,

  // Canvas Viewport State
  canvasZoom: 0.9,
  panOffsetX: 0,
  panOffsetY: 0,
  isPanning: false,
  lastMouseX: 0,
  lastMouseY: 0,

  // Interaction State
  editMode: 'select',         // 'select' | 'cable' | 'disconnect' | 'pan' | 'resize'
  draggedNode: null,
  dragStartNodePos: null,
  selectedNodeId: null,
  isResizingNode: false,
  resizeNode: null,
  resizeStartW: 0,
  resizeStartX: 0,

  // Interactive Cable Pulling & Connection State
  isPullingCable: false,
  cableStartNode: null,
  cableStartPort: null,
  cableCurrentPos: { wx: 0, wy: 0 },
  hoverTargetNode: null,
  hoverPort: null,
  clickToConnectSourceNode: null,
  hoverConnectionIndex: -1,
  selectedConnectionIndex: null,

  // Undo / Redo History State (Ctrl+Z & Ctrl+Y)
  history: [],
  historyIndex: -1,
  maxHistory: 50,

  // Device Database State
  deviceDB: null,
  dbLoaded: false,
  dbLoadError: false,

  // Search & Filter State
  searchQuery: '',
  searchCategory: 'all',
  searchResults: [],

  // Library Table State
  libQuery: '',
  libCategory: 'all',
  libPage: 0,
  LIB_PAGE_SIZE: 50,

  // Canvas Graph Data
  nodes: [],
  connections: [], // [[fromId, toId, optSignalType]]

  // Node Dimensions
  NODE_BASE_H: 36,
  NODE_PORT_H: 22,

  // ── 1. DATABASE LOADER ─────────────────────────────────────────────────────
  async loadDB() {
    if (this.dbLoaded && this.deviceDB) return;
    try {
      const resp = await fetch('/js/wirepro_db.json?v=' + Date.now());
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      this.deviceDB = await resp.json();
      this.dbLoaded = true;
      this.updateDbStatusIndicator();
      this.doSearch();
      this.renderLibTable();
    } catch (e) {
      this.dbLoadError = true;
      console.error('[WirePro] Database load failed:', e);
      this.updateDbStatusIndicator('ERROR');
    }
  },

  updateDbStatusIndicator(overrideText) {
    const el = document.getElementById('wp-db-status');
    if (el) {
      if (overrideText) {
        el.textContent = overrideText;
        el.style.color = 'var(--alert-red)';
      } else if (this.deviceDB) {
        el.textContent = this.deviceDB.length.toLocaleString() + ' ALAT TERVERIFIKASI';
        el.style.color = 'var(--sync-emerald)';
      }
    }
    const dashCount = document.getElementById('wp-dash-db-count');
    if (dashCount && this.deviceDB) {
      dashCount.textContent = this.deviceDB.length.toLocaleString();
    }
  },

  // ── 2. PORT COLORS & HELPERS ───────────────────────────────────────────────
  portTypeColor(ptype) {
    const map = {
      HDMI: '#38bdf8',   // Sky Cyan
      SDI: '#f59e0b',    // Broadcast Amber
      XLR: '#4ade80',    // Balanced Mic Green
      TRS: '#86efac',    // Light Green 6.35mm
      COMBO: '#10b981',  // Emerald Combo Jack (XLR / TRS 6.35mm)
      JACK: '#fb923c',   // Orange Mini / Combo Jack
      USB: '#a78bfa',    // Violet USB-C / USB-A
      ETH: '#34d399',    // Teal Dante / NDI / LAN
      DP: '#60a5fa',     // Blue DisplayPort
      TB: '#e879f9',     // Magenta Thunderbolt
      DMX: '#facc15',    // Yellow Lighting DMX
      POWER: '#f87171',  // Coral Red PowerCON / IEC
      RCA: '#f472b6',    // Pink RCA Stereo
      OTHER: '#94a3b8'   // Slate
    };
    return map[ptype] || map.OTHER;
  },

  getNodeHeight(node) {
    const ports = node.ports || [];
    if (!ports.length) return this.NODE_BASE_H + 28;
    const portRows = ports.reduce((sum, p) => sum + (p.count || 1), 0);
    return Math.max(64, this.NODE_BASE_H + portRows * this.NODE_PORT_H + 18);
  },

  // ── HISTORY MANAGEMENT (UNDO / REDO / CTRL+Z / CTRL+Y) ────────────────────
  recordHistory(actionDesc = '') {
    // If we branched by undoing, truncate future history
    if (this.historyIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.historyIndex + 1);
    }
    const snapshot = {
      action: actionDesc,
      nodes: JSON.parse(JSON.stringify(this.nodes)),
      connections: JSON.parse(JSON.stringify(this.connections)),
      selectedNodeId: this.selectedNodeId
    };
    this.history.push(snapshot);
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
    this.historyIndex = this.history.length - 1;
    this.updateUndoRedoUI();
  },

  undo() {
    if (this.historyIndex > 0) {
      this.historyIndex--;
      const state = this.history[this.historyIndex];
      this.nodes = JSON.parse(JSON.stringify(state.nodes));
      this.connections = JSON.parse(JSON.stringify(state.connections));
      this.selectedNodeId = state.selectedNodeId;
      Toast.show(`Undo: ${state.action || 'Perubahan dibatalkan'}`, 'info');
      const cv = document.getElementById('live-canvas');
      if (cv) this.draw(cv);
      this.updateUndoRedoUI();
      this.updatePatchingTable();
    } else {
      Toast.show('Tidak ada riwayat untuk di-undo (Ctrl+Z)', 'warning');
    }
  },

  redo() {
    if (this.historyIndex < this.history.length - 1) {
      this.historyIndex++;
      const state = this.history[this.historyIndex];
      this.nodes = JSON.parse(JSON.stringify(state.nodes));
      this.connections = JSON.parse(JSON.stringify(state.connections));
      this.selectedNodeId = state.selectedNodeId;
      Toast.show(`Redo: ${state.action || 'Perubahan dipulihkan'}`, 'info');
      const cv = document.getElementById('live-canvas');
      if (cv) this.draw(cv);
      this.updateUndoRedoUI();
      this.updatePatchingTable();
    } else {
      Toast.show('Tidak ada riwayat untuk di-redo (Ctrl+Y)', 'warning');
    }
  },

  updateUndoRedoUI() {
    const btnUndo = document.getElementById('wp-btn-undo');
    const btnRedo = document.getElementById('wp-btn-redo');
    const tbUndo = document.getElementById('wp-tb-undo');
    const tbRedo = document.getElementById('wp-tb-redo');
    const canUndo = this.historyIndex > 0;
    const canRedo = this.historyIndex < this.history.length - 1;

    if (btnUndo) {
      btnUndo.disabled = !canUndo;
      btnUndo.style.opacity = canUndo ? '1' : '0.4';
      btnUndo.style.cursor = canUndo ? 'pointer' : 'not-allowed';
    }
    if (btnRedo) {
      btnRedo.disabled = !canRedo;
      btnRedo.style.opacity = canRedo ? '1' : '0.4';
      btnRedo.style.cursor = canRedo ? 'pointer' : 'not-allowed';
    }
    if (tbUndo) {
      tbUndo.style.opacity = canUndo ? '1' : '0.35';
    }
    if (tbRedo) {
      tbRedo.style.opacity = canRedo ? '1' : '0.35';
    }
  },

  updatePatchingTable() {
    const el = document.getElementById('wp-patching-table-wrap');
    if (el) {
      el.innerHTML = this.renderPatchingTableRows();
    }
    const countBadge = document.getElementById('wp-canvas-counter-badge');
    if (countBadge) {
      countBadge.textContent = `${this.nodes.length} ALAT · ${this.connections.length} KABEL`;
    }
  },

  renderPatchingTableRows() {
    if (!this.connections || !this.connections.length) {
      return `<div style="padding:16px; text-align:center; color:var(--text-muted); font-size:12px;">Belum ada kabel yang terhubung di kanvas. Tarik port alat atau klik 2 alat untuk membuat kabel.</div>`;
    }
    return `
      <table class="data-table" style="width:100%;">
        <thead>
          <tr>
            <th>Dari Perangkat (Output)</th>
            <th>Ke Perangkat (Input)</th>
            <th>Format Sinyal Fisik</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${this.connections.map(([a, b], idx) => {
            const na = this.nodes.find(n => n.id === a);
            const nb = this.nodes.find(n => n.id === b);
            let sigType = 'AUTO SIGNAL';
            const pa = na?.ports || [];
            const pb = nb?.ports || [];
            if (pa.some(p => p.type === 'COMBO') || pb.some(p => p.type === 'COMBO')) {
              sigType = 'COMBO JACK (XLR / TRS 6.35mm)';
            } else if (pa.some(p => p.type === 'XLR') || pb.some(p => p.type === 'XLR')) {
              sigType = 'BALANCED XLR AUDIO';
            } else if (pa.some(p => p.type === 'HDMI') && pb.some(p => p.type === 'HDMI')) {
              sigType = 'HDMI DIGITAL VIDEO';
            } else if (pa.some(p => p.type === 'SDI') && pb.some(p => p.type === 'SDI')) {
              sigType = '3G/12G-SDI BROADCAST';
            } else if (pa.some(p => p.type === 'ETH') || pb.some(p => p.type === 'ETH')) {
              sigType = 'DANTE / NDI IP LAN';
            } else if (pa.some(p => p.type === 'TRS') || pb.some(p => p.type === 'TRS')) {
              sigType = '6.35mm TRS BALANCED LINE';
            }

            return `
              <tr>
                <td style="color:var(--text-primary); font-weight:700;">
                  <span style="color:${na?.color || '#38bdf8'};">●</span> ${na?.label || a}
                </td>
                <td style="color:var(--text-secondary); font-weight:600;">
                  <span style="color:${nb?.color || '#38bdf8'};">●</span> ${nb?.label || b}
                </td>
                <td style="font-family:var(--font-mono); font-size:11px; color:var(--accent-cyan);">
                  ${sigType}
                </td>
                <td>
                  <button class="btn btn-secondary btn-sm" style="padding:3px 10px; font-size:11px; color:var(--alert-red); display:inline-flex; align-items:center; gap:4px;"
                          onclick="LiveSetupView.removeConnection(${idx})" title="Hapus kabel ini">
                    <span class="material-symbols-outlined" style="font-size:14px;">content_cut</span> Putus Kabel
                  </button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  },


  async loadBackendProjects() {
    try {
      const res = await API.get('/api/projects');
      if (res && res.projects) {
        this.backendProjects = res.projects;
        if (this.activeTab === 'dashboard') {
          App.render();
        }
      }
    } catch (e) {}
  },

  openBackendProject(id) {
    const p = (this.backendProjects || []).find(x => x.id === id);
    if (p) {
      AppState.currentProject = p;
      this.currentProjectId = p.id;
      this.currentProjectName = p.title || p.name || 'Projek Live Wire';
      try {
        let pData = typeof p.data === 'string' ? JSON.parse(p.data || '{}') : (p.data || {});
        if (pData.livesetup && Array.isArray(pData.livesetup.nodes) && pData.livesetup.nodes.length > 0) {
          this.nodes = pData.livesetup.nodes;
          this.connections = pData.livesetup.connections || [];
        }
      } catch(e) {}
      Toast.show(`Memuat skema Wire Pro: ${this.currentProjectName}`, 'cyan');
    }
    this.activeTab = 'canvas';
    App.render();
  },

  // ── 3. LOCAL STORAGE & PROJECT MANAGEMENT ─────────────────────────────────
  getSavedProjects() {
    try {
      const raw = localStorage.getItem('mose_wirepro_projects');
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  },

  saveCurrentProject() {
    const projects = this.getSavedProjects();
    const id = this.currentProjectId || 'wp_proj_' + Date.now();
    const name = this.currentProjectName || 'Skema Sinyal Tanpa Nama';
    const now = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

    const projData = {
      id,
      name,
      updatedAt: now,
      nodeCount: this.nodes.length,
      wireCount: this.connections.length,
      nodes: this.nodes,
      connections: this.connections,
      zoom: this.canvasZoom,
      panX: this.panOffsetX,
      panY: this.panOffsetY
    };

    const idx = projects.findIndex(p => p.id === id);
    if (idx >= 0) {
      projects[idx] = projData;
    } else {
      projects.unshift(projData);
    }

    try {
      localStorage.setItem('mose_wirepro_projects', JSON.stringify(projects));
      this.currentProjectId = id;
      Toast.show(`✓ Skema "${name}" berhasil disimpan`, 'success');
      this.render();
    } catch (e) {
      Toast.show('Gagal menyimpan skema: Memori penuh', 'danger');
    }
  },

  loadProject(id) {
    const projects = this.getSavedProjects();
    const p = projects.find(x => x.id === id);
    if (!p) return;
    this.currentProjectId = p.id;
    this.currentProjectName = p.name || 'Skema Sinyal';
    this.nodes = JSON.parse(JSON.stringify(p.nodes || []));
    this.connections = JSON.parse(JSON.stringify(p.connections || []));
    this.canvasZoom = p.zoom || 0.9;
    this.panOffsetX = p.panX || 0;
    this.panOffsetY = p.panY || 0;
    this.activeTab = 'canvas';
    this.history = [];
    this.historyIndex = -1;
    this.recordHistory(`Muat Skema "${p.name}"`);
    Toast.show(`Memuat skema "${p.name}"`, 'cyan');
    App.render();
  },

  deleteProject(id) {
    if (!confirm('Hapus skema ini secara permanen?')) return;
    let projects = this.getSavedProjects();
    projects = projects.filter(p => p.id !== id);
    try {
      localStorage.setItem('mose_wirepro_projects', JSON.stringify(projects));
      if (this.currentProjectId === id) {
        this.currentProjectId = null;
        this.currentProjectName = 'Skema Sinyal Baru';
      }
      Toast.show('Skema telah dihapus', 'info');
      App.render();
    } catch (e) {}
  },

  createNewProject() {
    this.currentProjectId = 'wp_proj_' + Date.now();
    this.currentProjectName = 'Skema Produksi ' + new Date().toLocaleDateString('id-ID');
    this.nodes = [];
    this.connections = [];
    this.selectedNodeId = null;
    this.activeTab = 'canvas';
    this.history = [];
    this.historyIndex = -1;
    this.recordHistory('Kanvas Baru');
    Toast.show('Kanvas baru siap digunakan', 'cyan');
    App.render();
  },

  // ── 4. STARTER TEMPLATES (1-CLICK LOAD) ────────────────────────────────────
  loadTemplate(tplKey) {
    if (this.nodes.length > 0 && !confirm('Muat template ini? Skema kanvas saat ini akan digantikan.')) {
      return;
    }

    if (tplKey === 'broadcast_3cam') {
      this.currentProjectName = 'Live Streaming 3-Kamera Broadcast';
      this.nodes = [
        {
          id: 'cam_1', label: 'Sony FX3', sub: 'Kamera PGM / Utama', category: 'Camera',
          type: 'source', color: '#f59e0b', x: -320, y: -140, w: 170, rotation: 0,
          ports: [
            { type: 'HDMI', dir: 'out', count: 1, label: 'Full HDMI Out' },
            { type: 'JACK', dir: 'in', count: 1, label: '3.5mm Mic In' },
            { type: 'USB', dir: 'io', count: 1, label: 'USB-C Tethering' }
          ]
        },
        {
          id: 'cam_2', label: 'Sony A7S III', sub: 'Kamera Close-Up', category: 'Camera',
          type: 'source', color: '#f59e0b', x: -320, y: 0, w: 170, rotation: 0,
          ports: [
            { type: 'HDMI', dir: 'out', count: 1, label: 'Full HDMI Out' },
            { type: 'JACK', dir: 'in', count: 1, label: '3.5mm Mic In' }
          ]
        },
        {
          id: 'cam_3', label: 'PTZOptics 30X', sub: 'Kamera Wide / PTZ', category: 'Camera',
          type: 'source', color: '#f59e0b', x: -320, y: 140, w: 170, rotation: 0,
          ports: [
            { type: 'HDMI', dir: 'out', count: 1, label: 'HDMI Video Out' },
            { type: 'SDI', dir: 'out', count: 1, label: '3G-SDI Broadcast Out' },
            { type: 'ETH', dir: 'io', count: 1, label: 'RJ45 NDI/IP Control' }
          ]
        },
        {
          id: 'mic_host', label: 'Shure SM58 Host', sub: 'Mic Vokal Dinamik', category: 'Audio',
          type: 'source', color: '#4ade80', x: -320, y: 280, w: 170, rotation: 0,
          ports: [
            { type: 'XLR', dir: 'out', count: 1, label: 'XLR 3-Pin Out' }
          ]
        },
        {
          id: 'switcher', label: 'Blackmagic ATEM Mini Pro', sub: 'Video Switcher & Streaming Hub', category: 'Capture/Switcher',
          type: 'hub', color: '#38bdf8', x: 20, y: 30, w: 220, rotation: 0,
          ports: [
            { type: 'HDMI', dir: 'in', count: 4, label: '4× HDMI Video In' },
            { type: 'HDMI', dir: 'out', count: 1, label: 'HDMI Program/Multiview Out' },
            { type: 'JACK', dir: 'in', count: 2, label: '2× 3.5mm Mic Audio In' },
            { type: 'USB', dir: 'io', count: 1, label: 'USB-C Webcam Out to PC' },
            { type: 'ETH', dir: 'io', count: 1, label: 'RJ45 LAN Direct Stream' }
          ]
        },
        {
          id: 'stream_pc', label: 'PC Streaming / vMix', sub: 'OBS / vMix Workstation', category: 'Computing/Network',
          type: 'hub', color: '#a78bfa', x: 380, y: -60, w: 180, rotation: 0,
          ports: [
            { type: 'USB', dir: 'io', count: 2, label: 'USB-C Video Input' },
            { type: 'HDMI', dir: 'out', count: 1, label: 'HDMI Monitor Out' },
            { type: 'ETH', dir: 'io', count: 1, label: 'Gigabit LAN (YouTube/Twitch)' }
          ]
        },
        {
          id: 'monitor_mv', label: 'Monitor Multiview 24"', sub: 'Display Studio Operator', category: 'Computing/Network',
          type: 'sink', color: '#60a5fa', x: 380, y: 140, w: 180, rotation: 0,
          ports: [
            { type: 'HDMI', dir: 'in', count: 1, label: 'HDMI Video In' }
          ]
        }
      ];
      this.connections = [
        ['cam_1', 'switcher'],
        ['cam_2', 'switcher'],
        ['cam_3', 'switcher'],
        ['mic_host', 'switcher'],
        ['switcher', 'stream_pc'],
        ['switcher', 'monitor_mv']
      ];
    } else if (tplKey === 'podcast_4mic') {
      this.currentProjectName = 'Studio Podcast 4-Mic Pro Setup';
      this.nodes = [
        {
          id: 'mic1', label: 'Shure SM7B #1', sub: 'Mic Host Utama', category: 'Audio',
          type: 'source', color: '#4ade80', x: -300, y: -160, w: 160, rotation: 0,
          ports: [{ type: 'XLR', dir: 'out', count: 1, label: 'XLR 3-Pin Out' }]
        },
        {
          id: 'mic2', label: 'Shure SM7B #2', sub: 'Mic Co-Host', category: 'Audio',
          type: 'source', color: '#4ade80', x: -300, y: -40, w: 160, rotation: 0,
          ports: [{ type: 'XLR', dir: 'out', count: 1, label: 'XLR 3-Pin Out' }]
        },
        {
          id: 'mic3', label: 'Shure SM58 #3', sub: 'Mic Bintang Tamu 1', category: 'Audio',
          type: 'source', color: '#4ade80', x: -300, y: 80, w: 160, rotation: 0,
          ports: [{ type: 'XLR', dir: 'out', count: 1, label: 'XLR 3-Pin Out' }]
        },
        {
          id: 'mic4', label: 'Shure SM58 #4', sub: 'Mic Bintang Tamu 2', category: 'Audio',
          type: 'source', color: '#4ade80', x: -300, y: 200, w: 160, rotation: 0,
          ports: [{ type: 'XLR', dir: 'out', count: 1, label: 'XLR 3-Pin Out' }]
        },
        {
          id: 'interface', label: 'Focusrite 18i20', sub: 'USB Audio Interface 8-Pre', category: 'Audio',
          type: 'hub', color: '#38bdf8', x: 20, y: 20, w: 220, rotation: 0,
          ports: [
            { type: 'COMBO', dir: 'in', count: 8, label: '8× Combo Jack (XLR / TRS 6.35mm) In' },
            { type: 'TRS', dir: 'out', count: 4, label: '4× TRS 6.35mm Line Out' },
            { type: 'JACK', dir: 'out', count: 2, label: '2× 6.35mm Headphone Out' },
            { type: 'USB', dir: 'io', count: 1, label: 'USB-C DAW Link' }
          ]
        },
        {
          id: 'pc_daw', label: 'Mac Studio DAW', sub: 'Reaper / Audition Recording', category: 'Computing/Network',
          type: 'hub', color: '#a78bfa', x: 360, y: -60, w: 180, rotation: 0,
          ports: [
            { type: 'USB', dir: 'io', count: 1, label: 'Thunderbolt 4 / USB-C' },
            { type: 'JACK', dir: 'out', count: 1, label: '3.5mm Headphone' }
          ]
        },
        {
          id: 'hp_amp', label: 'Behringer HA400', sub: 'Headphone Distributor 4-Ch', category: 'Audio',
          type: 'sink', color: '#fb923c', x: 360, y: 140, w: 180, rotation: 0,
          ports: [
            { type: 'TRS', dir: 'in', count: 1, label: '6.35mm TRS Main In' },
            { type: 'JACK', dir: 'out', count: 4, label: '4× 6.35mm Phones Out' }
          ]
        }
      ];
      this.connections = [
        ['mic1', 'interface'],
        ['mic2', 'interface'],
        ['mic3', 'interface'],
        ['mic4', 'interface'],
        ['interface', 'pc_daw'],
        ['interface', 'hp_amp']
      ];
    } else if (tplKey === 'concert_stage') {
      this.currentProjectName = 'Live Stage & FOH Sound Setup';
      this.nodes = [
        {
          id: 'stage_box', label: 'Behringer S16 Stagebox', sub: 'Panggung / Snake Digital', category: 'Audio',
          type: 'source', color: '#4ade80', x: -300, y: 0, w: 200, rotation: 0,
          ports: [
            { type: 'XLR', dir: 'in', count: 16, label: '16× XLR Stage Mic In' },
            { type: 'XLR', dir: 'out', count: 8, label: '8× XLR Stage Return Out' },
            { type: 'ETH', dir: 'io', count: 1, label: 'Cat5e/Cat6 AES50 Digital Snake' }
          ]
        },
        {
          id: 'x32_foh', label: 'Behringer X32 FOH', sub: 'Konsol Mixer Digital Utama', category: 'Audio',
          type: 'hub', color: '#38bdf8', x: 40, y: 0, w: 220, rotation: 0,
          ports: [
            { type: 'ETH', dir: 'io', count: 1, label: 'AES50 A (to Stagebox)' },
            { type: 'XLR', dir: 'out', count: 8, label: '8× XLR Main Out L/R & Sub' },
            { type: 'USB', dir: 'io', count: 1, label: 'USB 32-Ch Multitrack DAW' }
          ]
        },
        {
          id: 'pa_speakers', label: 'PA Main Line Array', sub: 'Speaker Utama Panggung L/R', category: 'Audio',
          type: 'sink', color: '#f87171', x: 380, y: -100, w: 180, rotation: 0,
          ports: [
            { type: 'XLR', dir: 'in', count: 2, label: '2× XLR Balanced In (L/R)' }
          ]
        },
        {
          id: 'iem_trans', label: 'Sennheiser G4 IEM', sub: 'In-Ear Monitor Pemain Musik', category: 'Audio',
          type: 'sink', color: '#facc15', x: 380, y: 100, w: 180, rotation: 0,
          ports: [
            { type: 'XLR', dir: 'in', count: 2, label: '2× XLR Aux Monitor In' }
          ]
        }
      ];
      this.connections = [
        ['stage_box', 'x32_foh'],
        ['x32_foh', 'pa_speakers'],
        ['x32_foh', 'iem_trans']
      ];
    }

    this.activeTab = 'canvas';
    this.history = [];
    this.historyIndex = -1;
    this.recordHistory('Muat Template ' + this.currentProjectName);
    Toast.show(`Template "${this.currentProjectName}" berhasil dimuat!`, 'success');
    App.render();
  },

  // ── 5. MAIN RENDER VIEW DISPATCHER ─────────────────────────────────────────
  render() {
    // Ensure DB & Projects load
    setTimeout(() => this.loadDB(), 80);
    if (!this.backendProjects || this.backendProjects.length === 0) {
      setTimeout(() => this.loadBackendProjects(), 60);
    }

    return `
      <div class="container" style="padding-top:16px;">
        <!-- Top Navigation Bar -->
        <div class="page-header" style="margin-bottom:16px; align-items:flex-start; gap:12px; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:10px;">
            <div class="brand-badge-logo" style="width:34px;height:34px;font-size:13px;background:linear-gradient(135deg,var(--accent-cyan),#0284c7);display:flex;align-items:center;justify-content:center;font-weight:900;border-radius:8px;box-shadow:0 0 12px rgba(56,189,248,0.3);">WP</div>
            <div>
              <h1 class="page-title" style="font-size:18px; margin:0; display:flex; align-items:center; gap:8px;">
                MOSE WIRE PRO // SIGNAL FLOW STUDIO
                <span class="badge badge-cyan" style="font-size:10px; font-weight:700;">OS v5.5</span>
              </h1>
              <div class="page-subtitle" style="font-size:11px; margin-top:2px;">WIRING DIAGRAM · DYNAMIC ROTATION · PRECISE PORTS · 5.906 HARDWARE DB</div>
            </div>
          </div>

          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-left:auto; align-items:center;">
            <span id="wp-db-status" style="font-family:var(--font-mono);font-size:10.5px;color:var(--text-muted);margin-right:4px;">
              ${this.dbLoaded ? (this.deviceDB?.length || 0).toLocaleString() + ' ALAT TERVERIFIKASI' : 'MEMUAT DATABASE...'}
            </span>

            <button class="btn ${this.activeTab==='dashboard'?'btn-primary':'btn-secondary'} btn-sm" onclick="LiveSetupView.setTab('dashboard')">
              <span class="material-symbols-outlined" style="font-size:15px;">dashboard</span> Dashboard
            </button>
            <button class="btn ${this.activeTab==='canvas'?'btn-primary':'btn-secondary'} btn-sm" onclick="LiveSetupView.setTab('canvas')">
              <span class="material-symbols-outlined" style="font-size:15px;">hub</span> Signal Canvas
            </button>
            <button class="btn ${this.activeTab==='devices'?'btn-primary':'btn-secondary'} btn-sm" onclick="LiveSetupView.setTab('devices')">
              <span class="material-symbols-outlined" style="font-size:15px;">devices</span> Device Library
            </button>
            <button class="btn ${this.activeTab==='bom'?'btn-primary':'btn-secondary'} btn-sm" onclick="LiveSetupView.setTab('bom')">
              <span class="material-symbols-outlined" style="font-size:15px;">receipt_long</span> Cable BOM
            </button>
          </div>
        </div>

        <!-- Render Tab Content -->
        ${this.renderActiveTabContent()}
      </div>
    `;
  },

  setTab(t) {
    this.activeTab = t;
    App.render();
  },

  renderActiveTabContent() {
    if (this.activeTab === 'dashboard') return this.renderDashboard();
    if (this.activeTab === 'canvas')    return this.renderSignalCanvas();
    if (this.activeTab === 'devices')   return this.renderDeviceLibrary();
    if (this.activeTab === 'bom')       return this.renderBOM();
    return this.renderDashboard();
  },

  // ── 6. DASHBOARD VIEW (NEW!) ───────────────────────────────────────────────
  renderDashboard() {
    const projects = this.getSavedProjects();
    const activeNodes = this.nodes.length;
    const activeWires = this.connections.length;
    const dbTotal = this.deviceDB ? this.deviceDB.length : 5906;

    return `
      <!-- METRIC CARDS -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:14px; margin-bottom:20px;">
        <div class="panel" style="padding:16px; display:flex; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(56,189,248,0.08), rgba(15,23,42,0.6)); border-color:rgba(56,189,248,0.25);">
          <div style="width:44px; height:44px; border-radius:10px; background:rgba(56,189,248,0.15); display:flex; align-items:center; justify-content:center; color:var(--accent-cyan);">
            <span class="material-symbols-outlined" style="font-size:24px;">account_tree</span>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Total Skema Tersimpan</div>
            <div style="font-size:24px; font-weight:900; color:var(--text-primary); font-family:var(--font-mono);">${projects.length}</div>
            <div style="font-size:10.5px; color:var(--text-muted);">Proyek wiring studio</div>
          </div>
        </div>

        <div class="panel" style="padding:16px; display:flex; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(74,222,128,0.08), rgba(15,23,42,0.6)); border-color:rgba(74,222,128,0.25);">
          <div style="width:44px; height:44px; border-radius:10px; background:rgba(74,222,128,0.15); display:flex; align-items:center; justify-content:center; color:#4ade80;">
            <span class="material-symbols-outlined" style="font-size:24px;">precision_manufacturing</span>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Hardware di Kanvas Aktif</div>
            <div style="font-size:24px; font-weight:900; color:var(--text-primary); font-family:var(--font-mono);">${activeNodes} Node</div>
            <div style="font-size:10.5px; color:var(--text-muted);">${activeWires} Jalur kabel tersambung</div>
          </div>
        </div>

        <div class="panel" style="padding:16px; display:flex; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(245,158,11,0.08), rgba(15,23,42,0.6)); border-color:rgba(245,158,11,0.25);">
          <div style="width:44px; height:44px; border-radius:10px; background:rgba(245,158,11,0.15); display:flex; align-items:center; justify-content:center; color:#f59e0b;">
            <span class="material-symbols-outlined" style="font-size:24px;">cable</span>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Signal Integrity & BOM</div>
            <div style="font-size:24px; font-weight:900; color:#f59e0b; font-family:var(--font-mono);">${activeWires > 0 ? 'OPTIMAL' : 'STANDBY'}</div>
            <div style="font-size:10.5px; color:var(--text-muted);">Auto-calculate kabel & cut-sheet</div>
          </div>
        </div>

        <div class="panel" style="padding:16px; display:flex; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(168,85,247,0.08), rgba(15,23,42,0.6)); border-color:rgba(168,85,247,0.25);">
          <div style="width:44px; height:44px; border-radius:10px; background:rgba(168,85,247,0.15); display:flex; align-items:center; justify-content:center; color:#a855f7;">
            <span class="material-symbols-outlined" style="font-size:24px;">database</span>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Database Master Excel</div>
            <div style="font-size:24px; font-weight:900; color:var(--text-primary); font-family:var(--font-mono);" id="wp-dash-db-count">${dbTotal.toLocaleString()}</div>
            <div style="font-size:10.5px; color:var(--text-muted);">Audio, Kamera, Switcher, Lighting</div>
          </div>
        </div>
      </div>

      <!-- MAIN ACTION BAR & STARTER TEMPLATES -->
      <div class="panel" style="margin-bottom:20px; padding:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
          <div>
            <h2 style="font-size:15px; margin:0 0 4px 0; color:var(--text-primary); display:flex; align-items:center; gap:8px;">
              <span class="material-symbols-outlined" style="color:var(--accent-cyan); font-size:18px;">bolt</span>
              Mulai Desain Skema Studio
            </h2>
            <div style="font-size:12px; color:var(--text-muted);">Pilih template siap pakai atau buat skema kanvas kosong baru</div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-primary" onclick="ProjectsView.openCreateModal()">
              <span class="material-symbols-outlined">add</span> + Buat Projek Baru
            </button>
            <button class="btn btn-secondary" onclick="LiveSetupView.createNewProject()">
              <span class="material-symbols-outlined">draw</span> + Skema Kanvas Baru
            </button>
            <button class="btn btn-secondary" onclick="LiveSetupView.setTab('canvas')">
              <span class="material-symbols-outlined">open_in_new</span> Buka Kanvas Editor
            </button>
          </div>
        </div>

        <!-- TEMPLATE CARDS -->
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:12px;">
          <div class="wp-template-card" onclick="LiveSetupView.loadTemplate('broadcast_3cam')"
               style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:10px; padding:14px; cursor:pointer; transition:all 0.2s;"
               onmouseover="this.style.borderColor='var(--accent-cyan)'; this.style.transform='translateY(-2px)';"
               onmouseout="this.style.borderColor='var(--surface-border)'; this.style.transform='none';">
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
              <span style="font-size:20px;">🎥</span>
              <span style="font-weight:700; font-size:13px; color:var(--text-primary);">3-Camera Live Broadcast</span>
              <span class="badge badge-cyan" style="font-size:9px; margin-left:auto;">POPULER</span>
            </div>
            <div style="font-size:11.5px; color:var(--text-muted); line-height:1.4; margin-bottom:10px;">
              3 Kamera (Sony FX3/A7S/PTZ) → ATEM Mini Pro Switcher → Laptop Streaming (vMix/OBS) + Monitor Multiview.
            </div>
            <div style="font-family:var(--font-mono); font-size:10px; color:var(--accent-cyan); display:flex; align-items:center; gap:4px;">
              <span class="material-symbols-outlined" style="font-size:13px;">play_arrow</span> Muat Skema Lengkap →
            </div>
          </div>

          <div class="wp-template-card" onclick="LiveSetupView.loadTemplate('podcast_4mic')"
               style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:10px; padding:14px; cursor:pointer; transition:all 0.2s;"
               onmouseover="this.style.borderColor='#4ade80'; this.style.transform='translateY(-2px)';"
               onmouseout="this.style.borderColor='var(--surface-border)'; this.style.transform='none';">
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
              <span style="font-size:20px;">🎙️</span>
              <span style="font-weight:700; font-size:13px; color:var(--text-primary);">Studio Podcast 4-Mic Pro</span>
              <span class="badge badge-success" style="font-size:9px; margin-left:auto;">AUDIO</span>
            </div>
            <div style="font-size:11.5px; color:var(--text-muted); line-height:1.4; margin-bottom:10px;">
              4 Mic Shure SM7B/SM58 → Focusrite 18i20 Interface → Mac DAW Multitrack + Headphone Distributor 4-Ch.
            </div>
            <div style="font-family:var(--font-mono); font-size:10px; color:#4ade80; display:flex; align-items:center; gap:4px;">
              <span class="material-symbols-outlined" style="font-size:13px;">play_arrow</span> Muat Skema Lengkap →
            </div>
          </div>

          <div class="wp-template-card" onclick="LiveSetupView.loadTemplate('concert_stage')"
               style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:10px; padding:14px; cursor:pointer; transition:all 0.2s;"
               onmouseover="this.style.borderColor='#f59e0b'; this.style.transform='translateY(-2px)';"
               onmouseout="this.style.borderColor='var(--surface-border)'; this.style.transform='none';">
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
              <span style="font-size:20px;">🎸</span>
              <span style="font-weight:700; font-size:13px; color:var(--text-primary);">Live Stage & FOH Sound</span>
              <span class="badge badge-amber" style="font-size:9px; margin-left:auto;">STAGE</span>
            </div>
            <div style="font-size:11.5px; color:var(--text-muted); line-height:1.4; margin-bottom:10px;">
              Stage Box Behringer S16 (AES50) → Konsol Digital X32 FOH → PA Main L/R + Wireless In-Ear Monitor (IEM).
            </div>
            <div style="font-family:var(--font-mono); font-size:10px; color:#f59e0b; display:flex; align-items:center; gap:4px;">
              <span class="material-symbols-outlined" style="font-size:13px;">play_arrow</span> Muat Skema Lengkap →
            </div>
          </div>
        </div>
      </div>

      <!-- BACKEND PROJECTS LIST -->
      <div class="panel" style="margin-bottom:20px;">
        <div class="panel-header" style="padding:12px 18px; display:flex; justify-content:space-between; align-items:center;">
          <span class="panel-title" style="display:flex; align-items:center; gap:8px;">
            <span class="material-symbols-outlined" style="color:var(--accent-cyan);">folder_special</span>
            Daftar Projek Studio Terdaftar (${(this.backendProjects || []).length})
          </span>
          <button class="btn btn-primary btn-sm" onclick="ProjectsView.openCreateModal()">
            <span class="material-symbols-outlined">add</span> + Tambah Projek
          </button>
        </div>

        <div style="padding:16px;">
          ${(!this.backendProjects || this.backendProjects.length === 0) ? `
            <div style="padding:24px 20px; text-align:center; color:var(--text-muted); border:1px dashed var(--surface-border); border-radius:10px;">
              <span class="material-symbols-outlined" style="font-size:36px; color:var(--accent-cyan); opacity:0.4; display:block; margin-bottom:8px;">folder_off</span>
              <div style="font-weight:700; font-size:13px; color:var(--text-primary); margin-bottom:4px;">Belum Ada Projek Terdaftar di Database</div>
              <p style="font-size:11.5px; margin-bottom:12px;">Klik tombol di bawah untuk membuat berkas projek baru.</p>
              <button class="btn btn-primary btn-sm" onclick="ProjectsView.openCreateModal()">
                + Buat Projek Baru
              </button>
            </div>
          ` : `
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(320px, 1fr)); gap:14px;">
              ${this.backendProjects.map(p => `
                <div class="panel" style="background:var(--surface-ground); border:1px solid var(--surface-border); padding:16px; display:flex; flex-direction:column; justify-content:space-between; gap:12px;">
                  <div>
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:6px;">
                      <span style="font-weight:700; font-size:14px; color:var(--text-primary);">${p.title || p.name}</span>
                      <span class="badge ${p.status === 'live' ? 'badge-live' : 'badge-secondary'}" style="font-size:9.5px;">
                        ${(p.status || 'planning').toUpperCase()}
                      </span>
                    </div>
                    <div style="font-size:11.5px; color:var(--text-secondary); line-height:1.5;">
                      <div>📍 <b>Venue:</b> ${p.venue || 'Studio / Arena'}</div>
                      <div>🏢 <b>Klien:</b> ${p.client_name || p.client || 'Apex Media'}</div>
                    </div>
                    <div style="display:flex; gap:10px; margin-top:8px; font-family:var(--font-mono); font-size:11px; color:var(--accent-cyan);">
                      <span>⚡ Patching & Signal Routing Pro</span>
                    </div>
                  </div>

                  <div style="display:flex; gap:8px; border-top:1px solid var(--surface-border); padding-top:10px;">
                    <button class="btn btn-primary btn-sm" style="flex:1;" onclick="LiveSetupView.openBackendProject('${p.id}')">
                      <span class="material-symbols-outlined" style="font-size:14px;">hub</span> Buka di Wire Pro
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="LiveSetupView.setTab('devices')" title="Database Alat">
                      <span class="material-symbols-outlined" style="font-size:14px;">devices</span>
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>

      <!-- SAVED SCHEMATICS LIST -->
      <div class="panel">
        <div class="panel-header" style="padding:12px 18px;">
          <span class="panel-title" style="display:flex; align-items:center; gap:8px;">
            <span class="material-symbols-outlined" style="color:var(--accent-cyan);">bookmark_manager</span>
            Daftar Skema / Proyek Tersimpan (${projects.length})
          </span>
          ${this.nodes.length > 0 ? `
            <button class="btn btn-secondary btn-sm" onclick="LiveSetupView.saveCurrentProject()">
              <span class="material-symbols-outlined" style="font-size:14px;">save</span> Simpan Kanvas Aktif
            </button>
          ` : ''}
        </div>

        <div style="padding:16px;">
          ${projects.length === 0 ? `
            <div style="padding:36px 20px; text-align:center; color:var(--text-muted); border:1px dashed var(--surface-border); border-radius:10px;">
              <span class="material-symbols-outlined" style="font-size:42px; color:var(--accent-cyan); opacity:0.4; display:block; margin-bottom:10px;">draw</span>
              <div style="font-weight:700; font-size:14px; color:var(--text-primary); margin-bottom:4px;">Belum Ada Skema Tersimpan</div>
              <div style="font-size:12px; margin-bottom:16px;">Buat skema pertama Anda dengan memilih template di atas atau klik Buat Skema Baru.</div>
              <button class="btn btn-primary btn-sm" onclick="LiveSetupView.loadTemplate('broadcast_3cam')">
                Muat Template 3-Camera Live Broadcast
              </button>
            </div>
          ` : `
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(280px, 1fr)); gap:14px;">
              ${projects.map(p => `
                <div class="panel" style="background:var(--surface-ground); border:1px solid var(--surface-border); padding:14px; display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
                  <div>
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                      <span style="font-weight:700; font-size:13.5px; color:var(--text-primary);">${p.name}</span>
                      <span class="badge badge-cyan" style="font-family:var(--font-mono); font-size:9.5px;">${p.nodeCount || 0} ALAT</span>
                    </div>
                    <div style="font-size:11px; color:var(--text-muted); margin-top:4px;">
                      Terakhir diubah: ${p.updatedAt || 'Baru'}
                    </div>
                    <div style="font-size:11px; font-family:var(--font-mono); color:var(--text-secondary); margin-top:6px;">
                      ${p.wireCount || 0} Jalur Sinyal · Wire Pro Diagram
                    </div>
                  </div>

                  <div style="display:flex; gap:6px; margin-top:6px; border-top:1px solid var(--surface-border); padding-top:10px;">
                    <button class="btn btn-primary btn-sm" style="flex:1;" onclick="LiveSetupView.loadProject('${p.id}')">
                      <span class="material-symbols-outlined" style="font-size:14px;">edit</span> Buka
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="LiveSetupView.deleteProject('${p.id}')" title="Hapus Skema" style="color:var(--alert-red);">
                      <span class="material-symbols-outlined" style="font-size:14px;">delete</span>
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;
  },

  // ── 7. SIGNAL CANVAS VIEW (WITH ROTATION & DRAG-DROP) ───────────────────────
  renderSignalCanvas() {
    setTimeout(() => this.initCanvas(), 40);

    return `
      <!-- CANVAS SUBHEADER / BREADCRUMB -->
      <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:12px; flex-wrap:wrap;">
        <div style="display:flex; align-items:center; gap:10px;">
          <button class="btn btn-secondary btn-sm" onclick="LiveSetupView.setTab('dashboard')" title="Kembali ke Dashboard Wire Pro">
            <span class="material-symbols-outlined" style="font-size:14px;">arrow_back</span> Dashboard
          </button>
          <div style="display:flex; align-items:center; gap:6px;">
            <span class="material-symbols-outlined" style="color:var(--accent-cyan); font-size:18px;">draw</span>
            <input type="text" value="${this.currentProjectName}"
              style="background:transparent; border:1px solid transparent; border-bottom:1px solid var(--surface-border); color:var(--text-primary); font-weight:700; font-size:14px; padding:2px 6px; border-radius:4px; font-family:var(--font-primary); width:280px;"
              onchange="LiveSetupView.currentProjectName = this.value; Toast.show('Nama proyek diubah', 'info');"
              title="Klik untuk mengubah nama diagram">
          </div>
        </div>

        <div style="display:flex; gap:8px; align-items:center;">
          <button class="btn btn-secondary btn-sm" id="wp-btn-undo" onclick="LiveSetupView.undo()" title="Batal Perubahan Terakhir (Ctrl+Z)"
                  style="opacity:${this.historyIndex > 0 ? '1' : '0.4'};">
            <span class="material-symbols-outlined" style="font-size:14px;">undo</span> Undo (Ctrl+Z)
          </button>
          <button class="btn btn-secondary btn-sm" id="wp-btn-redo" onclick="LiveSetupView.redo()" title="Ulangi Perubahan (Ctrl+Y)"
                  style="opacity:${this.historyIndex < this.history.length - 1 ? '1' : '0.4'};">
            <span class="material-symbols-outlined" style="font-size:14px;">redo</span> Redo (Ctrl+Y)
          </button>
          <button class="btn btn-primary btn-sm" onclick="LiveSetupView.saveCurrentProject()">
            <span class="material-symbols-outlined" style="font-size:14px;">save</span> Simpan Skema
          </button>
          <button class="btn btn-secondary btn-sm" onclick="LiveSetupView.rotateSelected(90)" title="Putar Alat 90 Derajat (Shortcut: R)">
            <span class="material-symbols-outlined" style="font-size:14px;">rotate_right</span> Putar 90° (R)
          </button>
          <button class="btn btn-secondary btn-sm" onclick="LiveSetupView.clearCanvas()" title="Reset Canvas">
            <span class="material-symbols-outlined" style="font-size:14px;">restart_alt</span> Reset
          </button>
        </div>
      </div>

      <div style="display:flex; gap:14px; align-items:flex-start;">
        <!-- LEFT: Drag & Drop Device Search Library -->
        <div style="width:300px; flex-shrink:0;">
          <div class="panel" style="height:560px; display:flex; flex-direction:column; margin-bottom:0;">
            <div class="panel-header" style="padding:10px 12px;">
              <span class="panel-title" style="font-size:12px; display:flex; align-items:center; gap:6px;">
                <span class="material-symbols-outlined" style="font-size:16px; color:var(--accent-cyan);">search</span>
                Katalog Alat (Drag & Drop)
              </span>
              <span class="badge badge-cyan" style="font-size:9.5px; font-family:var(--font-mono);">
                ${this.dbLoaded ? (this.deviceDB?.length || 0).toLocaleString() : '5.906'} ALAT
              </span>
            </div>

            <!-- Search Inputs -->
            <div style="padding:10px; border-bottom:1px solid var(--surface-border); background:rgba(0,0,0,0.15);">
              <input type="text" id="wp-search-input" placeholder="Cari nama alat (SM58, FX3, ATEM...)"
                style="width:100%; padding:8px 10px; background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:7px; color:var(--text-primary); font-size:12px; font-family:var(--font-primary); box-sizing:border-box;"
                value="${this.searchQuery}"
                oninput="LiveSetupView.searchQuery=this.value; LiveSetupView.doSearch();"
                onkeydown="if(event.key==='Enter'){LiveSetupView.doSearch();}">

              <select id="wp-search-cat"
                style="width:100%; margin-top:6px; padding:6px 8px; background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:7px; color:var(--text-primary); font-size:11.5px; font-family:var(--font-primary);"
                onchange="LiveSetupView.searchCategory=this.value; LiveSetupView.doSearch();">
                <option value="all" ${this.searchCategory==='all'?'selected':''}>Semua Kategori (5.906)</option>
                <option value="Camera" ${this.searchCategory==='Camera'?'selected':''}>📷 Kamera & Visual (1.031)</option>
                <option value="Audio" ${this.searchCategory==='Audio'?'selected':''}>🎙️ Audio & Mixer (1.926)</option>
                <option value="Capture/Switcher" ${this.searchCategory==='Capture/Switcher'?'selected':''}>🎛️ Switcher & Capture (241)</option>
                <option value="Computing/Network" ${this.searchCategory==='Computing/Network'?'selected':''}>💻 PC & Network Switch (893)</option>
                <option value="Lighting" ${this.searchCategory==='Lighting'?'selected':''}>💡 Studio Lighting (749)</option>
                <option value="PC Component" ${this.searchCategory==='PC Component'?'selected':''}>🖥️ Komponen GPU/Mobo (1.066)</option>
              </select>
            </div>

            <!-- Search Results (Draggable Items) -->
            <div id="wp-search-results" style="flex:1; overflow-y:auto;">
              ${this.renderSearchResultsHtml()}
            </div>

            <!-- Drag Hint Footer -->
            <div style="padding:8px 10px; border-top:1px solid var(--surface-border); font-size:10px; color:var(--text-muted); text-align:center; background:rgba(0,0,0,0.2);">
              💡 <b>Tips:</b> Klik atau <b>Drag & Drop</b> alat langsung ke kanvas!
            </div>
          </div>
        </div>

        <!-- RIGHT: Interactive Node Canvas -->
        <div style="flex:1; min-width:0;">
          <div class="panel" style="overflow:hidden; margin-bottom:0;">
            <div class="panel-header" style="padding:10px 16px;">
              <span class="panel-title" style="display:flex; align-items:center; gap:8px;">
                <span class="material-symbols-outlined" style="color:var(--accent-cyan);">hub</span>
                Kanvas Signal Flow Interaktif
              </span>
              <div style="display:flex; gap:8px; align-items:center;">
                <span class="badge badge-success" id="wp-canvas-counter-badge" style="font-family:var(--font-mono); font-size:10px;">
                  ${this.nodes.length} ALAT · ${this.connections.length} KABEL
                </span>
              </div>
            </div>

            <!-- STITCH WORKSPACE WITH HTML5 DROP TARGET -->
            <div class="stitch-workspace" id="live-workspace" style="height:508px; position:relative;"
                 ondragover="event.preventDefault(); event.dataTransfer.dropEffect = 'copy';"
                 ondrop="LiveSetupView.handleCanvasDrop(event)">

              <!-- HUD Top-Left: Mode & Tool Status -->
              <div class="stitch-hud-bar">
                <span style="font-family:var(--font-mono); font-size:10.5px; color:var(--text-secondary);">
                  ${this.editMode==='select'?'✦ SELECT & GESER':''}
                  ${this.editMode==='cable'?'✦ TARIK KABEL: Tarik lingkaran port atau klik 2 alat':''}
                  ${this.editMode==='disconnect'?'✦ GUNTING KABEL: Klik kabel mana saja di kanvas untuk memutusnya':''}
                  ${this.editMode==='pan'?'✦ PAN KANVAS':''}
                  ${this.editMode==='resize'?'✦ RESIZE LEBAR NODE →':''}
                </span>
                <span style="font-family:var(--font-mono); font-size:10px; color:var(--accent-cyan);">
                  Tarik lingkaran port (IN/OUT) untuk membuat kabel · R = Putar · Scroll = Zoom
                </span>
              </div>

              <!-- HUD Bottom-Right: Zoom Controls -->
              <div class="stitch-hud-zoom">
                <span style="font-family:var(--font-mono); font-size:10px; color:var(--text-muted);">ZOOM:</span>
                <button type="button" class="hud-btn" onclick="LiveSetupView.zoom(-0.15)">
                  <span class="material-symbols-outlined" style="font-size:13px;">remove</span>
                </button>
                <span id="live-zoom-ind" style="font-family:var(--font-mono); font-weight:700; color:var(--accent-cyan); min-width:36px; text-align:center; font-size:12px;">
                  ${Math.round(this.canvasZoom*100)}%
                </span>
                <button type="button" class="hud-btn" onclick="LiveSetupView.zoom(0.15)">
                  <span class="material-symbols-outlined" style="font-size:13px;">add</span>
                </button>
                <button type="button" class="hud-btn" onclick="LiveSetupView.resetView()">Fit</button>
              </div>

              <!-- HUD Bottom-Left: Port Legend -->
              <div class="stitch-hud-legend">
                <span style="color:#38bdf8;">■ HDMI</span>
                <span style="color:#f59e0b;">■ SDI</span>
                <span style="color:#4ade80;">■ XLR</span>
                <span style="color:#10b981;">■ COMBO (XLR/TRS)</span>
                <span style="color:#86efac;">■ TRS 6.35</span>
                <span style="color:#fb923c;">■ JACK</span>
                <span style="color:#a78bfa;">■ USB</span>
                <span style="color:#34d399;">■ ETH/DANTE</span>
                <span style="color:#facc15;">■ DMX</span>
              </div>

              <!-- FLOATING EDIT TOOLBAR -->
              <div class="stitch-edit-toolbar" id="live-edit-toolbar">
                <button type="button" class="edit-tool-btn ${this.editMode==='select'?'active':''}"
                        onclick="LiveSetupView.setMode('select')" title="Mode Pilih & Drag (Geser)">
                  <span class="material-symbols-outlined" style="font-size:17px;">near_me</span>
                </button>
                <button type="button" class="edit-tool-btn ${this.editMode==='cable'?'active-cyan':''}"
                        onclick="LiveSetupView.setMode('cable')" title="Mode Tarik Kabel (Hubungkan 2 Alat)">
                  <span class="material-symbols-outlined" style="font-size:17px;">cable</span>
                </button>
                <button type="button" class="edit-tool-btn ${this.editMode==='disconnect'?'active-danger':''}"
                        onclick="LiveSetupView.setMode('disconnect')" title="Mode Gunting / Hapus Kabel (Klik kabel mana saja di kanvas untuk memutus)">
                  <span class="material-symbols-outlined" style="font-size:17px;">content_cut</span>
                </button>
                <button type="button" class="edit-tool-btn ${this.editMode==='pan'?'active-cyan':''}"
                        onclick="LiveSetupView.setMode('pan')" title="Mode Pan (Geser Kanvas)">
                  <span class="material-symbols-outlined" style="font-size:17px;">pan_tool</span>
                </button>
                <button type="button" class="edit-tool-btn ${this.editMode==='resize'?'active':''}"
                        onclick="LiveSetupView.setMode('resize')" title="Mode Resize (Ubah Lebar)">
                  <span class="material-symbols-outlined" style="font-size:17px;">open_in_full</span>
                </button>
                <div class="edit-tool-btn-sep"></div>
                <button type="button" class="edit-tool-btn" style="color:var(--accent-cyan);"
                        onclick="LiveSetupView.rotateSelected(90)" title="Putar Alat 90 Derajat (Tekan R)">
                  <span class="material-symbols-outlined" style="font-size:17px;">rotate_right</span>
                </button>
                <button type="button" class="edit-tool-btn" id="wp-tb-undo"
                        onclick="LiveSetupView.undo()" title="Undo (Ctrl+Z)" style="opacity:${this.historyIndex > 0 ? '1' : '0.35'};">
                  <span class="material-symbols-outlined" style="font-size:17px;">undo</span>
                </button>
                <button type="button" class="edit-tool-btn" id="wp-tb-redo"
                        onclick="LiveSetupView.redo()" title="Redo (Ctrl+Y)" style="opacity:${this.historyIndex < this.history.length - 1 ? '1' : '0.35'};">
                  <span class="material-symbols-outlined" style="font-size:17px;">redo</span>
                </button>
                <div class="edit-tool-btn-sep"></div>
                <button type="button" class="edit-tool-btn danger"
                        onclick="LiveSetupView.deleteSelected()" title="Hapus Alat Terpilih (Delete)">
                  <span class="material-symbols-outlined" style="font-size:17px;">delete</span>
                </button>
              </div>

              <canvas id="live-canvas" class="stitch-canvas ${this.editMode==='resize'?'mode-resize':this.editMode==='pan'?'':this.editMode==='disconnect'?'mode-disconnect':this.editMode==='cable'?'mode-cable':'mode-select'}" width="900" height="508"></canvas>
            </div>
          </div>
        </div>
      </div>

      <!-- ACTIVE SIGNAL ROUTES & CABLE PATCHING TABLE -->
      <div class="panel" style="margin-top:14px;">
        <div class="panel-header" style="padding:10px 16px;">
          <span class="panel-title" style="display:flex; align-items:center; gap:8px;">
            <span class="material-symbols-outlined" style="color:var(--accent-cyan);">alt_route</span>
            Tabel Patching Jalur Sinyal Aktif
          </span>
          <button class="btn btn-secondary btn-sm" onclick="LiveSetupView.clearConnections()">
            <span class="material-symbols-outlined" style="font-size:13px;">clear_all</span> Bersihkan Semua Sambungan
          </button>
        </div>
        <div id="wp-patching-table-wrap" style="overflow-x:auto;">
          ${this.renderPatchingTableRows()}
        </div>
      </div>
    `;
  },

  // ── 8. SEARCH & DRAG-DROP HANDLERS ─────────────────────────────────────────
  doSearch() {
    if (!this.deviceDB) return;
    const q = (this.searchQuery || '').toLowerCase().trim();
    const cat = this.searchCategory;

    let results = this.deviceDB;
    if (cat !== 'all') results = results.filter(d => d.category === cat);
    if (q) {
      results = results.filter(d =>
        (d.brand || '').toLowerCase().includes(q) ||
        (d.model || '').toLowerCase().includes(q) ||
        (d.type || '').toLowerCase().includes(q) ||
        (d.id || '').toLowerCase().includes(q)
      );
    }
    this.searchResults = results.slice(0, 40);
    const container = document.getElementById('wp-search-results');
    if (container) {
      container.innerHTML = this.renderSearchResultsHtml();
    }
  },

  renderSearchResultsHtml() {
    if (!this.deviceDB || !this.deviceDB.length) {
      return `
        <div style="color:var(--text-muted); font-size:11px; padding:24px 16px; text-align:center;">
          <span class="material-symbols-outlined" style="font-size:32px; display:block; margin-bottom:8px; color:var(--accent-cyan); opacity:0.5;">hourglass_empty</span>
          Memuat database peralatan...
        </div>
      `;
    }

    if (!this.searchResults.length && this.searchQuery) {
      return `
        <div style="color:var(--text-muted); font-size:11.5px; padding:24px 16px; text-align:center;">
          Tidak ada hasil untuk "${this.searchQuery}"
        </div>
      `;
    }

    const items = this.searchResults.length ? this.searchResults : this.deviceDB.slice(0, 30);

    return items.map(d => {
      const ports = d.ports || [];
      const portSummary = ports.map(p => {
        const dir = p.dir === 'in' ? '↓' : p.dir === 'out' ? '↑' : '⇅';
        const col = this.portTypeColor(p.type);
        const pTypeLabel = p.type === 'COMBO' ? 'COMBO(XLR/TRS)' : p.type;
        return `<span style="color:${col}; font-size:9.5px; font-family:var(--font-mono); font-weight:600;" title="${p.label}">${p.count > 1 ? p.count + '×' : ''}${pTypeLabel}${dir}</span>`;
      }).join(' · ');

      const catColor = {
        'Audio': '#4ade80', 'Camera': '#f59e0b', 'Capture/Switcher': '#38bdf8',
        'Computing/Network': '#a78bfa', 'Lighting': '#facc15', 'PC Component': '#94a3b8'
      }[d.category] || '#94a3b8';

      return `
        <div class="wp-result-item" draggable="true"
             ondragstart="event.dataTransfer.setData('text/plain', '${d.id}'); event.dataTransfer.effectAllowed = 'copy';"
             onclick="LiveSetupView.addNodeFromDB('${d.id}')"
             style="padding:9px 12px; border-bottom:1px solid var(--surface-border); cursor:grab; transition:background 0.15s;"
             onmouseover="this.style.background='rgba(56,189,248,0.08)'"
             onmouseout="this.style.background=''">
          <div style="display:flex; align-items:center; gap:6px; margin-bottom:3px;">
            <span style="font-family:var(--font-mono); font-size:8.5px; color:${catColor}; background:${catColor}22; padding:1px 5px; border-radius:3px; font-weight:700;">
              ${d.category.toUpperCase()}
            </span>
            <span style="font-size:8.5px; font-family:var(--font-mono); color:var(--text-muted);">${d.id}</span>
          </div>
          <div style="font-weight:700; font-size:12px; color:var(--text-primary); line-height:1.3;">
            ${d.brand} ${d.model}
          </div>
          ${d.type ? `<div style="font-size:10px; color:var(--text-secondary); margin-bottom:3px;">${d.type}</div>` : ''}
          <div style="display:flex; flex-wrap:wrap; gap:3px; margin-top:2px;">
            ${portSummary || '<span style="color:var(--text-muted); font-size:9.5px;">Port Internal</span>'}
          </div>
        </div>
      `;
    }).join('');
  },

  handleCanvasDrop(e) {
    e.preventDefault();
    const deviceId = e.dataTransfer.getData('text/plain');
    if (!deviceId) return;

    const canvas = document.getElementById('live-canvas');
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    const wx = (e.clientX - r.left - canvas.width / 2 - this.panOffsetX) / this.canvasZoom;
    const wy = (e.clientY - r.top - canvas.height / 2 - this.panOffsetY) / this.canvasZoom;

    this.addNodeFromDB(deviceId, wx, wy);
  },

  addNodeFromDB(deviceId, customX, customY) {
    if (!this.deviceDB) return;
    const device = this.deviceDB.find(d => d.id === deviceId);
    if (!device) return;

    const colorMap = {
      'Camera': '#f59e0b',
      'Audio': '#4ade80',
      'Capture/Switcher': '#38bdf8',
      'Computing/Network': '#a78bfa',
      'Lighting': '#facc15',
      'PC Component': '#94a3b8'
    };

    const id = 'dev_' + device.id + '_' + Date.now().toString(36);
    const x = customX !== undefined ? customX : (Math.random() - 0.5) * 300;
    const y = customY !== undefined ? customY : (Math.random() - 0.5) * 200;

    const newNode = {
      id,
      label: (device.brand + ' ' + device.model).substring(0, 24),
      sub: device.type || device.category,
      category: device.category,
      color: colorMap[device.category] || '#38bdf8',
      x,
      y,
      w: 170,
      rotation: 0, // In degrees: 0, 90, 180, 270
      ports: device.ports || [],
      deviceId: device.id,
      deviceData: device
    };

    this.nodes.push(newNode);
    this.selectedNodeId = id;
    this.recordHistory('Tambah Alat ' + (device.brand + ' ' + device.model));
    this.updatePatchingTable();

    Toast.show(`✓ ${device.brand} ${device.model} ditambahkan`, 'cyan');

    const cv = document.getElementById('live-canvas');
    if (cv) this.draw(cv);
  },

  // ── 9. ROTATION & CANVAS HIT-TESTING ───────────────────────────────────────
  rotateSelected(deg = 90) {
    if (!this.selectedNodeId) {
      Toast.show('Pilih alat di kanvas terlebih dahulu untuk diputar', 'warning');
      return;
    }
    const node = this.nodes.find(n => n.id === this.selectedNodeId);
    if (!node) return;

    this.recordHistory(`Rotasi ${node.label} ${deg}°`);
    node.rotation = ((node.rotation || 0) + deg) % 360;
    Toast.show(`Rotasi ${node.label}: ${node.rotation}°`, 'info');

    const cv = document.getElementById('live-canvas');
    if (cv) this.draw(cv);
  },

  // Transforms local point (lx, ly) on node to world coords considering rotation
  localToWorld(node, lx, ly) {
    const rad = ((node.rotation || 0) * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return {
      x: node.x + lx * cos - ly * sin,
      y: node.y + lx * sin + ly * cos
    };
  },

  // Transforms world point (wx, wy) to node local coords considering inverse rotation
  worldToLocal(node, wx, wy) {
    const rad = ((node.rotation || 0) * Math.PI) / 180;
    const dx = wx - node.x;
    const dy = wy - node.y;
    return {
      lx: dx * Math.cos(-rad) - dy * Math.sin(-rad),
      ly: dx * Math.sin(-rad) + dy * Math.cos(-rad)
    };
  },

  // ── PORT HIT TEST HELPER ──
  getPortAt(wx, wy, maxDist = 24) {
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const n = this.nodes[i];
      const nw = n.w;
      const nh = this.getNodeHeight(n);
      const { lx, ly } = this.worldToLocal(n, wx, wy);
      const ports = n.ports || [];
      const localLx = -nw / 2;
      const localLy = -nh / 2;

      if (ports.length > 0) {
        let portY = localLy + 42;
        for (let pIdx = 0; pIdx < ports.length; pIdx++) {
          const p = ports[pIdx];
          const pCount = p.count || 1;
          const isIn  = p.dir === 'in' || p.dir === 'io';
          const isOut = p.dir === 'out' || p.dir === 'io';

          for (let pi = 0; pi < pCount; pi++) {
            const rowY = portY + pi * this.NODE_PORT_H;

            // Check Output Port (Right side)
            if (isOut) {
              const outX = nw / 2;
              const dist = Math.hypot(lx - outX, ly - rowY);
              if (dist <= maxDist) {
                return {
                  node: n,
                  port: p,
                  isOut: true,
                  isIn: false,
                  portIndex: pIdx,
                  subIndex: pi,
                  label: p.label || p.type,
                  type: p.type,
                  localX: outX,
                  localY: rowY,
                  worldPos: this.localToWorld(n, outX, rowY)
                };
              }
            }

            // Check Input Port (Left side)
            if (isIn) {
              const inX = -nw / 2;
              const dist = Math.hypot(lx - inX, ly - rowY);
              if (dist <= maxDist) {
                return {
                  node: n,
                  port: p,
                  isOut: false,
                  isIn: true,
                  portIndex: pIdx,
                  subIndex: pi,
                  label: p.label || p.type,
                  type: p.type,
                  localX: inX,
                  localY: rowY,
                  worldPos: this.localToWorld(n, inX, rowY)
                };
              }
            }
          }
          portY += pCount * this.NODE_PORT_H;
        }
      } else {
        // Fallback generic ports
        const outDist = Math.hypot(lx - nw / 2, ly);
        if (outDist <= maxDist) {
          return {
            node: n,
            isOut: true,
            isIn: false,
            label: 'Output',
            type: 'GENERIC',
            localX: nw / 2,
            localY: 0,
            worldPos: this.localToWorld(n, nw / 2, 0)
          };
        }
        const inDist = Math.hypot(lx - (-nw / 2), ly);
        if (inDist <= maxDist) {
          return {
            node: n,
            isOut: false,
            isIn: true,
            label: 'Input',
            type: 'GENERIC',
            localX: -nw / 2,
            localY: 0,
            worldPos: this.localToWorld(n, -nw / 2, 0)
          };
        }
      }

      // If near right edge of node in cable mode, trigger output cable pull
      if (Math.abs(lx - nw / 2) <= 16 && Math.abs(ly) <= nh / 2) {
        return {
          node: n,
          isOut: true,
          isIn: false,
          label: 'Output',
          type: 'NODE_EDGE',
          localX: nw / 2,
          localY: ly,
          worldPos: this.localToWorld(n, nw / 2, ly)
        };
      }
    }
    return null;
  },

  // ── BEZIER CABLE HIT-TEST HELPER ──────────────────────────────────────────
  getConnectionAt(wx, wy, threshold = 14) {
    for (let idx = this.connections.length - 1; idx >= 0; idx--) {
      const [fromId, toId] = this.connections[idx];
      const from = this.nodes.find(n => n.id === fromId);
      const to   = this.nodes.find(n => n.id === toId);
      if (!from || !to) continue;

      const p1 = this.localToWorld(from, from.w / 2, 0);
      const p2 = this.localToWorld(to, -to.w / 2, 0);
      const cpx = (p1.x + p2.x) / 2;
      const cp1 = { x: cpx, y: p1.y };
      const cp2 = { x: cpx, y: p2.y };

      let minDist = Infinity;
      const steps = 24;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const u = 1 - t;
        const bx = u*u*u * p1.x + 3*u*u*t * cp1.x + 3*u*t*t * cp2.x + t*t*t * p2.x;
        const by = u*u*u * p1.y + 3*u*u*t * cp1.y + 3*u*t*t * cp2.y + t*t*t * p2.y;
        const d = Math.hypot(wx - bx, wy - by);
        if (d < minDist) minDist = d;
      }

      if (minDist <= threshold) {
        // Exact curve midpoint at t = 0.5
        const mid = {
          x: 0.125 * p1.x + 0.375 * cp1.x + 0.375 * cp2.x + 0.125 * p2.x,
          y: 0.125 * p1.y + 0.375 * cp1.y + 0.375 * cp2.y + 0.125 * p2.y
        };
        return { index: idx, from, to, fromId, toId, midPoint: mid, p1, p2, minDist };
      }
    }
    return null;
  },

  // ── 10. CANVAS INIT & INTERACTION LOOP ─────────────────────────────────────
  initCanvas() {
    const canvas = document.getElementById('live-canvas');
    if (!canvas) return;
    const ws = document.getElementById('live-workspace');
    if (ws) {
      canvas.width = ws.clientWidth;
      canvas.height = ws.clientHeight;
    }

    // Initialize history baseline if fresh
    if (this.history.length === 0) {
      this.recordHistory('Kondisi Awal');
    }

    const world = (e) => {
      const r = canvas.getBoundingClientRect();
      return {
        wx: (e.clientX - r.left - canvas.width / 2 - this.panOffsetX) / this.canvasZoom,
        wy: (e.clientY - r.top - canvas.height / 2 - this.panOffsetY) / this.canvasZoom
      };
    };

    // Accurate hit-test for rotated node
    const nodeAt = (e) => {
      const { wx, wy } = world(e);
      for (let i = this.nodes.length - 1; i >= 0; i--) {
        const n = this.nodes[i];
        const { lx, ly } = this.worldToLocal(n, wx, wy);
        const hw = n.w / 2;
        const hh = this.getNodeHeight(n) / 2;
        if (Math.abs(lx) <= hw && Math.abs(ly) <= hh) {
          return n;
        }
      }
      return null;
    };

    // Hit-test resize handle in local space (right edge)
    const resizeHandleAt = (e) => {
      if (this.editMode !== 'resize') return null;
      const { wx, wy } = world(e);
      for (let i = this.nodes.length - 1; i >= 0; i--) {
        const n = this.nodes[i];
        const { lx, ly } = this.worldToLocal(n, wx, wy);
        const hw = n.w / 2;
        const hh = this.getNodeHeight(n) / 2;
        if (Math.abs(lx - hw) < 14 && Math.abs(ly) < hh) {
          return n;
        }
      }
      return null;
    };

    canvas.onmousedown = (e) => {
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      const { wx, wy } = world(e);

      if (e.button === 2) {
        this.isPanning = true;
        return;
      }

      if (this.editMode === 'pan') {
        this.isPanning = true;
        return;
      }

      if (this.editMode === 'resize') {
        const rh = resizeHandleAt(e);
        if (rh) {
          this.isResizingNode = true;
          this.resizeNode = rh;
          this.resizeStartW = rh.w;
          this.resizeStartX = e.clientX;
          return;
        }
        const n = nodeAt(e);
        if (n) {
          this.selectedNodeId = n.id;
          this.draw(canvas);
          return;
        }
        this.isPanning = true;
        return;
      }

      // ── 1. CHECK DISCONNECT / SCISSOR MODE ──
      if (this.editMode === 'disconnect') {
        const hitConn = this.getConnectionAt(wx, wy, 20);
        if (hitConn) {
          this.removeConnection(hitConn.index);
          this.hoverConnectionIndex = -1;
          this.selectedConnectionIndex = null;
          this.draw(canvas);
          return;
        }
        const n = nodeAt(e);
        if (n) {
          const hadWires = this.connections.some(([a, b]) => a === n.id || b === n.id);
          if (hadWires) {
            this.recordHistory(`Putus Semua Kabel ${n.label}`);
            this.connections = this.connections.filter(([a, b]) => a !== n.id && b !== n.id);
            Toast.show(`Semua kabel pada ${n.label} telah diputus`, 'info');
            this.draw(canvas);
            this.updatePatchingTable();
            return;
          }
        }
      }

      // ── 2. DIRECT CLICK ON CABLE (OR DELETE BADGE) ──
      const hitConn = this.getConnectionAt(wx, wy, 14);
      if (hitConn) {
        const distToMid = Math.hypot(wx - hitConn.midPoint.x, wy - hitConn.midPoint.y);
        // If clicked on/near the midpoint badge OR in disconnect mode, remove the cable!
        if (distToMid <= 36 || this.editMode === 'disconnect') {
          this.removeConnection(hitConn.index);
          this.hoverConnectionIndex = -1;
          this.selectedConnectionIndex = null;
          this.draw(canvas);
          return;
        } else {
          // Select this connection
          this.selectedConnectionIndex = hitConn.index;
          this.selectedNodeId = null;
          this.draw(canvas);
          return;
        }
      } else {
        this.selectedConnectionIndex = null;
      }

      // ── 3. CABLE PULLING INTERACTION ──
      const portHit = this.getPortAt(wx, wy, 24);
      if (portHit || this.editMode === 'cable') {
        const startNode = portHit ? portHit.node : nodeAt(e);
        if (startNode) {
          // If in click-to-connect sequence
          if (this.clickToConnectSourceNode && this.clickToConnectSourceNode.id !== startNode.id) {
            this.addConnection(this.clickToConnectSourceNode.id, startNode.id);
            this.clickToConnectSourceNode = null;
            this.draw(canvas);
            return;
          }

          // Start pulling cable
          this.isPullingCable = true;
          this.cableStartNode = startNode;
          this.cableStartPort = portHit;
          this.cableCurrentPos = { wx, wy };
          this.selectedNodeId = startNode.id;
          this.draw(canvas);
          return;
        }
      }

      // ── 4. SELECT / DRAG NODE MODE ──
      const n = nodeAt(e);
      if (n) {
        if (e.shiftKey && this.selectedNodeId && this.selectedNodeId !== n.id) {
          this.toggleConnection(this.selectedNodeId, n.id);
          this.draw(canvas);
          return;
        }
        this.draggedNode = n;
        this.dragStartNodePos = { x: n.x, y: n.y };
        this.selectedNodeId = n.id;
        this.draw(canvas);
      } else {
        // Clicked empty space
        this.selectedNodeId = null;
        this.clickToConnectSourceNode = null;
        this.isPanning = true;
        this.draw(canvas);
      }
    };

    window.onmousemove = (e) => {
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      const { wx, wy } = world(e);

      // A. Pulling a Cable
      if (this.isPullingCable) {
        this.cableCurrentPos = { wx, wy };
        const targetNode = nodeAt(e);
        this.hoverTargetNode = (targetNode && targetNode.id !== this.cableStartNode.id) ? targetNode : null;
        canvas.style.cursor = 'crosshair';
        this.draw(canvas);
        return;
      }

      // B. Resizing Node
      if (this.isResizingNode && this.resizeNode) {
        const totalDx = (e.clientX - this.resizeStartX) / this.canvasZoom;
        this.resizeNode.w = Math.max(120, Math.min(360, this.resizeStartW + totalDx));
        this.draw(canvas);
        return;
      }

      // C. Dragging Node
      if (this.draggedNode) {
        this.draggedNode.x += dx / this.canvasZoom;
        this.draggedNode.y += dy / this.canvasZoom;
        this.draw(canvas);
        return;
      }

      // D. Panning Canvas
      if (this.isPanning) {
        this.panOffsetX += dx;
        this.panOffsetY += dy;
        this.draw(canvas);
        return;
      }

      // E. Hover Inspection
      if (this.editMode === 'resize') {
        const rh = resizeHandleAt(e);
        canvas.style.cursor = rh ? 'ew-resize' : 'default';
        return;
      }

      // Check cable hover for interactive delete badge
      if (!this.isPullingCable && !this.draggedNode && !this.isPanning && !this.isResizingNode) {
        const hitConn = this.getConnectionAt(wx, wy, 14);
        if (hitConn) {
          if (this.hoverConnectionIndex !== hitConn.index) {
            this.hoverConnectionIndex = hitConn.index;
            this.draw(canvas);
          }
          canvas.style.cursor = (this.editMode === 'disconnect') ? 'crosshair' : 'pointer';
          return;
        } else if (this.hoverConnectionIndex !== -1) {
          this.hoverConnectionIndex = -1;
          this.draw(canvas);
        }
      }

      // Check if mouse is hovering over a port circle
      const hoveredPort = this.getPortAt(wx, wy, 20);
      if (hoveredPort) {
        canvas.style.cursor = 'crosshair';
        if (!this.hoverPort || this.hoverPort.node.id !== hoveredPort.node.id || this.hoverPort.localY !== hoveredPort.localY) {
          this.hoverPort = hoveredPort;
          this.draw(canvas);
        }
      } else {
        if (this.hoverPort) {
          this.hoverPort = null;
          this.draw(canvas);
        }
        if (this.editMode === 'select') {
          canvas.style.cursor = nodeAt(e) ? 'grab' : 'default';
        } else if (this.editMode === 'cable') {
          canvas.style.cursor = 'crosshair';
        } else if (this.editMode === 'disconnect') {
          canvas.style.cursor = 'crosshair';
        }
      }
    };

    window.onmouseup = (e) => {
      const { wx, wy } = world(e);

      // Finish Cable Pulling
      if (this.isPullingCable) {
        const targetNode = nodeAt(e) || this.getPortAt(wx, wy, 36)?.node;

        if (targetNode && targetNode.id !== this.cableStartNode.id) {
          let fromId = this.cableStartNode.id;
          let toId = targetNode.id;

          // If started from an Input port, reverse direction so output -> input
          if (this.cableStartPort && this.cableStartPort.isIn && !this.cableStartPort.isOut) {
            fromId = targetNode.id;
            toId = this.cableStartNode.id;
          }

          this.addConnection(fromId, toId);
        }

        this.isPullingCable = false;
        this.cableStartNode = null;
        this.cableStartPort = null;
        this.hoverTargetNode = null;
        this.draw(canvas);
      }

      // Record history if a node was dragged
      if (this.draggedNode && this.dragStartNodePos) {
        const movedDist = Math.hypot(this.draggedNode.x - this.dragStartNodePos.x, this.draggedNode.y - this.dragStartNodePos.y);
        if (movedDist > 4) {
          this.recordHistory('Geser ' + this.draggedNode.label);
        }
        this.dragStartNodePos = null;
      }

      if (this.isResizingNode) {
        this.recordHistory('Resize Node');
      }

      this.isPanning = false;
      this.draggedNode = null;
      this.isResizingNode = false;
      this.resizeNode = null;
    };

    canvas.onwheel = (e) => {
      e.preventDefault();
      this.zoom(e.deltaY > 0 ? -0.1 : 0.1);
    };

    canvas.oncontextmenu = (e) => e.preventDefault();

    // Keyboard Shortcuts: Ctrl+Z (Undo), Ctrl+Y (Redo), R (Rotate), C (Cable), X (Disconnect), Delete (Remove)
    document.removeEventListener('keydown', this._keyHandler);
    this._keyHandler = (e) => {
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) return;

      const isCtrlOrCmd = e.ctrlKey || e.metaKey;

      if (isCtrlOrCmd && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        if (e.shiftKey) {
          this.redo();
        } else {
          this.undo();
        }
        return;
      }

      if (isCtrlOrCmd && (e.key === 'y' || e.key === 'Y')) {
        e.preventDefault();
        this.redo();
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        this.rotateSelected(90);
      } else if (e.key === 'c' || e.key === 'C') {
        this.setMode(this.editMode === 'cable' ? 'select' : 'cable');
      } else if (e.key === 'x' || e.key === 'X') {
        this.setMode(this.editMode === 'disconnect' ? 'select' : 'disconnect');
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (this.selectedConnectionIndex !== null && this.selectedConnectionIndex >= 0) {
          this.removeConnection(this.selectedConnectionIndex);
          this.selectedConnectionIndex = null;
        } else {
          this.deleteSelected();
        }
      }
    };
    document.addEventListener('keydown', this._keyHandler);

    this.draw(canvas);
  },

  addConnection(fromId, toId) {
    const exists = this.connections.some(([a, b]) => (a === fromId && b === toId) || (a === toId && b === fromId));
    if (exists) {
      Toast.show('Kabel ini sudah terhubung sebelumnya', 'warning');
      return;
    }
    this.recordHistory('Hubungkan Kabel');
    this.connections.push([fromId, toId]);
    const from = this.nodes.find(n => n.id === fromId);
    const to = this.nodes.find(n => n.id === toId);
    Toast.show(`✓ Kabel terhubung: ${from?.label || fromId} → ${to?.label || toId}`, 'success');
    const cv = document.getElementById('live-canvas');
    if (cv) this.draw(cv);
    this.updatePatchingTable();
  },

  toggleConnection(fromId, toId) {
    const existsIdx = this.connections.findIndex(([a, b]) => (a === fromId && b === toId) || (a === toId && b === fromId));
    if (existsIdx >= 0) {
      this.removeConnection(existsIdx);
    } else {
      this.addConnection(fromId, toId);
    }
  },

  removeConnection(idx) {
    if (idx >= 0 && idx < this.connections.length) {
      const [fromId, toId] = this.connections[idx];
      const from = this.nodes.find(n => n.id === fromId);
      const to = this.nodes.find(n => n.id === toId);
      this.recordHistory(`Hapus Kabel ${from?.label || ''} → ${to?.label || ''}`);
      this.connections.splice(idx, 1);
      Toast.show(`✓ Kabel diputus: ${from?.label || ''} ↛ ${to?.label || ''}`, 'info');
      const cv = document.getElementById('live-canvas');
      if (cv) this.draw(cv);
      this.updatePatchingTable();
    }
  },

  // ── 11. DRAW ROUTINE (HIGH-PRECISION ROTATION & TEXT RENDERING) ────────────
  draw(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const cx = w / 2 + this.panOffsetX;
    const cy = h / 2 + this.panOffsetY;
    const s = this.canvasZoom;

    // Background Dark Slate
    ctx.fillStyle = '#050811';
    ctx.fillRect(0, 0, w, h);

    // Subtle Dot Grid
    const gs = Math.max(20, 36 * s);
    ctx.fillStyle = 'rgba(56,189,248,0.08)';
    for (let x = cx % gs; x < w; x += gs) {
      for (let y = cy % gs; y < h; y += gs) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }

    // Empty Canvas Hint
    if (this.nodes.length === 0) {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.fillStyle = 'rgba(56,189,248,0.2)';
      ctx.font = `bold 14px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('← Drag & drop alat dari katalog di kiri atau pilih template', 0, -8);
      ctx.fillStyle = 'rgba(56,189,248,0.12)';
      ctx.font = `11px "JetBrains Mono", monospace`;
      ctx.fillText('Wire Pro v5.5 · Dukungan Rotasi 360° & Port Fisik Akurat', 0, 16);
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // ── DRAW BEZIER CONNECTIONS (ROTATION-AWARE & INTERACTIVE) ──
    this.connections.forEach(([fromId, toId], idx) => {
      const from = this.nodes.find(n => n.id === fromId);
      const to   = this.nodes.find(n => n.id === toId);
      if (!from || !to) return;
      const isSel = this.selectedNodeId === fromId || this.selectedNodeId === toId || this.selectedConnectionIndex === idx;
      const isHovered = this.hoverConnectionIndex === idx;

      // Get output port center (right side in local coords)
      const p1 = this.localToWorld(from, from.w / 2, 0);
      // Get input port center (left side in local coords)
      const p2 = this.localToWorld(to, -to.w / 2, 0);

      const cpx = (p1.x + p2.x) / 2;
      const cpy = (p1.y + p2.y) / 2;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.bezierCurveTo(cpx, p1.y, cpx, p2.y, p2.x, p2.y);

      if (isHovered) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3.5;
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 14;
        ctx.stroke();
      } else if (isSel) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(56,189,248,0.45)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();

      // Flow direction arrow
      const angle = Math.atan2(p2.y - cpy, p2.x - cpx);
      ctx.save();
      ctx.translate(p2.x, p2.y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-10, -5);
      ctx.lineTo(-10, 5);
      ctx.closePath();
      ctx.fillStyle = isHovered ? '#ef4444' : isSel ? '#f59e0b' : '#38bdf8';
      ctx.fill();
      ctx.restore();

      // FLOATING [✕ HAPUS KABEL] BADGE ON HOVER
      if (isHovered) {
        const midX = 0.125 * p1.x + 0.375 * cpx + 0.375 * cpx + 0.125 * p2.x;
        const midY = 0.125 * p1.y + 0.375 * p1.y + 0.375 * p2.y + 0.125 * p2.y;

        ctx.save();
        ctx.translate(midX, midY);
        ctx.shadowColor = 'rgba(0,0,0,0.7)';
        ctx.shadowBlur = 12;

        // Badge pill background
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(-46, -13, 92, 26, 6);
        else ctx.rect(-46, -13, 92, 26);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Badge text
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 10px "Space Grotesk", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✕ HAPUS KABEL', 0, 0);
        ctx.restore();
      }
    });

    // ── DRAW NODES (ROTATION-AWARE, TEXT ROTATES WITH NODE) ──
    this.nodes.forEach(n => {
      const nw = n.w;
      const nh = this.getNodeHeight(n);
      const isSel = n.id === this.selectedNodeId;
      const ports = n.ports || [];
      const rot = n.rotation || 0;

      ctx.save();
      // Translate to node center and rotate entire context
      ctx.translate(n.x, n.y);
      ctx.rotate((rot * Math.PI) / 180);

      // In local coordinates: center is (0,0)
      const lx = -nw / 2;
      const ly = -nh / 2;

      // Node Shadow Glow & Target Highlights
      if (this.hoverTargetNode && n.id === this.hoverTargetNode.id) {
        ctx.shadowColor = '#4ade80';
        ctx.shadowBlur = 24;
      } else if (this.clickToConnectSourceNode && n.id === this.clickToConnectSourceNode.id) {
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 20;
      } else if (isSel) {
        ctx.shadowColor = n.color;
        ctx.shadowBlur = 18;
      }

      // Main Body
      ctx.fillStyle = isSel ? 'rgba(15,23,42,0.98)' : 'rgba(10,15,26,0.95)';
      ctx.strokeStyle = (this.hoverTargetNode && n.id === this.hoverTargetNode.id) ? '#4ade80' :
                        (this.clickToConnectSourceNode && n.id === this.clickToConnectSourceNode.id) ? '#38bdf8' :
                        isSel ? '#f59e0b' : n.color + '66';
      ctx.lineWidth = (this.hoverTargetNode && n.id === this.hoverTargetNode.id) ? 3 : isSel ? 2.5 : 1.5;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(lx, ly, nw, nh, 8);
      else ctx.rect(lx, ly, nw, nh);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Left Accent Color Bar (Local coords)
      ctx.fillStyle = n.color;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(lx, ly + 5, 4, nh - 10, 2);
      else ctx.rect(lx, ly + 5, 4, nh - 10);
      ctx.fill();

      // Status Indicator Dot
      ctx.beginPath();
      ctx.arc(lx + 14, ly + 14, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = n.color;
      ctx.fill();

      // Device Label (Rotates naturally with canvas transform)
      ctx.fillStyle = '#f8fafc';
      ctx.font = `bold 10.5px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(n.label, 0, ly + 18, nw - 24);

      // Subtitle / Category
      ctx.fillStyle = '#94a3b8';
      ctx.font = `9px "JetBrains Mono", monospace`;
      ctx.fillText(n.sub, 0, ly + 30, nw - 24);

      // Rotation Degree Badge (shows only if rotated)
      if (rot !== 0) {
        ctx.fillStyle = 'rgba(56,189,248,0.15)';
        ctx.fillRect(nw / 2 - 28, ly + 6, 22, 12);
        ctx.fillStyle = '#38bdf8';
        ctx.font = `8px "JetBrains Mono", monospace`;
        ctx.fillText(rot + '°', nw / 2 - 17, ly + 15);
      }

      // ── DYNAMIC PORTS RENDERING (IN LOCAL COORDS) ──
      if (ports.length > 0) {
        let portY = ly + 42;
        ports.forEach(p => {
          const pCount = p.count || 1;
          const pColor = this.portTypeColor(p.type);
          const isIn  = p.dir === 'in' || p.dir === 'io';
          const isOut = p.dir === 'out' || p.dir === 'io';

          for (let pi = 0; pi < pCount; pi++) {
            const rowY = portY + pi * this.NODE_PORT_H;

            // Row Background
            ctx.fillStyle = 'rgba(255,255,255,0.03)';
            ctx.fillRect(lx + 8, rowY - 7, nw - 16, 15);

            // Port Label text
            ctx.fillStyle = pColor;
            ctx.font = `bold 8.5px "JetBrains Mono", monospace`;
            const pBaseName = p.type === 'COMBO' ? 'COMBO (XLR/TRS)' : p.type;
            const pText = pCount > 1 ? `${pBaseName} ${pi + 1}` : pBaseName;
            ctx.fillText(pText, 0, rowY + 3.5, nw - 34);

            // Left Port (Input) Dot & Label
            if (isIn) {
              const isHovered = this.hoverPort && this.hoverPort.node.id === n.id && Math.abs(this.hoverPort.localX - lx) < 10 && Math.abs(this.hoverPort.localY - rowY) < 10;
              ctx.beginPath();
              ctx.arc(lx, rowY, isHovered ? 7 : 5, 0, Math.PI * 2);
              ctx.fillStyle = isHovered ? '#ffffff' : pColor;
              ctx.fill();
              ctx.strokeStyle = isHovered ? '#38bdf8' : 'rgba(0,0,0,0.6)';
              ctx.lineWidth = isHovered ? 2.5 : 1;
              ctx.stroke();

              // Port Halo if hovered
              if (isHovered) {
                ctx.beginPath();
                ctx.arc(lx, rowY, 11, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(56,189,248,0.6)';
                ctx.lineWidth = 1.5;
                ctx.stroke();
              }

              ctx.fillStyle = pColor + 'bb';
              ctx.font = `7px "JetBrains Mono", monospace`;
              ctx.textAlign = 'left';
              ctx.fillText('IN', lx + 7, rowY + 2.5);
            }

            // Right Port (Output) Dot & Label
            if (isOut) {
              const rx = lx + nw;
              const isHovered = this.hoverPort && this.hoverPort.node.id === n.id && Math.abs(this.hoverPort.localX - rx) < 10 && Math.abs(this.hoverPort.localY - rowY) < 10;
              ctx.beginPath();
              ctx.arc(rx, rowY, isHovered ? 7 : 5, 0, Math.PI * 2);
              ctx.fillStyle = isHovered ? '#ffffff' : pColor;
              ctx.fill();
              ctx.strokeStyle = isHovered ? '#38bdf8' : 'rgba(0,0,0,0.6)';
              ctx.lineWidth = isHovered ? 2.5 : 1;
              ctx.stroke();

              // Port Halo if hovered
              if (isHovered) {
                ctx.beginPath();
                ctx.arc(rx, rowY, 11, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(56,189,248,0.6)';
                ctx.lineWidth = 1.5;
                ctx.stroke();
              }

              ctx.fillStyle = pColor + 'bb';
              ctx.font = `7px "JetBrains Mono", monospace`;
              ctx.textAlign = 'right';
              ctx.fillText('OUT', rx - 7, rowY + 2.5);
            }
          }

          portY += pCount * this.NODE_PORT_H;
        });
      } else {
        // Fallback generic ports
        ctx.fillStyle = n.color;
        ctx.beginPath(); ctx.arc(lx, 0, 5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(lx + nw, 0, 5, 0, Math.PI * 2); ctx.fill();
      }

      // RESIZE HANDLE (Right edge local)
      if (isSel || this.editMode === 'resize') {
        const rhx = lx + nw;
        ctx.fillStyle = isSel ? '#f59e0b' : 'rgba(255,255,255,0.2)';
        ctx.fillRect(rhx - 3, -12, 6, 24);
      }

      ctx.restore();
    });

    // ── LIVE CABLE BEING PULLED BY USER (IN REAL-TIME) ──
    if (this.isPullingCable && this.cableStartNode) {
      const startPos = this.cableStartPort ? this.cableStartPort.worldPos : this.localToWorld(this.cableStartNode, this.cableStartNode.w / 2, 0);
      const endPos = this.cableCurrentPos;
      const cpx = (startPos.x + endPos.wx) / 2;

      ctx.save();
      // Glowing live cable
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(startPos.x, startPos.y);
      ctx.bezierCurveTo(cpx, startPos.y, cpx, endPos.wy, endPos.wx, endPos.wy);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([8, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;

      // Terminal handle circle on mouse cursor
      ctx.beginPath();
      ctx.arc(endPos.wx, endPos.wy, 7, 0, Math.PI * 2);
      ctx.fillStyle = this.hoverTargetNode ? '#4ade80' : '#38bdf8';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Tooltip pill following mouse
      ctx.fillStyle = 'rgba(10,15,26,0.95)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(endPos.wx + 12, endPos.wy - 14, 150, 26, 6);
      else ctx.rect(endPos.wx + 12, endPos.wy - 14, 150, 26);
      ctx.fill();
      ctx.strokeStyle = this.hoverTargetNode ? '#4ade80' : 'rgba(56,189,248,0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = this.hoverTargetNode ? '#4ade80' : '#f8fafc';
      ctx.font = `bold 10px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(
        this.hoverTargetNode ? `Lepas ke ${this.hoverTargetNode.label.substring(0, 14)}` : 'Lepas pada alat tujuan',
        endPos.wx + 18,
        endPos.wy + 3
      );
      ctx.restore();
    }

    ctx.restore();
  },

  // ── 12. CANVAS CONTROLS & HELPERS ──────────────────────────────────────────
  setMode(m) {
    this.editMode = m;
    this.clickToConnectSourceNode = null;
    const tb = document.getElementById('live-edit-toolbar');
    if (tb) {
      tb.querySelectorAll('.edit-tool-btn').forEach(b => b.classList.remove('active', 'active-cyan', 'active-danger'));
      const btns = tb.querySelectorAll('.edit-tool-btn');
      if (m === 'select'     && btns[0]) btns[0].classList.add('active');
      if (m === 'cable'      && btns[1]) btns[1].classList.add('active-cyan');
      if (m === 'disconnect' && btns[2]) btns[2].classList.add('active-danger');
      if (m === 'pan'        && btns[3]) btns[3].classList.add('active-cyan');
      if (m === 'resize'     && btns[4]) btns[4].classList.add('active');
    }
    const cv = document.getElementById('live-canvas');
    if (cv) cv.className = `stitch-canvas${m === 'resize' ? ' mode-resize' : m === 'pan' ? '' : m === 'cable' ? ' mode-cable' : m === 'disconnect' ? ' mode-disconnect' : ' mode-select'}`;
    const hud = document.querySelector('#live-workspace .stitch-hud-bar span');
    if (hud) {
      hud.textContent = m === 'select' ? '✦ SELECT & GESER' :
                        m === 'cable'  ? '✦ TARIK KABEL: Tarik lingkaran port atau klik 2 alat' :
                        m === 'disconnect' ? '✦ GUNTING KABEL: Klik kabel mana saja di kanvas untuk memutusnya' :
                        m === 'pan'    ? '✦ PAN KANVAS' : '✦ RESIZE LEBAR NODE →';
    }
  },

  clearCanvas() {
    if (!confirm('Kosongkan semua alat dari kanvas?')) return;
    this.recordHistory('Reset Kanvas');
    this.nodes = [];
    this.connections = [];
    this.selectedNodeId = null;
    this.selectedConnectionIndex = null;
    this.hoverConnectionIndex = -1;
    Toast.show('Kanvas dibersihkan', 'cyan');
    const cv = document.getElementById('live-canvas');
    if (cv) this.draw(cv);
    this.updatePatchingTable();
  },

  clearConnections() {
    if (!this.connections.length) return;
    this.recordHistory('Bersihkan Semua Sambungan');
    this.connections = [];
    this.selectedConnectionIndex = null;
    this.hoverConnectionIndex = -1;
    Toast.show('Semua kabel telah diputus', 'info');
    const cv = document.getElementById('live-canvas');
    if (cv) this.draw(cv);
    this.updatePatchingTable();
  },

  deleteSelected() {
    if (!this.selectedNodeId) {
      Toast.show('Pilih alat terlebih dahulu untuk dihapus', 'warning');
      return;
    }
    const id = this.selectedNodeId;
    const node = this.nodes.find(n => n.id === id);
    this.recordHistory(`Hapus Alat ${node?.label || ''}`);
    this.nodes = this.nodes.filter(n => n.id !== id);
    this.connections = this.connections.filter(([a, b]) => a !== id && b !== id);
    this.selectedNodeId = this.nodes[0]?.id || null;
    this.selectedConnectionIndex = null;
    Toast.show('Alat dihapus dari kanvas', 'danger');
    const cv = document.getElementById('live-canvas');
    if (cv) this.draw(cv);
    this.updatePatchingTable();
  },

  zoom(delta) {
    this.canvasZoom = Math.max(0.2, Math.min(3.0, this.canvasZoom + delta));
    const ind = document.getElementById('live-zoom-ind');
    if (ind) ind.innerText = `${Math.round(this.canvasZoom * 100)}%`;
    const cv = document.getElementById('live-canvas');
    if (cv) this.draw(cv);
  },

  resetView() {
    this.canvasZoom = 0.9;
    this.panOffsetX = 0;
    this.panOffsetY = 0;
    const ind = document.getElementById('live-zoom-ind');
    if (ind) ind.innerText = '90%';
    const cv = document.getElementById('live-canvas');
    if (cv) this.draw(cv);
  },

  // ── 13. FULL DEVICE LIBRARY TAB ───────────────────────────────────────────
  renderDeviceLibrary() {
    const categories = [
      { key: 'Camera', icon: '📷', color: '#f59e0b', label: 'Kamera & Visual' },
      { key: 'Audio', icon: '🎙️', color: '#4ade80', label: 'Audio & Mixer' },
      { key: 'Capture/Switcher', icon: '🎛️', color: '#38bdf8', label: 'Capture & Switcher' },
      { key: 'Computing/Network', icon: '💻', color: '#a78bfa', label: 'Komputasi & LAN' },
      { key: 'Lighting', icon: '💡', color: '#facc15', label: 'Pencahayaan Studio' },
      { key: 'PC Component', icon: '🖥️', color: '#94a3b8', label: 'Komponen PC' },
    ];

    return `
      <div class="panel">
        <div class="panel-header" style="padding:12px 18px;">
          <span class="panel-title" style="display:flex; align-items:center; gap:8px;">
            <span class="material-symbols-outlined" style="color:var(--accent-cyan);">devices</span>
            Katalog Master Perlengkapan Produksi (5.906 Hardware)
          </span>
          <span class="badge badge-success" style="font-family:var(--font-mono); font-size:10px;">
            ${this.dbLoaded ? (this.deviceDB?.length || 0).toLocaleString() + ' DATA EXCEL' : 'LOADING...'}
          </span>
        </div>

        <div class="panel-body" style="padding:18px;">
          <!-- Search Bar -->
          <div style="display:flex; gap:10px; margin-bottom:16px; flex-wrap:wrap;">
            <input type="text" id="wp-lib-search" placeholder="Cari merk, model, atau ID alat..."
              style="flex:1; min-width:240px; padding:9px 14px; background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:8px; color:var(--text-primary); font-size:13px; font-family:var(--font-primary);"
              value="${this.libQuery}"
              oninput="LiveSetupView.libQuery=this.value; LiveSetupView.renderLibTable();">

            <select id="wp-lib-cat"
              style="padding:9px 14px; background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:8px; color:var(--text-primary); font-size:12px; font-family:var(--font-primary);"
              onchange="LiveSetupView.libCategory=this.value; LiveSetupView.renderLibTable();">
              <option value="all">Semua Kategori</option>
              ${categories.map(c => `<option value="${c.key}">${c.icon} ${c.label}</option>`).join('')}
            </select>
          </div>

          <!-- Category Statistic Cards -->
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:10px; margin-bottom:18px;">
            ${categories.map(c => {
              const count = this.dbLoaded ? (this.deviceDB?.filter(d => d.category === c.key).length || 0) : '—';
              return `
                <div style="background:var(--surface-ground); border:1px solid ${c.color}33; border-radius:9px; padding:12px; cursor:pointer; transition:all 0.2s;"
                  onclick="document.getElementById('wp-lib-cat').value='${c.key}'; LiveSetupView.libCategory='${c.key}'; LiveSetupView.renderLibTable();"
                  onmouseover="this.style.borderColor='${c.color}'; this.style.transform='translateY(-2px)';"
                  onmouseout="this.style.borderColor='${c.color}33'; this.style.transform='none';">
                  <div style="font-size:22px; margin-bottom:4px;">${c.icon}</div>
                  <div style="font-weight:700; font-size:11px; color:${c.color};">${c.label.toUpperCase()}</div>
                  <div style="font-family:var(--font-mono); font-size:19px; font-weight:900; color:var(--text-primary);">${count.toLocaleString ? count.toLocaleString() : count}</div>
                  <div style="font-size:10px; color:var(--text-muted);">perangkat</div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Device Table -->
          <div id="wp-lib-table" style="overflow-x:auto; max-height:480px; overflow-y:auto;">
            ${this.renderLibTableContent()}
          </div>
        </div>
      </div>
    `;
  },

  renderLibTable() {
    const el = document.getElementById('wp-lib-table');
    if (el) el.innerHTML = this.renderLibTableContent();
  },

  renderLibTableContent() {
    if (!this.dbLoaded || !this.deviceDB) {
      return '<div style="padding:32px; text-align:center; color:var(--text-muted);">Memuat database peralatan...</div>';
    }

    let data = this.deviceDB;
    if (this.libCategory !== 'all') data = data.filter(d => d.category === this.libCategory);
    const q = (this.libQuery || '').toLowerCase().trim();
    if (q) {
      data = data.filter(d =>
        (d.brand || '').toLowerCase().includes(q) ||
        (d.model || '').toLowerCase().includes(q) ||
        (d.id || '').toLowerCase().includes(q) ||
        (d.type || '').toLowerCase().includes(q)
      );
    }

    const page = data.slice(0, 100);

    return `
      <table class="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Kategori</th>
            <th>Brand</th>
            <th>Model</th>
            <th>Tipe</th>
            <th>Spesifikasi Port Fisik</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${page.map(d => {
            const ports = (d.ports || []).map(p => {
              const col = this.portTypeColor(p.type);
              const dir = p.dir === 'in' ? '↓' : p.dir === 'out' ? '↑' : '⇅';
              return `<span style="color:${col}; font-family:var(--font-mono); font-size:10px;" title="${p.label}">${p.count > 1 ? p.count + '×' : ''}${p.type}${dir}</span>`;
            }).join(' · ') || '<span style="color:var(--text-muted); font-size:10px;">Internal</span>';

            const catColor = {
              'Audio': '#4ade80', 'Camera': '#f59e0b', 'Capture/Switcher': '#38bdf8',
              'Computing/Network': '#a78bfa', 'Lighting': '#facc15', 'PC Component': '#94a3b8'
            }[d.category] || '#94a3b8';

            return `
              <tr>
                <td style="font-family:var(--font-mono); font-size:11px; color:var(--text-muted);">${d.id}</td>
                <td><span style="font-family:var(--font-mono); font-size:9.5px; color:${catColor}; font-weight:700;">${d.category}</span></td>
                <td style="font-weight:700; color:var(--text-primary);">${d.brand}</td>
                <td style="font-weight:600; color:var(--text-primary);">${d.model}</td>
                <td style="color:var(--text-secondary); font-size:11.5px;">${d.type || '—'}</td>
                <td>${ports}</td>
                <td>
                  <button class="btn btn-secondary btn-sm" style="padding:3px 8px; font-size:11px;"
                          onclick="LiveSetupView.addNodeFromDB('${d.id}'); LiveSetupView.setTab('canvas');">
                    + Ke Kanvas
                  </button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
      <div style="padding:10px; font-size:11px; color:var(--text-muted); text-align:center;">
        Menampilkan ${page.length} dari ${data.length.toLocaleString()} total hasil
      </div>
    `;
  },

  // ── 14. CABLE BOM TAB ──────────────────────────────────────────────────────
  renderBOM() {
    const cableSummary = {};
    this.connections.forEach(([a, b]) => {
      const na = this.nodes.find(n => n.id === a);
      const nb = this.nodes.find(n => n.id === b);
      if (!na || !nb) return;

      const aHasSDI = (na.ports || []).some(p => p.type === 'SDI');
      const bHasSDI = (nb.ports || []).some(p => p.type === 'SDI');
      const aHasXLR = (na.ports || []).some(p => p.type === 'XLR');
      const bHasXLR = (nb.ports || []).some(p => p.type === 'XLR');
      const aHasDMX = (na.ports || []).some(p => p.type === 'DMX');
      const bHasDMX = (nb.ports || []).some(p => p.type === 'DMX');
      const aHasETH = (na.ports || []).some(p => p.type === 'ETH');
      const bHasETH = (nb.ports || []).some(p => p.type === 'ETH');

      let cableType = 'Kabel High-Speed HDMI 2.1 (4K/60p)';
      let costPerUnit = 120000;

      if (aHasSDI && bHasSDI) {
        cableType = 'Kabel Coaxial 12G-SDI BNC Canare L-4.5CHD';
        costPerUnit = 250000;
      } else if (aHasXLR || bHasXLR) {
        cableType = 'Kabel Audio XLR Balanced Mogami 2534 (Neutrik)';
        costPerUnit = 180000;
      } else if (aHasDMX && bHasDMX) {
        cableType = 'Kabel DMX 5-Pin 120 Ohm Shielded';
        costPerUnit = 140000;
      } else if (aHasETH && bHasETH) {
        cableType = 'Kabel Cat6 EtherCON RJ45 (Dante/NDI)';
        costPerUnit = 150000;
      }

      if (!cableSummary[cableType]) {
        cableSummary[cableType] = { count: 0, cost: costPerUnit };
      }
      cableSummary[cableType].count++;
    });

    const bomItems = Object.entries(cableSummary).map(([type, d]) => ({
      type,
      count: d.count,
      length: (d.count * 10) + ' Meter',
      cost: d.count * d.cost
    }));

    const total = bomItems.reduce((a, b) => a + b.cost, 0);

    return `
      <div class="panel">
        <div class="panel-header" style="padding:12px 18px;">
          <span class="panel-title" style="display:flex; align-items:center; gap:8px;">
            <span class="material-symbols-outlined" style="color:var(--accent-cyan);">receipt_long</span>
            Katalog Bill of Materials (BOM) & Kebutuhan Kabel Produksi
          </span>
          <span class="badge badge-amber" style="font-family:var(--font-mono); font-size:11px;">
            EST. TOTAL: Rp ${total.toLocaleString('id-ID')}
          </span>
        </div>

        <div class="panel-body" style="padding:18px;">
          ${bomItems.length === 0 ? `
            <div style="padding:48px 20px; text-align:center; color:var(--text-muted);">
              <span class="material-symbols-outlined" style="font-size:48px; color:var(--accent-cyan); opacity:0.3; display:block; margin-bottom:12px;">cable</span>
              <div style="font-weight:700; font-size:14px; color:var(--text-primary); margin-bottom:4px;">Belum Ada Jalur Kabel yang Terhubung</div>
              <div style="font-size:12px; margin-bottom:16px;">Buka kanvas dan sambungkan alat-alat dengan kabel untuk melihat kalkulasi otomatis BOM.</div>
              <button class="btn btn-primary btn-sm" onclick="LiveSetupView.loadTemplate('broadcast_3cam')">
                Muat Template Skema Broadcast
              </button>
            </div>
          ` : `
            <div style="overflow-x:auto;">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Tipe Kabel / Spesifikasi Konektor</th>
                    <th>Jumlah Jalur</th>
                    <th>Estimasi Panjang</th>
                    <th>Estimasi Biaya (IDR)</th>
                  </tr>
                </thead>
                <tbody>
                  ${bomItems.map(c => `
                    <tr>
                      <td style="font-weight:700; color:var(--text-primary);">${c.type}</td>
                      <td style="font-family:var(--font-mono);">${c.count} Jalur</td>
                      <td style="font-family:var(--font-mono);">${c.length}</td>
                      <td style="font-family:var(--font-mono); font-weight:700; color:#f59e0b;">
                        Rp ${c.cost.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>

            <div style="padding:16px 18px; border-top:1px solid var(--surface-border); display:flex; justify-content:space-between; align-items:center; margin-top:16px; background:rgba(0,0,0,0.2); border-radius:8px;">
              <span style="font-size:12px; color:var(--text-secondary);">
                *Estimasi panjang dihitung 10 meter per tarikan kabel panggung standar dengan konektor Neutrik profesional.
              </span>
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-family:var(--font-mono); font-size:13px; color:var(--text-muted);">Total Anggaran:</span>
                <span style="font-family:var(--font-mono); font-weight:900; font-size:18px; color:#f59e0b;">
                  Rp ${total.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          `}
        </div>
      </div>
    `;
  }
};
