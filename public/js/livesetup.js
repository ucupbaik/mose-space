// View: 2. Live Setup (Wire Pro) – Signal Node Graph
// STITCH CANVAS: Drag-n-Drop, Resize Node, Hapus Node, Pan, Zoom
// MENU / HUD selalu 100% – hanya canvas yang di-zoom
// DATABASE: Master_Database_Perlengkapan_Produksi_Full.xlsx (5914 devices)
window.LiveSetupView = {
  activeTab: 'canvas',
  canvasZoom: 0.9,
  panOffsetX: 0, panOffsetY: 0,
  isPanning: false,
  lastMouseX: 0, lastMouseY: 0,

  // Edit state
  editMode: 'select',       // 'select' | 'pan' | 'resize' | 'connect'
  draggedNode: null,
  selectedNodeId: null,
  isResizingNode: false,
  resizeNode: null,
  resizeStartW: 0,
  resizeStartX: 0,

  // Device Database (loaded from JSON)
  deviceDB: null,
  dbLoaded: false,
  dbLoadError: false,

  // Search state
  searchQuery: '',
  searchCategory: 'all',
  searchResults: [],
  showSearchPanel: false,

  routes: [],
  cablesBOM: [],

  // Each node: x,y = world center, w = width (resizable), h = height (dynamic)
  nodes: [],
  connections: [],

  // Node height fixed base
  NODE_BASE_H: 32,
  NODE_PORT_H: 20,

  // ── DATABASE LOADER ────────────────────────────────────────────────────────
  async loadDB() {
    if (this.dbLoaded) return;
    try {
      const resp = await fetch('/js/wirepro_db.json');
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      this.deviceDB = await resp.json();
      this.dbLoaded = true;
      const el = document.getElementById('wp-db-status');
      if (el) {
        el.textContent = this.deviceDB.length.toLocaleString() + ' DEVICES LOADED';
        el.style.color = 'var(--sync-emerald)';
      }
    } catch(e) {
      this.dbLoadError = true;
      console.error('Wire Pro DB load error:', e);
      const el = document.getElementById('wp-db-status');
      if (el) { el.textContent = 'DB LOAD ERROR'; el.style.color = 'var(--alert-red)'; }
    }
  },

  // ── PORT HELPER ────────────────────────────────────────────────────────────
  getNodeHeight(node) {
    const ports = node.ports || [];
    if (!ports.length) return this.NODE_BASE_H + 20;
    const portRows = ports.reduce((sum, p) => sum + (p.count || 1), 0);
    return Math.max(60, this.NODE_BASE_H + portRows * this.NODE_PORT_H + 16);
  },

  portTypeColor(ptype) {
    const map = {
      HDMI: '#38bdf8', SDI: '#f59e0b', XLR: '#4ade80', USB: '#a78bfa',
      ETH: '#34d399', JACK: '#fb923c', DP: '#60a5fa', TB: '#e879f9',
      DMX: '#facc15', POWER: '#f87171', OTHER: '#94a3b8'
    };
    return map[ptype] || map.OTHER;
  },

  // ── SEARCH ─────────────────────────────────────────────────────────────────
  doSearch() {
    if (!this.deviceDB) return;
    const q = this.searchQuery.toLowerCase().trim();
    const cat = this.searchCategory;

    let results = this.deviceDB;
    if (cat !== 'all') results = results.filter(d => d.category === cat);
    if (q) results = results.filter(d =>
      (d.brand || '').toLowerCase().includes(q) ||
      (d.model || '').toLowerCase().includes(q) ||
      (d.type || '').toLowerCase().includes(q) ||
      (d.id || '').toLowerCase().includes(q)
    );
    this.searchResults = results.slice(0, 50); // max 50 results
    this.renderSearchResults();
  },

  renderSearchResults() {
    const el = document.getElementById('wp-search-results');
    if (!el) return;
    if (!this.searchResults.length) {
      el.innerHTML = '<div style="color:var(--text-muted);font-size:12px;padding:12px;text-align:center;">Tidak ada hasil</div>';
      return;
    }
    el.innerHTML = this.searchResults.map(d => {
      const ports = (d.ports || []);
      const portSummary = ports.map(p => {
        const dir = p.direction === 'in' ? '↓' : p.direction === 'out' ? '↑' : '⇅';
        const col = this.portTypeColor(p.type);
        return `<span style="color:${col};font-size:10px;" title="${p.label}">${p.count > 1 ? p.count + 'x' : ''}${p.type}${dir}</span>`;
      }).join(' ');

      const catColor = {
        'Audio': '#4ade80', 'Camera': '#f59e0b', 'Capture/Switcher': '#38bdf8',
        'Computing/Network': '#a78bfa', 'Lighting': '#facc15', 'PC Component': '#94a3b8'
      }[d.category] || '#94a3b8';

      return `
        <div class="wp-result-item" onclick="LiveSetupView.addNodeFromDB('${d.id}')"
          style="padding:10px 12px;border-bottom:1px solid var(--surface-border);cursor:pointer;transition:background 0.15s;"
          onmouseover="this.style.background='rgba(56,189,248,0.08)'" onmouseout="this.style.background=''">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
            <span style="font-family:var(--font-mono);font-size:9px;color:${catColor};background:${catColor}22;padding:1px 5px;border-radius:3px;">${d.category.toUpperCase()}</span>
            <span style="font-size:9px;font-family:var(--font-mono);color:var(--text-muted);">${d.id}</span>
          </div>
          <div style="font-weight:700;font-size:12px;color:var(--text-primary);">${d.brand} ${d.model}</div>
          ${d.type ? `<div style="font-size:10px;color:var(--text-secondary);margin-bottom:4px;">${d.type}</div>` : ''}
          <div style="display:flex;flex-wrap:wrap;gap:4px;">${portSummary || '<span style="color:var(--text-muted);font-size:10px;">No ports</span>'}</div>
        </div>
      `;
    }).join('');
  },

  addNodeFromDB(deviceId) {
    if (!this.deviceDB) return;
    const device = this.deviceDB.find(d => d.id === deviceId);
    if (!device) return;

    const offset = this.nodes.length * 60;
    const nodeType = device.category === 'Camera' ? 'source' :
                     device.category === 'Audio' ? 'source' :
                     device.category === 'Lighting' ? 'source' :
                     device.category === 'Capture/Switcher' ? 'hub' : 'hub';

    const colorMap = {
      'Camera': '#f59e0b', 'Audio': '#4ade80', 'Capture/Switcher': '#38bdf8',
      'Computing/Network': '#a855f7', 'Lighting': '#facc15', 'PC Component': '#94a3b8', 'Lighting': '#fbbf24'
    };

    const id = 'dev_' + deviceId + '_' + Date.now();
    const newNode = {
      id,
      label: (device.brand + ' ' + device.model).substring(0, 22),
      sub: device.type || device.category,
      type: nodeType,
      color: colorMap[device.category] || '#64748b',
      x: (Math.random() - 0.5) * 400,
      y: (Math.random() - 0.5) * 300,
      w: 160,
      ports: device.ports || [],
      deviceId: device.id,
      deviceData: device,
    };

    this.nodes.push(newNode);
    this.selectedNodeId = id;

    // Animate the node in
    Toast.show(`✓ ${device.brand} ${device.model} ditambahkan ke canvas`, 'cyan');

    const cv = document.getElementById('live-canvas');
    if (cv) this.draw(cv);

    // Auto-close search panel after adding
    // this.showSearchPanel = false;
  },

  // ── RENDER ─────────────────────────────────────────────────────────────────
  render() {
    // Trigger DB load on first render
    setTimeout(() => this.loadDB(), 100);

    return `
      <div class="container" style="padding-top:16px;">
        <div class="page-header" style="margin-bottom:16px; align-items:flex-start; gap:12px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <div class="brand-badge-logo" style="width:32px;height:32px;font-size:12px;background:linear-gradient(135deg,var(--accent-cyan),#0284c7);">WP</div>
            <div>
              <h1 class="page-title" style="font-size:18px;">MOSE STUDIO // WIRE PRO v5.0 – LIVE SIGNAL ROUTING</h1>
              <div class="page-subtitle">NODE GRAPH · DEVICE DATABASE · DYNAMIC PORTS · DRAG-RESIZE-DELETE</div>
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-left:auto;align-items:center;">
            <span id="wp-db-status" style="font-family:var(--font-mono);font-size:10px;color:var(--text-muted);">LOADING DB...</span>
            <button class="btn ${this.activeTab==='canvas'?'btn-primary':'btn-secondary'} btn-sm" onclick="LiveSetupView.setTab('canvas')">
              <span class="material-symbols-outlined" style="font-size:14px;">hub</span> Signal Canvas
            </button>
            <button class="btn ${this.activeTab==='devices'?'btn-primary':'btn-secondary'} btn-sm" onclick="LiveSetupView.setTab('devices')">
              <span class="material-symbols-outlined" style="font-size:14px;">devices</span> Device Library
            </button>
            <button class="btn ${this.activeTab==='bom'?'btn-primary':'btn-secondary'} btn-sm" onclick="LiveSetupView.setTab('bom')">
              <span class="material-symbols-outlined" style="font-size:14px;">receipt_long</span> Cable BOM
            </button>
          </div>
        </div>
        ${this.renderTabContent()}
      </div>
    `;
  },

  setTab(t) { this.activeTab = t; App.render(); },

  renderTabContent() {
    if (this.activeTab === 'canvas') return this.renderSignalCanvas();
    if (this.activeTab === 'devices') return this.renderDeviceLibrary();
    if (this.activeTab === 'bom')    return this.renderBOM();
  },

  // ── STITCH CANVAS ──────────────────────────────────────────────────────────
  renderSignalCanvas() {
    setTimeout(() => this.initCanvas(), 40);
    return `
      <div style="display:flex;gap:14px;">

        <!-- LEFT: Device Search Panel -->
        <div style="width:280px;flex-shrink:0;">
          <div class="panel" style="height:520px;display:flex;flex-direction:column;">
            <div class="panel-header" style="padding:10px 12px;">
              <span class="panel-title" style="font-size:12px;">
                <span class="material-symbols-outlined" style="font-size:14px;color:var(--accent-cyan);">search</span>
                Tambah Device dari Library
              </span>
            </div>
            <div style="padding:10px;border-bottom:1px solid var(--surface-border);">
              <input type="text" id="wp-search-input" placeholder="Cari brand, model, tipe..."
                style="width:100%;padding:7px 10px;background:var(--surface-ground);border:1px solid var(--surface-border);border-radius:7px;color:var(--text-primary);font-size:12px;font-family:var(--font-primary);box-sizing:border-box;"
                oninput="LiveSetupView.searchQuery=this.value;LiveSetupView.doSearch();"
                onkeydown="if(event.key==='Enter'){LiveSetupView.doSearch();}">
              <select id="wp-search-cat" style="width:100%;margin-top:6px;padding:6px 8px;background:var(--surface-ground);border:1px solid var(--surface-border);border-radius:7px;color:var(--text-primary);font-size:11px;font-family:var(--font-primary);"
                onchange="LiveSetupView.searchCategory=this.value;LiveSetupView.doSearch();">
                <option value="all">Semua Kategori</option>
                <option value="Camera">📷 Camera</option>
                <option value="Audio">🎙️ Audio</option>
                <option value="Capture/Switcher">🎛️ Capture / Switcher</option>
                <option value="Computing/Network">💻 Computing / Network</option>
                <option value="Lighting">💡 Lighting</option>
                <option value="PC Component">🖥️ PC Component</option>
              </select>
            </div>
            <div id="wp-search-results" style="flex:1;overflow-y:auto;">
              <div style="color:var(--text-muted);font-size:11px;padding:16px;text-align:center;">
                <span class="material-symbols-outlined" style="font-size:28px;display:block;margin-bottom:8px;color:var(--accent-cyan);opacity:0.5;">search</span>
                Ketik nama device untuk mencari<br>dari ${this.dbLoaded ? (this.deviceDB?.length || 0).toLocaleString() : '5.914'} peralatan produksi
              </div>
            </div>
          </div>
        </div>

        <!-- RIGHT: Canvas -->
        <div style="flex:1;min-width:0;">
          <div class="panel" style="overflow:hidden;margin-bottom:0;">
            <div class="panel-header" style="padding:11px 16px;">
              <span class="panel-title">
                <span class="material-symbols-outlined" style="color:var(--accent-cyan);">account_tree</span>
                Live Signal Interconnect Node Graph
              </span>
              <div style="display:flex;gap:8px;align-items:center;">
                <span class="badge badge-success">${this.nodes.length} NODES · ${this.connections.length} SIGNALS</span>
                <button class="btn btn-secondary btn-sm" onclick="LiveSetupView.clearCanvas()" title="Reset canvas">
                  <span class="material-symbols-outlined" style="font-size:13px;">restart_alt</span>
                </button>
              </div>
            </div>

            <!-- STITCH WORKSPACE -->
            <div class="stitch-workspace" id="live-workspace" style="height:456px;">

              <!-- HUD Top-Left -->
              <div class="stitch-hud-bar">
                <span style="font-family:var(--font-mono);font-size:10px;color:var(--text-secondary);">
                  ${this.editMode==='select'?'✦ SELECT / DRAG':''}
                  ${this.editMode==='pan'?'✦ PAN CANVAS':''}
                  ${this.editMode==='resize'?'✦ RESIZE NODE →':''}
                </span>
                <span style="font-family:var(--font-mono);font-size:10px;color:var(--accent-cyan);">Drag=Move · Scroll=Zoom · Click=Select</span>
              </div>

              <!-- HUD Bottom-Right: Zoom -->
              <div class="stitch-hud-zoom">
                <span style="font-family:var(--font-mono);font-size:10px;color:var(--text-muted);">ZOOM:</span>
                <button type="button" class="hud-btn" onclick="LiveSetupView.zoom(-0.15)">
                  <span class="material-symbols-outlined" style="font-size:13px;">remove</span>
                </button>
                <span id="live-zoom-ind" style="font-family:var(--font-mono);font-weight:700;color:var(--accent-cyan);min-width:36px;text-align:center;font-size:12px;">${Math.round(this.canvasZoom*100)}%</span>
                <button type="button" class="hud-btn" onclick="LiveSetupView.zoom(0.15)">
                  <span class="material-symbols-outlined" style="font-size:13px;">add</span>
                </button>
                <button type="button" class="hud-btn" onclick="LiveSetupView.resetView()">Fit</button>
              </div>

              <!-- HUD Bottom-Left: Legend -->
              <div class="stitch-hud-legend">
                <span style="color:#38bdf8;">■ HDMI</span>
                <span style="color:#f59e0b;">■ SDI</span>
                <span style="color:#4ade80;">■ XLR</span>
                <span style="color:#a78bfa;">■ USB</span>
                <span style="color:#facc15;">■ DMX</span>
              </div>

              <!-- LEFT EDIT TOOLBAR (Zoom-Immune) -->
              <div class="stitch-edit-toolbar" id="live-edit-toolbar">
                <button type="button" class="edit-tool-btn ${this.editMode==='select'?'active':''}"
                        onclick="LiveSetupView.setMode('select')" title="Select & Drag Node (Pindahkan)">
                  <span class="material-symbols-outlined" style="font-size:17px;">near_me</span>
                </button>
                <button type="button" class="edit-tool-btn ${this.editMode==='pan'?'active-cyan':''}"
                        onclick="LiveSetupView.setMode('pan')" title="Pan Canvas">
                  <span class="material-symbols-outlined" style="font-size:17px;">pan_tool</span>
                </button>
                <button type="button" class="edit-tool-btn ${this.editMode==='resize'?'active':''}"
                        onclick="LiveSetupView.setMode('resize')" title="Resize Node Width (Tarik Tepi Kanan)">
                  <span class="material-symbols-outlined" style="font-size:17px;">open_in_full</span>
                </button>
                <div class="edit-tool-btn-sep"></div>
                <button type="button" class="edit-tool-btn danger"
                        onclick="LiveSetupView.deleteSelected()" title="Hapus Node Terpilih (Delete)">
                  <span class="material-symbols-outlined" style="font-size:17px;">delete</span>
                </button>
              </div>

              <canvas id="live-canvas" class="stitch-canvas ${this.editMode==='resize'?'mode-resize':this.editMode==='pan'?'':'mode-select'}" width="900" height="520"></canvas>
            </div>
          </div>
        </div>
      </div>

      <!-- Connections / Routes Panel -->
      ${this.connections.length > 0 ? `
      <div class="panel" style="margin-top:14px;">
        <div class="panel-header" style="padding:11px 16px;">
          <span class="panel-title"><span class="material-symbols-outlined">alt_route</span> Active Signal Routes</span>
          <button class="btn btn-secondary btn-sm" onclick="LiveSetupView.clearConnections()">
            <span class="material-symbols-outlined" style="font-size:13px;">clear_all</span> Clear Routes
          </button>
        </div>
        <div style="overflow-x:auto;">
          <table class="data-table">
            <thead><tr><th>From</th><th>To</th><th>Signal</th></tr></thead>
            <tbody>
              ${this.connections.map(([a,b]) => {
                const na = this.nodes.find(n => n.id===a);
                const nb = this.nodes.find(n => n.id===b);
                return `<tr>
                  <td style="color:var(--text-primary);font-weight:600;">${na?.label || a}</td>
                  <td style="color:var(--text-secondary);">${nb?.label || b}</td>
                  <td style="font-family:var(--font-mono);font-size:11px;color:var(--accent-cyan);">AUTO</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>` : ''}
    `;
  },

  // ── DEVICE LIBRARY ─────────────────────────────────────────────────────────
  renderDeviceLibrary() {
    const categories = [
      { key: 'Camera', icon: '📷', color: '#f59e0b' },
      { key: 'Audio', icon: '🎙️', color: '#4ade80' },
      { key: 'Capture/Switcher', icon: '🎛️', color: '#38bdf8' },
      { key: 'Computing/Network', icon: '💻', color: '#a78bfa' },
      { key: 'Lighting', icon: '💡', color: '#facc15' },
      { key: 'PC Component', icon: '🖥️', color: '#94a3b8' },
    ];

    return `
      <div class="panel">
        <div class="panel-header" style="padding:11px 16px;">
          <span class="panel-title">
            <span class="material-symbols-outlined" style="color:var(--accent-cyan);">devices</span>
            Device Library – Master Database Perlengkapan Produksi
          </span>
          <span id="wp-db-status" class="badge badge-success" style="font-family:var(--font-mono);font-size:10px;">
            ${this.dbLoaded ? (this.deviceDB?.length || 0).toLocaleString() + ' DEVICES' : 'LOADING...'}
          </span>
        </div>
        <div class="panel-body" style="padding:16px;">

          <!-- Search bar -->
          <div style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap;">
            <input type="text" id="wp-lib-search" placeholder="Cari device (brand, model, ID)..."
              style="flex:1;min-width:200px;padding:8px 12px;background:var(--surface-ground);border:1px solid var(--surface-border);border-radius:8px;color:var(--text-primary);font-size:13px;font-family:var(--font-primary);"
              oninput="LiveSetupView.libQuery=this.value;LiveSetupView.renderLibTable();">
            <select id="wp-lib-cat" style="padding:8px 12px;background:var(--surface-ground);border:1px solid var(--surface-border);border-radius:8px;color:var(--text-primary);font-size:12px;font-family:var(--font-primary);"
              onchange="LiveSetupView.libCategory=this.value;LiveSetupView.renderLibTable();">
              <option value="all">Semua Kategori</option>
              ${categories.map(c => `<option value="${c.key}">${c.icon} ${c.key}</option>`).join('')}
            </select>
          </div>

          <!-- Category Stats -->
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;margin-bottom:16px;">
            ${categories.map(c => {
              const count = this.dbLoaded ? (this.deviceDB?.filter(d=>d.category===c.key).length || 0) : '—';
              return `
                <div style="background:var(--surface-ground);border:1px solid ${c.color}33;border-radius:9px;padding:12px;cursor:pointer;transition:all 0.2s;"
                  onclick="document.getElementById('wp-lib-cat').value='${c.key}';LiveSetupView.libCategory='${c.key}';LiveSetupView.renderLibTable();"
                  onmouseover="this.style.borderColor='${c.color}'" onmouseout="this.style.borderColor='${c.color}33'">
                  <div style="font-size:20px;margin-bottom:4px;">${c.icon}</div>
                  <div style="font-weight:700;font-size:11px;color:${c.color};">${c.key.toUpperCase()}</div>
                  <div style="font-family:var(--font-mono);font-size:18px;font-weight:900;color:var(--text-primary);">${count.toLocaleString ? count.toLocaleString() : count}</div>
                  <div style="font-size:10px;color:var(--text-muted);">devices</div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Device Table -->
          <div id="wp-lib-table" style="overflow-x:auto;max-height:400px;overflow-y:auto;">
            ${this.renderLibTableContent()}
          </div>
        </div>
      </div>
    `;
  },

  libQuery: '',
  libCategory: 'all',
  libPage: 0,
  LIB_PAGE_SIZE: 50,

  renderLibTable() {
    const el = document.getElementById('wp-lib-table');
    if (el) el.innerHTML = this.renderLibTableContent();
  },

  renderLibTableContent() {
    if (!this.dbLoaded || !this.deviceDB) {
      return '<div style="padding:24px;text-align:center;color:var(--text-muted);">Memuat database...</div>';
    }

    let data = this.deviceDB;
    if (this.libCategory !== 'all') data = data.filter(d => d.category === this.libCategory);
    const q = (this.libQuery || '').toLowerCase().trim();
    if (q) data = data.filter(d =>
      (d.brand||'').toLowerCase().includes(q) ||
      (d.model||'').toLowerCase().includes(q) ||
      (d.id||'').toLowerCase().includes(q) ||
      (d.type||'').toLowerCase().includes(q)
    );

    const total = data.length;
    data = data.slice(0, 200); // limit display

    if (!data.length) return '<div style="padding:24px;text-align:center;color:var(--text-muted);">Tidak ada hasil</div>';

    return `
      <div style="font-size:11px;color:var(--text-muted);margin-bottom:8px;">Menampilkan ${data.length} dari ${total.toLocaleString()} device${total > data.length ? ' (scroll untuk muat lebih)' : ''}</div>
      <table class="data-table" style="font-size:12px;">
        <thead>
          <tr>
            <th>ID</th><th>Brand</th><th>Model</th><th>Kategori</th><th>Tipe</th><th>Ports</th><th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${data.map(d => {
            const ports = d.ports || [];
            const portBadges = ports.map(p => {
              const col = this.portTypeColor(p.type);
              const dir = p.direction === 'in' ? '↓' : p.direction === 'out' ? '↑' : '⇅';
              return `<span title="${p.label}" style="background:${col}22;color:${col};border:1px solid ${col}44;font-size:9px;font-family:var(--font-mono);padding:1px 4px;border-radius:3px;margin:1px;">${p.count>1?p.count+'×':''}${p.type}${dir}</span>`;
            }).join('');

            const catColor = {
              'Audio': '#4ade80', 'Camera': '#f59e0b', 'Capture/Switcher': '#38bdf8',
              'Computing/Network': '#a78bfa', 'Lighting': '#facc15', 'PC Component': '#94a3b8'
            }[d.category] || '#94a3b8';

            return `
              <tr>
                <td><span class="badge badge-planning" style="font-size:10px;">${d.id}</span></td>
                <td style="font-weight:600;color:var(--text-primary);">${d.brand}</td>
                <td style="color:var(--text-secondary);">${d.model}</td>
                <td><span style="color:${catColor};font-size:10px;font-weight:600;">${d.category}</span></td>
                <td style="font-size:11px;color:var(--text-muted);">${d.type || '—'}</td>
                <td style="max-width:200px;">${portBadges || '<span style="color:var(--text-muted);font-size:10px;">—</span>'}</td>
                <td>
                  <button class="btn btn-secondary btn-sm" onclick="LiveSetupView.addNodeFromDB('${d.id}');LiveSetupView.setTab('canvas');" style="font-size:10px;padding:3px 8px;">
                    <span class="material-symbols-outlined" style="font-size:11px;">add_circle</span> Add to Canvas
                  </button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  },

  // ── SET EDIT MODE ──────────────────────────────────────────────────────────
  setMode(m) {
    this.editMode = m;
    const tb = document.getElementById('live-edit-toolbar');
    if (tb) {
      tb.querySelectorAll('.edit-tool-btn').forEach(b => b.classList.remove('active','active-cyan'));
      const btns = tb.querySelectorAll('.edit-tool-btn');
      if (m==='select' && btns[0]) btns[0].classList.add('active');
      if (m==='pan'    && btns[1]) btns[1].classList.add('active-cyan');
      if (m==='resize' && btns[2]) btns[2].classList.add('active');
    }
    const cv = document.getElementById('live-canvas');
    if (cv) cv.className = `stitch-canvas${m==='resize'?' mode-resize':m==='pan'?'':' mode-select'}`;
    const hud = document.querySelector('#live-workspace .stitch-hud-bar span');
    if (hud) {
      hud.textContent = m==='select'?'✦ SELECT / DRAG':m==='pan'?'✦ PAN CANVAS':'✦ RESIZE NODE →';
    }
  },

  clearCanvas() {
    if (!confirm('Hapus semua node dari canvas?')) return;
    this.nodes = [];
    this.connections = [];
    this.selectedNodeId = null;
    Toast.show('Canvas dibersihkan', 'cyan');
    App.render();
  },

  clearConnections() {
    this.connections = [];
    const cv = document.getElementById('live-canvas');
    if (cv) this.draw(cv);
    App.render();
  },

  // ── CANVAS INIT & EVENTS ────────────────────────────────────────────────────
  initCanvas() {
    const canvas = document.getElementById('live-canvas');
    if (!canvas) return;
    const ws = document.getElementById('live-workspace');
    if (ws) { canvas.width = ws.clientWidth; canvas.height = ws.clientHeight; }

    // World coords helper
    const world = (e) => {
      const r = canvas.getBoundingClientRect();
      return {
        wx: (e.clientX - r.left - canvas.width/2 - this.panOffsetX) / this.canvasZoom,
        wy: (e.clientY - r.top  - canvas.height/2 - this.panOffsetY) / this.canvasZoom
      };
    };

    // Hit-test node body
    const nodeAt = (e) => {
      const {wx,wy} = world(e);
      return this.nodes.find(n => {
        const hw = n.w/2, hh = this.getNodeHeight(n)/2;
        return wx >= n.x-hw && wx <= n.x+hw && wy >= n.y-hh && wy <= n.y+hh;
      });
    };

    // Hit-test resize handle
    const resizeHandleAt = (e) => {
      if (this.editMode !== 'resize') return null;
      const {wx,wy} = world(e);
      return this.nodes.find(n => {
        const rx = n.x + n.w/2;
        const hy = this.getNodeHeight(n)/2;
        return Math.abs(wx - rx) < 14 && Math.abs(wy - n.y) < hy;
      });
    };

    canvas.onmousedown = (e) => {
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;

      if (e.button === 2) { this.isPanning = true; return; }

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
        if (n) { this.selectedNodeId = n.id; this.draw(canvas); return; }
        this.isPanning = true;
        return;
      }

      // Select mode
      const n = nodeAt(e);
      if (n) {
        this.draggedNode = n;
        this.selectedNodeId = n.id;
        this.draw(canvas);
      } else {
        this.isPanning = true;
      }
    };

    window.onmousemove = (e) => {
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;

      if (this.isResizingNode && this.resizeNode) {
        const totalDx = (e.clientX - this.resizeStartX) / this.canvasZoom;
        this.resizeNode.w = Math.max(100, Math.min(400, this.resizeStartW + totalDx));
        this.draw(canvas);
      } else if (this.draggedNode) {
        this.draggedNode.x += dx / this.canvasZoom;
        this.draggedNode.y += dy / this.canvasZoom;
        this.draw(canvas);
      } else if (this.isPanning) {
        this.panOffsetX += dx;
        this.panOffsetY += dy;
        this.draw(canvas);
      }

      if (this.editMode === 'resize' && !this.isResizingNode && !this.draggedNode) {
        const rh = resizeHandleAt(e);
        canvas.style.cursor = rh ? 'ew-resize' : 'default';
      }
    };

    window.onmouseup = () => {
      this.isPanning = false;
      this.draggedNode = null;
      this.isResizingNode = false;
      this.resizeNode = null;
    };

    canvas.onwheel = (e) => { e.preventDefault(); this.zoom(e.deltaY > 0 ? -0.1 : 0.1); };
    canvas.oncontextmenu = (e) => e.preventDefault();

    // Keyboard: Delete key
    document.removeEventListener('keydown', this._keyHandler);
    this._keyHandler = (e) => {
      if ((e.key==='Delete'||e.key==='Backspace') &&
          document.activeElement.tagName !== 'INPUT' &&
          document.activeElement.tagName !== 'TEXTAREA') {
        this.deleteSelected();
      }
    };
    document.addEventListener('keydown', this._keyHandler);

    this.draw(canvas);
  },

  // ── DRAW ───────────────────────────────────────────────────────────────────
  draw(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const cx = w/2 + this.panOffsetX;
    const cy = h/2 + this.panOffsetY;
    const s = this.canvasZoom;

    // Background
    ctx.fillStyle = '#030609';
    ctx.fillRect(0, 0, w, h);

    // Dot grid
    const gs = Math.max(20, 36 * s);
    ctx.fillStyle = 'rgba(56,189,248,0.11)';
    for (let x = cx%gs; x < w; x += gs)
      for (let y = cy%gs; y < h; y += gs)
        ctx.fillRect(x, y, 1.5, 1.5);

    // Empty state hint
    if (this.nodes.length === 0) {
      ctx.save();
      ctx.translate(w/2, h/2);
      ctx.fillStyle = 'rgba(56,189,248,0.15)';
      ctx.font = `bold 14px "Space Grotesk",sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('← Cari device di panel kiri dan klik untuk menambahkan ke canvas', 0, 0);
      ctx.fillStyle = 'rgba(56,189,248,0.08)';
      ctx.font = `11px "JetBrains Mono",monospace`;
      ctx.fillText('Wire Pro v5.0 – Dynamic Port Node Graph', 0, 24);
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // Draw bezier connections
    this.connections.forEach(([fromId, toId]) => {
      const from = this.nodes.find(n => n.id===fromId);
      const to   = this.nodes.find(n => n.id===toId);
      if (!from || !to) return;
      const isSel = this.selectedNodeId===fromId || this.selectedNodeId===toId;

      const x1 = from.x + from.w/2;
      const x2 = to.x   - to.w/2;
      const cpx = (x1 + x2) / 2;

      ctx.beginPath();
      ctx.moveTo(x1, from.y);
      ctx.bezierCurveTo(cpx, from.y, cpx, to.y, x2, to.y);
      ctx.strokeStyle = isSel ? 'rgba(245,158,11,0.9)' : 'rgba(56,189,248,0.3)';
      ctx.lineWidth = isSel ? 2.5 : 1.5;
      ctx.setLineDash(isSel ? [] : [5,4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrow tip
      ctx.beginPath();
      ctx.moveTo(x2, to.y);
      ctx.lineTo(x2-10, to.y-5);
      ctx.lineTo(x2-10, to.y+5);
      ctx.closePath();
      ctx.fillStyle = isSel ? '#f59e0b' : '#38bdf8';
      ctx.fill();
    });

    // Draw nodes
    this.nodes.forEach(n => {
      const nw = n.w;
      const nh = this.getNodeHeight(n);
      const nx = n.x - nw/2;
      const ny = n.y - nh/2;
      const isSel = n.id === this.selectedNodeId;
      const ports = n.ports || [];

      // Shadow glow
      if (isSel) {
        ctx.shadowColor = n.color;
        ctx.shadowBlur  = 18 * s;
      }

      // Body
      ctx.fillStyle = isSel ? 'rgba(245,158,11,0.13)' : 'rgba(14,18,28,0.97)';
      ctx.strokeStyle = isSel ? '#f59e0b' : n.color + '55';
      ctx.lineWidth = isSel ? 2 : 1.5;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(nx, ny, nw, nh, 8);
      else ctx.rect(nx, ny, nw, nh);
      ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;

      // Left color accent bar
      ctx.fillStyle = n.color;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(nx, ny+5, 4, nh-10, 2);
      else ctx.rect(nx, ny+5, 4, nh-10);
      ctx.fill();

      // Status dot
      ctx.beginPath();
      ctx.arc(nx+14, ny+13, 3.5, 0, Math.PI*2);
      ctx.fillStyle = n.color;
      ctx.fill();

      // Label
      ctx.fillStyle = '#f0f4ff';
      ctx.font = `bold 10.5px "Space Grotesk",sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(n.label, n.x, ny + 16, nw - 18);

      // Sub label
      ctx.fillStyle = '#7892b0';
      ctx.font = `9px "JetBrains Mono",monospace`;
      ctx.fillText(n.sub, n.x, ny + 28, nw - 18);

      // ── DYNAMIC PORT DOTS ──
      if (ports.length > 0) {
        let portY = ny + 38;
        ports.forEach(p => {
          const pCount = p.count || 1;
          const pColor = this.portTypeColor(p.type);
          const isIn  = p.direction === 'in' || p.direction === 'io';
          const isOut = p.direction === 'out' || p.direction === 'io';

          for (let pi = 0; pi < pCount; pi++) {
            const rowY = portY + pi * this.NODE_PORT_H;

            // Port row background (subtle)
            ctx.fillStyle = 'rgba(255,255,255,0.03)';
            ctx.fillRect(nx + 8, rowY - 7, nw - 16, 14);

            // Port label
            ctx.fillStyle = pColor;
            ctx.font = `bold 8.5px "JetBrains Mono",monospace`;
            ctx.textAlign = 'center';
            const portLabel = pCount > 1 ? `${p.type} ${pi+1}` : p.type;
            ctx.fillText(portLabel, n.x, rowY + 2, nw - 32);

            // Input port dot (left side)
            if (isIn) {
              ctx.beginPath();
              ctx.arc(nx, rowY, 5, 0, Math.PI*2);
              ctx.fillStyle = pColor;
              ctx.fill();
              ctx.strokeStyle = 'rgba(0,0,0,0.5)';
              ctx.lineWidth = 1;
              ctx.stroke();
              // IN label
              ctx.fillStyle = pColor + 'aa';
              ctx.font = `7px "JetBrains Mono",monospace`;
              ctx.textAlign = 'left';
              ctx.fillText('IN', nx + 6, rowY + 2.5);
            }

            // Output port dot (right side)
            if (isOut) {
              ctx.beginPath();
              ctx.arc(nx + nw, rowY, 5, 0, Math.PI*2);
              ctx.fillStyle = pColor;
              ctx.fill();
              ctx.strokeStyle = 'rgba(0,0,0,0.5)';
              ctx.lineWidth = 1;
              ctx.stroke();
              // OUT label
              ctx.fillStyle = pColor + 'aa';
              ctx.font = `7px "JetBrains Mono",monospace`;
              ctx.textAlign = 'right';
              ctx.fillText('OUT', nx + nw - 6, rowY + 2.5);
            }
          }

          portY += pCount * this.NODE_PORT_H;
        });
      } else {
        // Default single port dots for nodes without port data
        ctx.fillStyle = n.color;
        ctx.beginPath(); ctx.arc(nx, n.y, 5, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(nx+nw, n.y, 5, 0, Math.PI*2); ctx.fill();
      }

      ctx.textAlign = 'center';

      // RESIZE HANDLE
      if (isSel || this.editMode==='resize') {
        const rhx = nx + nw;
        const rhy = n.y;
        ctx.fillStyle = isSel ? 'rgba(245,158,11,0.25)' : 'rgba(255,255,255,0.1)';
        ctx.strokeStyle = isSel ? '#f59e0b' : 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 1;
        if (ctx.roundRect) ctx.roundRect(rhx - 4, rhy - 14, 10, 28, 3);
        else ctx.rect(rhx - 4, rhy - 14, 10, 28);
        ctx.fill(); ctx.stroke();
      }
    });

    ctx.textAlign = 'start';
    ctx.restore();
  },

  // ── NODE ACTIONS ────────────────────────────────────────────────────────────
  deleteSelected() {
    if (!this.selectedNodeId) { Toast.show('Pilih node terlebih dahulu', 'warning'); return; }
    if (this.nodes.length <= 1) { Toast.show('Minimal harus ada 1 node', 'warning'); return; }
    const id = this.selectedNodeId;
    this.nodes = this.nodes.filter(n => n.id !== id);
    this.connections = this.connections.filter(([a,b]) => a!==id && b!==id);
    this.selectedNodeId = this.nodes[0]?.id || null;
    Toast.show(`Node dihapus dari canvas`, 'danger');
    const cv = document.getElementById('live-canvas');
    if (cv) this.draw(cv);
    App.render();
  },

  zoom(delta) {
    this.canvasZoom = Math.max(0.2, Math.min(3.0, this.canvasZoom + delta));
    const ind = document.getElementById('live-zoom-ind');
    if (ind) ind.innerText = `${Math.round(this.canvasZoom * 100)}%`;
    const cv = document.getElementById('live-canvas');
    if (cv) this.draw(cv);
  },

  resetView() {
    this.canvasZoom = 0.9; this.panOffsetX = 0; this.panOffsetY = 0;
    const ind = document.getElementById('live-zoom-ind');
    if (ind) ind.innerText = '90%';
    const cv = document.getElementById('live-canvas');
    if (cv) this.draw(cv);
  },

  // ── CABLE BOM ───────────────────────────────────────────────────────────────
  renderBOM() {
    // Auto-generate BOM from canvas connections
    const cableSummary = {};
    this.connections.forEach(([a,b]) => {
      const na = this.nodes.find(n=>n.id===a);
      const nb = this.nodes.find(n=>n.id===b);
      if (!na || !nb) return;
      // Simple rule: if both have SDI → SDI cable; if XLR → XLR; else HDMI
      const aHasSDI = (na.ports||[]).some(p=>p.type==='SDI');
      const bHasSDI = (nb.ports||[]).some(p=>p.type==='SDI');
      const aHasXLR = (na.ports||[]).some(p=>p.type==='XLR');
      const bHasXLR = (nb.ports||[]).some(p=>p.type==='XLR');

      let cableType = 'HDMI';
      if (aHasSDI && bHasSDI) cableType = '12G-SDI Coaxial';
      else if (aHasXLR || bHasXLR) cableType = 'XLR Balanced';

      cableSummary[cableType] = (cableSummary[cableType] || 0) + 1;
    });

    const bomItems = Object.entries(cableSummary).map(([type, count]) => ({
      type,
      count,
      length: count * 10 + ' m',
      cost: count * 50,
    }));

    const total = bomItems.reduce((a,b) => a+b.cost, 0);

    return `
      <div class="panel">
        <div class="panel-header">
          <span class="panel-title"><span class="material-symbols-outlined">receipt_long</span> Cable Cut-Sheet BOM</span>
          <span class="badge badge-amber">TOTAL: $${total.toLocaleString()}</span>
        </div>
        ${bomItems.length === 0 ? `
          <div style="padding:40px;text-align:center;color:var(--text-muted);">
            <span class="material-symbols-outlined" style="font-size:40px;display:block;margin-bottom:12px;opacity:0.3;">cable</span>
            Tambahkan device ke canvas dan buat koneksi untuk generate Cable BOM
          </div>
        ` : `
        <div style="overflow-x:auto;">
          <table class="data-table">
            <thead><tr><th>Tipe Kabel</th><th>Qty Koneksi</th><th>Est. Panjang</th><th>Est. Biaya (USD)</th></tr></thead>
            <tbody>
              ${bomItems.map(c=>`
                <tr>
                  <td style="color:var(--text-primary);font-weight:600;">${c.type}</td>
                  <td style="font-family:var(--font-mono);">${c.count}</td>
                  <td style="font-family:var(--font-mono);">${c.length}</td>
                  <td style="color:var(--primary-amber);font-family:var(--font-mono);font-weight:700;">$${c.cost}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div style="padding:14px 18px;border-top:1px solid var(--surface-border);display:flex;justify-content:flex-end;gap:12px;">
          <span style="font-family:var(--font-mono);font-size:12px;color:var(--text-secondary);">Total Budget Kabel:</span>
          <span style="font-family:var(--font-mono);font-weight:700;font-size:16px;color:var(--primary-amber);">$${total.toLocaleString()}</span>
        </div>
        `}
      </div>
    `;
  },
};
