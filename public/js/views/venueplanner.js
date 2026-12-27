// View: 7. Venue Planner (RIG-CAD // Venue Ops v4.2 Pro)
// Upgraded with 3D Arena Simulation and Stitch Infinite Canvas (Menu remains fixed, Canvas only zooms)

window.VenuePlannerView = {
  activeTab: 'dashboard',
  projects: [], // '3d_arena', 'blueprint', 'elevation', 'rigging'
  canvasZoom: 1.0,
  panOffsetX: 0,
  panOffsetY: 0,
  isOrbiting: false,
  isPanning: false,
  lastMouseX: 0,
  lastMouseY: 0,

  orbit: {
    yaw: 40,
    pitch: 25,
    distance: 720
  },

  venueSpec: {
    name: 'Jakarta Convention Center - Main Plenary Hall',
    dimensions: '60m x 40m x 12m Height',
    seatingCapacity: '3,500 Attendees',
    powerSupply: '3-Phase 380V / 250A Camlock Generator'
  },
  riggingAudit: {
    trussLength: '48 Meter Total (Eurotruss FD34 Quad)',
    fixtureWeightKg: 1450,
    cableWeightKg: 27,
    trussSelfWeightKg: 480,
    totalSuspendedLoadKg: 1957,
    motorHoists: 8,
    totalHoistCapacityKg: 8000,
    safetyFactor: 4.08,
    auditStatus: 'PASSED (CERTIFIED SAFE)'
  },

  async loadProjects() {
    try {
      const res = await API.get('/api/projects');
      if (res && res.projects) {
        this.projects = res.projects;
        if (this.activeTab === 'dashboard') {
          App.render();
        }
      }
    } catch(e) {}
  },

  openProject(projId, tab = '3d_arena') {
    const p = (this.projects || []).find(x => x.id === projId);
    if (p) {
      AppState.currentProject = p;
      try {
        let pData = typeof p.data === 'string' ? JSON.parse(p.data || '{}') : (p.data || {});
        if (pData.venueplanner && pData.venueplanner.venueSpec) {
          this.venueSpec = pData.venueplanner.venueSpec;
          if (pData.venueplanner.riggingAudit) this.riggingAudit = pData.venueplanner.riggingAudit;
        }
      } catch(e) {}
      Toast.show(`Memuat desain venue RIG-CAD: ${p.title || p.name}`, 'cyan');
    }
    this.activeTab = tab;
    App.render();
  },

  loadTemplate(key) {
    if (key === 'plenary_hall') {
      this.venueSpec = {
        name: 'Jakarta Convention Center - Main Plenary Hall',
        dimensions: '60m x 40m x 12m Height',
        seatingCapacity: '3,500 Attendees',
        powerSupply: '3-Phase 380V / 250A Camlock Generator'
      };
      this.riggingAudit = {
        trussLength: '48 Meter Total (Eurotruss FD34 Quad)',
        fixtureWeightKg: 1450,
        cableWeightKg: 27,
        trussSelfWeightKg: 480,
        totalSuspendedLoadKg: 1957,
        motorHoists: 8,
        totalHoistCapacityKg: 8000,
        safetyFactor: 4.08,
        auditStatus: 'PASSED (CERTIFIED SAFE)'
      };
    } else if (key === 'outdoor_festival') {
      this.venueSpec = {
        name: 'Gelora Bung Karno - Plaza Parkir Timur Ground',
        dimensions: '120m x 80m Open Ground Arena',
        seatingCapacity: '15,000 Festival Attendees',
        powerSupply: '2x 500kVA Synchronized Silent Generators'
      };
      this.riggingAudit = {
        trussLength: '96 Meter Heavy-Duty Grid (Eurotruss HD44)',
        fixtureWeightKg: 4200,
        cableWeightKg: 120,
        trussSelfWeightKg: 1680,
        totalSuspendedLoadKg: 6000,
        motorHoists: 16,
        totalHoistCapacityKg: 16000,
        safetyFactor: 2.67,
        auditStatus: 'PASSED (CERTIFIED SAFE)'
      };
    } else if (key === 'ballroom_gala') {
      this.venueSpec = {
        name: 'Hotel Mulia Senayan - Grand Ballroom',
        dimensions: '45m x 30m x 7.5m Ceiling Height',
        seatingCapacity: '1,200 Gala Banquet Seating',
        powerSupply: 'Building Camlock 150A + 100kVA Backup'
      };
      this.riggingAudit = {
        trussLength: '36 Meter Ground Support Goalpost Truss',
        fixtureWeightKg: 850,
        cableWeightKg: 18,
        trussSelfWeightKg: 360,
        totalSuspendedLoadKg: 1228,
        motorHoists: 6,
        totalHoistCapacityKg: 6000,
        safetyFactor: 4.88,
        auditStatus: 'PASSED (CERTIFIED SAFE)'
      };
    }
    Toast.show('Template RIG-CAD Venue berhasil dimuat!', 'success');
    this.activeTab = '3d_arena';
    App.render();
  },

  renderDashboard() {
    const projects = this.projects && this.projects.length > 0
      ? this.projects
      : (AppState.currentProject ? [AppState.currentProject] : []);

    return `
      <!-- METRIC CARDS -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:14px; margin-bottom:20px;">
        <div class="panel" style="padding:16px; display:flex; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(59,130,246,0.08), rgba(15,23,42,0.6)); border-color:rgba(59,130,246,0.25);">
          <div style="width:44px; height:44px; border-radius:10px; background:rgba(59,130,246,0.15); display:flex; align-items:center; justify-content:center; color:#3b82f6;">
            <span class="material-symbols-outlined" style="font-size:24px;">architecture</span>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Total Proyek Venue &amp; CAD</div>
            <div style="font-size:24px; font-weight:900; color:var(--text-primary); font-family:var(--font-mono);">${projects.length}</div>
            <div style="font-size:10.5px; color:var(--text-muted);">Denah Venue &amp; Rigging Terdaftar</div>
          </div>
        </div>

        <div class="panel" style="padding:16px; display:flex; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(74,222,128,0.08), rgba(15,23,42,0.6)); border-color:rgba(74,222,128,0.25);">
          <div style="width:44px; height:44px; border-radius:10px; background:rgba(74,222,128,0.15); display:flex; align-items:center; justify-content:center; color:#4ade80;">
            <span class="material-symbols-outlined" style="font-size:24px;">verified_user</span>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Safety Factor Rigging</div>
            <div style="font-size:24px; font-weight:900; color:#4ade80; font-family:var(--font-mono);">${this.riggingAudit?.safetyFactor || '4.08'}x</div>
            <div style="font-size:10.5px; color:var(--text-muted);">${this.riggingAudit?.auditStatus || 'PASSED SAFE'}</div>
          </div>
        </div>

        <div class="panel" style="padding:16px; display:flex; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(245,158,11,0.08), rgba(15,23,42,0.6)); border-color:rgba(245,158,11,0.25);">
          <div style="width:44px; height:44px; border-radius:10px; background:rgba(245,158,11,0.15); display:flex; align-items:center; justify-content:center; color:var(--primary-amber);">
            <span class="material-symbols-outlined" style="font-size:24px;">balance</span>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Beban Suspensi Rigging</div>
            <div style="font-size:24px; font-weight:900; color:var(--primary-amber); font-family:var(--font-mono);">${this.riggingAudit?.totalSuspendedLoadKg || 1957} KG</div>
            <div style="font-size:10.5px; color:var(--text-muted);">${this.riggingAudit?.motorHoists || 8} Motor Hoist Aktif</div>
          </div>
        </div>

        <div class="panel" style="padding:16px; display:flex; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(56,189,248,0.08), rgba(15,23,42,0.6)); border-color:rgba(56,189,248,0.25);">
          <div style="width:44px; height:44px; border-radius:10px; background:rgba(56,189,248,0.15); display:flex; align-items:center; justify-content:center; color:var(--accent-cyan);">
            <span class="material-symbols-outlined" style="font-size:24px;">view_in_ar</span>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Eurotruss Grid</div>
            <div style="font-size:24px; font-weight:900; color:var(--text-primary); font-family:var(--font-mono);">${this.riggingAudit?.trussLength?.split(' ')[0] || '48'} METER</div>
            <div style="font-size:10.5px; color:var(--text-muted);">Eurotruss FD34 Quad Truss</div>
          </div>
        </div>
      </div>

      <!-- MAIN ACTION BAR & STARTER TEMPLATES -->
      <div class="panel" style="margin-bottom:20px; padding:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
          <div>
            <h2 style="font-size:15px; margin:0 0 4px 0; color:var(--text-primary); display:flex; align-items:center; gap:8px;">
              <span class="material-symbols-outlined" style="color:#3b82f6; font-size:18px;">corporate_fare</span>
              Mulai Desain Venue &amp; Structural Rigging
            </h2>
            <div style="font-size:12px; color:var(--text-muted);">Pilih template arsitektur arena siap pakai atau kelola denah venue pada projek terdaftar</div>
          </div>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-primary" onclick="ProjectsView.openCreateModal()">
              <span class="material-symbols-outlined">add</span> + Buat Projek Baru
            </button>
            <button class="btn btn-secondary" onclick="VenuePlannerView.setTab('3d_arena')">
              <span class="material-symbols-outlined">view_in_ar</span> Buka 3D Arena Studio
            </button>
          </div>
        </div>

        <!-- TEMPLATE CARDS -->
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:12px;">
          <div class="panel" onclick="VenuePlannerView.loadTemplate('plenary_hall')"
               style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:10px; padding:14px; cursor:pointer; transition:all 0.2s;"
               onmouseover="this.style.borderColor='#3b82f6'; this.style.transform='translateY(-2px)';"
               onmouseout="this.style.borderColor='var(--surface-border)'; this.style.transform='none';">
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
              <span style="font-size:20px;">🏛️</span>
              <span style="font-weight:700; font-size:13px; color:var(--text-primary);">Main Plenary Hall (3,500 Pax)</span>
              <span class="badge badge-cyan" style="font-size:9px; margin-left:auto;">CONVENTION</span>
            </div>
            <div style="font-size:11.5px; color:var(--text-muted); line-height:1.4; margin-bottom:10px;">
              60m x 40m x 12m &bull; Eurotruss FD34 Quad &bull; 8 Hoists Load Safety 4.08x.
            </div>
            <div style="font-family:var(--font-mono); font-size:10px; color:#3b82f6; display:flex; align-items:center; gap:4px;">
              <span class="material-symbols-outlined" style="font-size:13px;">play_arrow</span> Terapkan Template →
            </div>
          </div>

          <div class="panel" onclick="VenuePlannerView.loadTemplate('outdoor_festival')"
               style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:10px; padding:14px; cursor:pointer; transition:all 0.2s;"
               onmouseover="this.style.borderColor='var(--primary-amber)'; this.style.transform='translateY(-2px)';"
               onmouseout="this.style.borderColor='var(--surface-border)'; this.style.transform='none';">
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
              <span style="font-size:20px;">🎪</span>
              <span style="font-weight:700; font-size:13px; color:var(--text-primary);">Outdoor Festival Ground (15,000 Pax)</span>
              <span class="badge badge-amber" style="font-size:9px; margin-left:auto;">FESTIVAL</span>
            </div>
            <div style="font-size:11.5px; color:var(--text-muted); line-height:1.4; margin-bottom:10px;">
              120m x 80m Open Ground &bull; 96m HD44 Truss &bull; 16 Hoists (16 Ton Heavy Load).
            </div>
            <div style="font-family:var(--font-mono); font-size:10px; color:var(--primary-amber); display:flex; align-items:center; gap:4px;">
              <span class="material-symbols-outlined" style="font-size:13px;">play_arrow</span> Terapkan Template →
            </div>
          </div>

          <div class="panel" onclick="VenuePlannerView.loadTemplate('ballroom_gala')"
               style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:10px; padding:14px; cursor:pointer; transition:all 0.2s;"
               onmouseover="this.style.borderColor='#4ade80'; this.style.transform='translateY(-2px)';"
               onmouseout="this.style.borderColor='var(--surface-border)'; this.style.transform='none';">
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
              <span style="font-size:20px;">🏨</span>
              <span style="font-weight:700; font-size:13px; color:var(--text-primary);">Hotel Grand Ballroom (1,200 Pax)</span>
              <span class="badge badge-success" style="font-size:9px; margin-left:auto;">BALLROOM</span>
            </div>
            <div style="font-size:11.5px; color:var(--text-muted); line-height:1.4; margin-bottom:10px;">
              45m x 30m x 7.5m &bull; Ground Support Goalpost Truss &bull; Gala Banquet Layout.
            </div>
            <div style="font-family:var(--font-mono); font-size:10px; color:#4ade80; display:flex; align-items:center; gap:4px;">
              <span class="material-symbols-outlined" style="font-size:13px;">play_arrow</span> Terapkan Template →
            </div>
          </div>
        </div>
      </div>

      <!-- SAVED VENUE PROJECTS LIST -->
      <div class="panel">
        <div class="panel-header" style="padding:12px 18px; display:flex; justify-content:space-between; align-items:center;">
          <span class="panel-title" style="display:flex; align-items:center; gap:8px;">
            <span class="material-symbols-outlined" style="color:#3b82f6;">domain</span>
            Daftar Projek Venue &amp; CAD Terdaftar (${projects.length})
          </span>
          <button class="btn btn-primary btn-sm" onclick="ProjectsView.openCreateModal()">
            <span class="material-symbols-outlined">add</span> + Tambah Projek
          </button>
        </div>

        <div style="padding:16px;">
          ${projects.length === 0 ? `
            <div style="padding:36px 20px; text-align:center; color:var(--text-muted); border:1px dashed var(--surface-border); border-radius:10px;">
              <span class="material-symbols-outlined" style="font-size:42px; color:#3b82f6; opacity:0.4; display:block; margin-bottom:10px;">location_off</span>
              <div style="font-weight:700; font-size:14px; color:var(--text-primary); margin-bottom:4px;">Belum Ada Projek Venue Terdaftar</div>
              <p style="font-size:12px; margin-bottom:16px;">Buat projek baru untuk mulai merancang tata ruang arena 3D &amp; CAD.</p>
              <button class="btn btn-primary btn-sm" onclick="ProjectsView.openCreateModal()">
                + Buat Projek Baru
              </button>
            </div>
          ` : `
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(320px, 1fr)); gap:14px;">
              ${projects.map(p => `
                <div class="panel" style="background:var(--surface-ground); border:1px solid var(--surface-border); padding:16px; display:flex; flex-direction:column; justify-content:space-between; gap:12px;">
                  <div>
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:6px;">
                      <span style="font-weight:700; font-size:14px; color:var(--text-primary);">${p.title || p.name}</span>
                      <span class="badge ${p.status === 'live' ? 'badge-live' : 'badge-secondary'}" style="font-size:9.5px;">
                        ${(p.status || 'planning').toUpperCase()}
                      </span>
                    </div>
                    <div style="font-size:11.5px; color:var(--text-secondary); line-height:1.5;">
                      <div>📍 <b>Venue:</b> ${p.venue || this.venueSpec?.name || 'Grand Ballroom'}</div>
                      <div>🏢 <b>Klien:</b> ${p.client_name || p.client || 'Apex Media'}</div>
                    </div>
                    <div style="display:flex; gap:10px; margin-top:8px; font-family:var(--font-mono); font-size:11px; color:#3b82f6;">
                      <span>📐 ${this.venueSpec?.dimensions || '60m x 40m'}</span>
                      <span style="color:var(--text-muted);">&bull; Rigging Certified Safe</span>
                    </div>
                  </div>

                  <div style="display:flex; gap:8px; border-top:1px solid var(--surface-border); padding-top:10px;">
                    <button class="btn btn-primary btn-sm" style="flex:1;" onclick="VenuePlannerView.openProject('${p.id}', '3d_arena')">
                      <span class="material-symbols-outlined" style="font-size:14px;">view_in_ar</span> Buka Desain Venue (3D/CAD)
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="VenuePlannerView.openProject('${p.id}', 'rigging')" title="Rigging Load Report">
                      <span class="material-symbols-outlined" style="font-size:14px;">balance</span> Audit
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

  render() {
    if (!this.projects || this.projects.length === 0) {
      setTimeout(() => this.loadProjects(), 50);
    }
    return `
      <div class="container" style="padding-top:20px;">
        <!-- Page Header (compact, tab buttons in-line with title) -->
        <div class="page-header" style="margin-bottom:20px; align-items:flex-start; gap:14px;">
          <div style="display:flex; align-items:center; gap:14px;">
            <div class="brand-badge-logo" style="width:36px; height:36px; font-size:14px; background:linear-gradient(135deg, var(--accent-cyan), #0284c7);">RC</div>
            <div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <h1 class="page-title" style="font-size:20px;">RIG-CAD // VENUE OPS v4.2 PRO</h1>
                <span class="badge badge-cyan">3D SPATIAL &amp; STITCH ENGINE</span>
              </div>
              <div class="page-subtitle">PRECISION 3D ARCHITECTURAL CAD &bull; TRUSS RIGGING LOAD CHECK</div>
            </div>
          </div>
          <!-- Tab switcher -->
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-left:auto;">
            <button class="btn ${this.activeTab === 'dashboard' ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="VenuePlannerView.setTab('dashboard')">
              <span class="material-symbols-outlined" style="font-size:15px;">dashboard</span> Dashboard
            </button>
            <button class="btn ${this.activeTab === '3d_arena' ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="VenuePlannerView.setTab('3d_arena')">
              <span class="material-symbols-outlined" style="font-size:15px;">view_in_ar</span> 3D Arena
            </button>
            <button class="btn ${this.activeTab === 'blueprint' ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="VenuePlannerView.setTab('blueprint')">
              <span class="material-symbols-outlined" style="font-size:15px;">architecture</span> 2D Blueprint
            </button>
            <button class="btn ${this.activeTab === 'elevation' ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="VenuePlannerView.setTab('elevation')">
              <span class="material-symbols-outlined" style="font-size:15px;">height</span> Elevation Z
            </button>
            <button class="btn ${this.activeTab === 'rigging' ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="VenuePlannerView.setTab('rigging')">
              <span class="material-symbols-outlined" style="font-size:15px;">balance</span> Rigging Report
            </button>
            <button class="btn btn-secondary btn-sm" onclick="Toast.show('Mengekspor CAD Drawing DXF & PDF...', 'success')">
              <span class="material-symbols-outlined" style="font-size:15px;">download</span> Ekspor CAD
            </button>
          </div>
        </div>

        ${this.renderTabContent()}
      </div>
    `;
  },


  setTab(tab) {
    this.activeTab = tab;
    App.render();
  },

  renderTabContent() {
    if (this.activeTab === 'dashboard') return this.renderDashboard();
    if (this.activeTab === '3d_arena') return this.render3DArena();
    if (this.activeTab === 'blueprint') return this.renderBlueprint();
    if (this.activeTab === 'elevation') return this.renderElevation();
    if (this.activeTab === 'rigging') return this.renderRiggingReport();
  },

  // 1. 3D Arena & Rigging CAD Simulation
  render3DArena() {
    setTimeout(() => this.init3DArenaCanvas(), 40);

    return `
      <div style="display:grid; grid-template-columns: 1fr 340px; gap:24px; align-items:start;">
        <div class="panel" style="display:flex; flex-direction:column; overflow:hidden; margin-bottom:0;">
          <div class="panel-header" style="padding:16px 22px;">
            <div style="display:flex; align-items:center; gap:10px;">
              <span class="panel-title">
                <span class="material-symbols-outlined" style="color:var(--accent-cyan);">view_in_ar</span> 
                3D Venue Plenary Hall & Overhead Rigging Simulation
              </span>
              <span style="font-family:var(--font-mono); font-size:11px; color:var(--text-muted);">
                ORBIT: DRAG / ZOOM: WHEEL (MENU IMMUNE)
              </span>
            </div>
            <div style="display:flex; gap:6px;">
              <span class="badge badge-success">RIGGING SAFETY: 4.08x SAFE</span>
            </div>
          </div>

          <!-- Stitch Workspace for 3D Venue -->
          <div class="stitch-workspace" id="venue-3d-workspace">
            <!-- Pinned HUD View Controls -->
            <div class="stitch-hud-bar" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <button type="button" class="hud-btn ${this.orbit.preset==='iso'?'active':''}" onclick="VenuePlannerView.setPreset('iso')">Perspective 3D</button>
              <button type="button" class="hud-btn ${this.orbit.preset==='top'?'active':''}" onclick="VenuePlannerView.setPreset('top')">Top View (90°)</button>
              <button type="button" class="hud-btn ${this.orbit.preset==='front'?'active':''}" onclick="VenuePlannerView.setPreset('front')">Front Stage</button>

              <div style="display:flex; align-items:center; gap:4px; margin-left:6px; background:rgba(0,0,0,0.4); padding:2px 8px; border-radius:4px;">
                <span style="font-family:var(--font-mono); font-size:9px; color:var(--text-muted);">YAW:</span>
                <input type="range" min="0" max="360" value="${Math.round((this.orbit.yaw + 360) % 360)}" style="width:65px; accent-color:var(--primary-amber);"
                  oninput="VenuePlannerView.setYaw(this.value)">
                <span style="font-family:var(--font-mono); font-size:9px; color:var(--primary-amber); min-width:24px;">${Math.round((this.orbit.yaw + 360) % 360)}°</span>
              </div>

              <div style="display:flex; align-items:center; gap:4px; background:rgba(0,0,0,0.4); padding:2px 8px; border-radius:4px;">
                <span style="font-family:var(--font-mono); font-size:9px; color:var(--text-muted);">TILT:</span>
                <input type="range" min="-85" max="85" value="${Math.round(this.orbit.pitch)}" style="width:65px; accent-color:var(--accent-cyan);"
                  oninput="VenuePlannerView.setPitch(this.value)">
                <span style="font-family:var(--font-mono); font-size:9px; color:var(--accent-cyan); min-width:24px;">${Math.round(this.orbit.pitch)}°</span>
              </div>
            </div>

            <!-- Pinned Zoom Controls (Menus stay 100%, ONLY Canvas Zooms) -->
            <div class="stitch-hud-zoom">
              <span style="font-family:var(--font-mono); font-size:11px; color:var(--text-muted);">ZOOM:</span>
              <button type="button" class="hud-btn" onclick="VenuePlannerView.zoomCanvas(-0.15)">-</button>
              <span id="venue-zoom-ind" style="font-family:var(--font-mono); font-weight:700; color:var(--accent-cyan);">
                ${Math.round(this.canvasZoom * 100)}%
              </span>
              <button type="button" class="hud-btn" onclick="VenuePlannerView.zoomCanvas(0.15)">+</button>
              <button type="button" class="hud-btn" onclick="VenuePlannerView.resetZoom()">100%</button>
            </div>

            <div class="stitch-hud-legend">
              <span style="color:var(--primary-amber); font-weight:700;">■ TRUSS ARRAY (8.5m)</span>
              <span style="color:var(--sync-emerald); font-weight:700;">▲ 8x MOTOR HOISTS</span>
              <span style="color:var(--accent-cyan); font-weight:700;">■ STAGE ALPHA</span>
            </div>

            <canvas id="venue-3d-canvas" class="stitch-canvas" width="1050" height="580"></canvas>
          </div>
        </div>

        <!-- Venue Specifications Side Panel -->
        <div class="panel" style="margin-bottom:0;">
          <div class="panel-header">
            <span class="panel-title"><span class="material-symbols-outlined">info</span> Venue Metadata</span>
          </div>
          <div class="panel-body" style="display:flex; flex-direction:column; gap:16px; font-size:13px;">
            <div>
              <div style="font-size:10.5px; color:var(--text-muted); font-family:var(--font-mono); font-weight:700;">VENUE NAME:</div>
              <div style="font-weight:700; color:var(--text-primary); margin-top:3px;">${this.venueSpec.name}</div>
            </div>
            <div>
              <div style="font-size:10.5px; color:var(--text-muted); font-family:var(--font-mono); font-weight:700;">HALL DIMENSIONS:</div>
              <div style="color:var(--text-secondary); margin-top:2px;">${this.venueSpec.dimensions}</div>
            </div>
            <div>
              <div style="font-size:10.5px; color:var(--text-muted); font-family:var(--font-mono); font-weight:700;">POWER SPECIFICATION:</div>
              <div style="color:var(--sync-emerald); font-family:var(--font-mono); font-size:12px; margin-top:2px;">${this.venueSpec.powerSupply}</div>
            </div>
            <div style="padding-top:14px; border-top:1px solid var(--surface-border);">
              <div style="font-size:10.5px; color:var(--text-muted); font-family:var(--font-mono); font-weight:700;">RIGGING SAFETY FACTOR:</div>
              <div style="font-family:var(--font-mono); font-size:22px; font-weight:800; color:var(--sync-emerald); margin-top:4px;">
                ${this.riggingAudit.safetyFactor}x SAFE
              </div>
              <div style="font-size:11.5px; color:var(--text-secondary); margin-top:4px;">${this.riggingAudit.auditStatus}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  init3DArenaCanvas() {
    const canvas = document.getElementById('venue-3d-canvas');
    if (!canvas) return;
    const container = document.getElementById('venue-3d-workspace');
    if (container) {
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
    }

    canvas.onmousedown = (e) => {
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      if (e.button === 0) this.isOrbiting = true;
      else if (e.button === 2) this.isPanning = true;
    };

    window.onmousemove = (e) => {
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;

      if (this.isOrbiting) {
        this.orbit.yaw = (this.orbit.yaw + dx * 0.5) % 360;
        this.orbit.pitch = Math.max(-85, Math.min(85, this.orbit.pitch + dy * 0.4));
        this.draw3DArena();
      } else if (this.isPanning) {
        this.panOffsetX += dx;
        this.panOffsetY += dy;
        this.draw3DArena();
      }
    };

    window.onmouseup = () => {
      this.isOrbiting = false;
      this.isPanning = false;
    };

    canvas.onwheel = (e) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      this.zoomCanvas(delta);
    };

    canvas.oncontextmenu = (e) => e.preventDefault();
    this.draw3DArena();
  },

  zoomCanvas(delta) {
    this.orbit.distance = Math.max(300, Math.min(1500, this.orbit.distance - delta * 300));
    this.canvasZoom = Math.max(0.4, Math.min(2.5, this.canvasZoom + delta));
    const ind = document.getElementById('venue-zoom-ind');
    if (ind) ind.innerText = `${Math.round(this.canvasZoom * 100)}%`;
    this.draw3DArena();
  },

  resetZoom() {
    this.canvasZoom = 1.0;
    this.orbit.distance = 720;
    this.panOffsetX = 0;
    this.panOffsetY = 0;
    const ind = document.getElementById('venue-zoom-ind');
    if (ind) ind.innerText = '100%';
    this.draw3DArena();
  },

  setYaw(val) {
    this.orbit.yaw = parseFloat(val);
    this.draw3DArena();
  },

  setPitch(val) {
    this.orbit.pitch = parseFloat(val);
    this.draw3DArena();
  },

  setPreset(p) {
    this.orbit.preset = p;
    if (p === 'iso') {
      this.orbit.yaw = 40;
      this.orbit.pitch = 25;
      this.orbit.distance = 720;
    } else if (p === 'top') {
      this.orbit.yaw = 0;
      this.orbit.pitch = 88;
      this.orbit.distance = 800;
    } else if (p === 'front') {
      this.orbit.yaw = 0;
      this.orbit.pitch = 10;
      this.orbit.distance = 700;
    }
    this.draw3DArena();
  },

  draw3DArena() {
    const canvas = document.getElementById('venue-3d-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#030407';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2 + this.panOffsetX;
    const cy = h / 2 + 60 + this.panOffsetY;
    const fovScale = 520 * this.canvasZoom;

    const radYaw = (this.orbit.yaw * Math.PI) / 180;
    const radPitch = (this.orbit.pitch * Math.PI) / 180;
    const cosY = Math.cos(radYaw), sinY = Math.sin(radYaw);
    const cosP = Math.cos(radPitch), sinP = Math.sin(radPitch);

    const project3D = (xM, yM, zM) => {
      const x = xM * 24;
      const y = yM * 24;
      const z = zM * 24;

      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;

      const y1 = y * cosP - z1 * sinP;
      const z2 = y * sinP + z1 * cosP + this.orbit.distance;

      if (z2 <= 20) return null;
      const scale = fovScale / z2;
      return { x: cx + x1 * scale, y: cy - y1 * scale, scale };
    };

    // 1. Venue Boundaries (60m x 40m arena)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1;
    for (let x = -15; x <= 15; x += 3) {
      const p1 = project3D(x, 0, -12);
      const p2 = project3D(x, 0, 18);
      if (p1 && p2) {
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
    }
    for (let z = -12; z <= 18; z += 3) {
      const p1 = project3D(-15, 0, z);
      const p2 = project3D(15, 0, z);
      if (p1 && p2) {
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
    }

    // 2. 3D Stage Alpha (16m x 6m x 1.2m elevation)
    const st0 = project3D(-8, 1.2, -10);
    const st1 = project3D(8, 1.2, -10);
    const st2 = project3D(8, 1.2, -4);
    const st3 = project3D(-8, 1.2, -4);
    if (st0 && st1 && st2 && st3) {
      ctx.fillStyle = 'rgba(26, 35, 55, 0.9)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(st0.x, st0.y);
      ctx.lineTo(st1.x, st1.y);
      ctx.lineTo(st2.x, st2.y);
      ctx.lineTo(st3.x, st3.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 3. 3D Suspended Truss Array (8.5m trim height)
    const trussY = 8.5;
    const tr0 = project3D(-9, trussY, -6);
    const tr1 = project3D(9, trussY, -6);
    const tr2 = project3D(9, trussY, -5.4);
    const tr3 = project3D(-9, trussY, -5.4);
    if (tr0 && tr1 && tr2 && tr3) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.4)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tr0.x, tr0.y);
      ctx.lineTo(tr1.x, tr1.y);
      ctx.lineTo(tr2.x, tr2.y);
      ctx.lineTo(tr3.x, tr3.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Floating 3D Badge for Truss Array
      const midTruss = project3D(0, trussY + 0.8, -5.7);
      if (midTruss) {
        ctx.fillStyle = 'rgba(3, 6, 9, 0.85)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1;
        ctx.fillRect(midTruss.x - 70, midTruss.y - 12, 140, 16);
        ctx.strokeRect(midTruss.x - 70, midTruss.y - 12, 140, 16);
        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 9.5px JetBrains Mono';
        ctx.textAlign = 'center';
        ctx.fillText('EUROTRUSS FD34 (8.5m TRIM)', midTruss.x, midTruss.y);
        ctx.textAlign = 'start';
      }
    }

    // 4. 8x Motor Hoist Rigging Cables from Ceiling (12m down to 8.5m)
    [-8, -6, -4, -2, 2, 4, 6, 8].forEach(hx => {
      const topBeam = project3D(hx, 12, -5.7);
      const trussAttach = project3D(hx, trussY, -5.7);
      if (topBeam && trussAttach) {
        // Steel cable
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(topBeam.x, topBeam.y);
        ctx.lineTo(trussAttach.x, trussAttach.y);
        ctx.stroke();

        // Hoist Motor Box
        ctx.fillStyle = '#4edea3';
        ctx.beginPath();
        ctx.arc(topBeam.x, topBeam.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 5. 3D Audience Seating Block
    const aud0 = project3D(-12, 0, 2);
    const aud1 = project3D(12, 0, 2);
    const aud2 = project3D(12, 0, 14);
    const aud3 = project3D(-12, 0, 14);
    if (aud0 && aud1 && aud2 && aud3) {
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.4)';
      ctx.fillStyle = 'rgba(30, 41, 59, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(aud0.x, aud0.y);
      ctx.lineTo(aud1.x, aud1.y);
      ctx.lineTo(aud2.x, aud2.y);
      ctx.lineTo(aud3.x, aud3.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const midAud = project3D(0, 0, 8);
      if (midAud) {
        ctx.fillStyle = 'var(--text-muted)';
        ctx.font = '11px JetBrains Mono';
        ctx.textAlign = 'center';
        ctx.fillText('AUDIENCE SEATING SECTORS A, B, C (3,500 CHAIRS)', midAud.x, midAud.y);
      }
    }
  },

  // 2. 2D CAD Blueprint (with Stitch zoom isolation)
  renderBlueprint() {
    return `
      <div style="display:grid; grid-template-columns: 1fr 340px; gap:24px;">
        <div class="panel" style="overflow:hidden; margin-bottom:0;">
          <div class="panel-header">
            <span class="panel-title"><span class="material-symbols-outlined">grid_on</span> Technical CAD 2D Overhead Blueprint</span>
            <span style="font-family:var(--font-mono); font-size:11px; color:var(--accent-cyan);">SCALE: 1:100 METRIC</span>
          </div>

          <div style="background:#030509; padding:28px; min-height:500px; position:relative; display:flex; align-items:center; justify-content:center; overflow:hidden;">
            <!-- Blueprint Canvas SVG Graphic -->
            <div style="width:100%; max-width:700px; height:440px; border:1px solid #1e293b; background:radial-gradient(circle at center, rgba(56, 189, 248, 0.06) 0%, #030509 85%); position:relative; border-radius:8px; padding:20px;">
              <!-- Venue Walls -->
              <div style="position:absolute; inset:14px; border:2px solid #334155;"></div>

              <!-- Stage Block -->
              <div style="position:absolute; top:28px; left:50%; transform:translateX(-50%); width:400px; height:100px; border:2px solid var(--accent-cyan); background:rgba(56,189,248,0.1); display:flex; flex-direction:column; align-items:center; justify-content:center;">
                <div style="font-family:var(--font-mono); font-size:12px; color:var(--accent-cyan); font-weight:700;">STAGE ALPHA (16m x 6m x 1.2m H)</div>
                <div style="font-size:10px; color:var(--text-muted); margin-top:4px;">LED WALL BACKDROP: 14m x 4.5m P2.6</div>
              </div>

              <!-- Truss Lines Overhead -->
              <div style="position:absolute; top:48px; left:50%; transform:translateX(-50%); width:460px; height:8px; border:1px dashed var(--primary-amber); background:rgba(245,158,11,0.25);">
                <span style="position:absolute; top:-18px; left:0; font-family:var(--font-mono); font-size:10px; color:var(--primary-amber); font-weight:700;">TRUSS LINE A (8.5m TRIM)</span>
              </div>

              <!-- Camera Risers -->
              <div style="position:absolute; top:190px; left:80px; width:44px; height:44px; border:1px solid var(--alert-red); background:rgba(239,68,68,0.2); display:flex; align-items:center; justify-content:center; font-family:var(--font-mono); font-size:10px; color:var(--alert-red); font-weight:700;">
                CAM 2
              </div>
              <div style="position:absolute; top:250px; left:50%; transform:translateX(-50%); width:70px; height:44px; border:1px solid var(--alert-red); background:rgba(239,68,68,0.25); display:flex; align-items:center; justify-content:center; font-family:var(--font-mono); font-size:10px; color:var(--alert-red); font-weight:700;">
                CAM 1 JIB
              </div>
              <div style="position:absolute; top:190px; right:80px; width:44px; height:44px; border:1px solid var(--alert-red); background:rgba(239,68,68,0.2); display:flex; align-items:center; justify-content:center; font-family:var(--font-mono); font-size:10px; color:var(--alert-red); font-weight:700;">
                CAM 3
              </div>

              <!-- Audience Seating Blocks -->
              <div style="position:absolute; bottom:80px; left:50%; transform:translateX(-50%); width:520px; height:90px; border:1px dashed #334155; display:flex; align-items:center; justify-content:center; font-family:var(--font-mono); font-size:11px; color:var(--text-muted);">
                AUDIENCE SEATING SECTORS A, B, C (3,500 CHAIRS)
              </div>

              <!-- FOH Audio & Video Control Booth -->
              <div style="position:absolute; bottom:20px; left:50%; transform:translateX(-50%); width:240px; height:42px; border:1px solid var(--sync-emerald); background:rgba(78,222,163,0.15); display:flex; align-items:center; justify-content:center; font-family:var(--font-mono); font-size:10.5px; color:var(--sync-emerald); font-weight:700;">
                FOH CONTROL BOOTH (AUDIO & LIGHTING)
              </div>
            </div>
          </div>
        </div>

        <!-- Venue Specifications Side Panel -->
        <div class="panel" style="margin-bottom:0;">
          <div class="panel-header">
            <span class="panel-title"><span class="material-symbols-outlined">info</span> Venue Metadata</span>
          </div>
          <div class="panel-body" style="display:flex; flex-direction:column; gap:16px; font-size:13px;">
            <div>
              <div style="font-size:10.5px; color:var(--text-muted); font-family:var(--font-mono); font-weight:700;">VENUE NAME:</div>
              <div style="font-weight:700; color:var(--text-primary); margin-top:3px;">${this.venueSpec.name}</div>
            </div>
            <div>
              <div style="font-size:10.5px; color:var(--text-muted); font-family:var(--font-mono); font-weight:700;">HALL DIMENSIONS:</div>
              <div style="color:var(--text-secondary); margin-top:2px;">${this.venueSpec.dimensions}</div>
            </div>
            <div>
              <div style="font-size:10.5px; color:var(--text-muted); font-family:var(--font-mono); font-weight:700;">POWER SPECIFICATION:</div>
              <div style="color:var(--sync-emerald); font-family:var(--font-mono); font-size:12px; margin-top:2px;">${this.venueSpec.powerSupply}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  // 3. Elevation Z Section
  renderElevation() {
    return `
      <div class="panel" style="margin-bottom:0;">
        <div class="panel-header">
          <span class="panel-title"><span class="material-symbols-outlined">height</span> Rigging Section Cut Elevation Z (Vertical Profile)</span>
          <span style="font-family:var(--font-mono); font-size:11.5px; color:var(--text-muted);">CEILING CLEARANCE: 12.0 METERS</span>
        </div>
        <div class="panel-body" style="padding:28px;">
          <div style="background:#030509; border:1px solid #1e293b; border-radius:10px; padding:32px; height:420px; position:relative; display:flex; flex-direction:column; justify-content:space-between; box-shadow:var(--shadow-lg);">
            <!-- Ceiling Level -->
            <div style="display:flex; justify-content:space-between; border-bottom:2px dashed #475569; padding-bottom:8px; font-family:var(--font-mono); font-size:11.5px; color:var(--text-muted);">
              <span>ROOF STRUCTURAL BEAMS (12.0m)</span>
              <span>8x 1-TON MOTOR HOIST RIGGING POINTS</span>
            </div>

            <!-- Suspended Truss -->
            <div style="position:absolute; top:120px; left:60px; right:60px; height:32px; background:rgba(245,158,11,0.25); border:2px solid var(--primary-amber); border-radius:6px; display:flex; align-items:center; justify-content:center; font-family:var(--font-mono); font-size:12px; color:var(--primary-amber); font-weight:700;">
              TRIM HEIGHT 8.5 METERS (SUSPENDED TRUSS ARRAY: 1,957 KG TOTAL LOAD)
            </div>

            <!-- Stage Floor Level -->
            <div style="display:flex; justify-content:space-between; border-top:2px solid #38bdf8; padding-top:10px; font-family:var(--font-mono); font-size:11.5px; color:var(--accent-cyan); font-weight:700;">
              <span>STAGE RISER LEVEL (+1.2m H)</span>
              <span>FINISHED FLOOR LEVEL (0.0m)</span>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  // 4. Rigging Load Check Report
  renderRiggingReport() {
    return `
      <div class="panel" style="max-width:960px; margin:0 auto; margin-bottom:0;">
        <div class="panel-header">
          <span class="panel-title"><span class="material-symbols-outlined">verified</span> Structural Rigging Load & Safety Factor Certification Report</span>
          <span class="badge badge-success">CERTIFIED BY ANSI E1.2 STANDARD</span>
        </div>
        <div class="panel-body" style="display:flex; flex-direction:column; gap:24px; padding:28px;">
          <!-- Safety Badge Callout -->
          <div style="background:rgba(78, 222, 163, 0.1); border:1px solid var(--sync-emerald); border-radius:10px; padding:20px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-family:var(--font-mono); font-size:11.5px; color:var(--sync-emerald); font-weight:700;">RIGGING LOAD CHECK AUDIT RESULT:</div>
              <div style="font-family:var(--font-display); font-size:24px; font-weight:800; color:#fff; margin-top:4px;">
                PASS — ${this.riggingAudit.safetyFactor}x SAFETY FACTOR
              </div>
              <div style="font-size:13px; color:var(--text-secondary); margin-top:6px; line-height:1.5;">
                Beban aman: Kapasitas 8 Hoist (8,000 kg) jauh melebihi beban total (1,957 kg).
              </div>
            </div>
            <div style="width:68px; height:68px; border-radius:50%; background:rgba(78,222,163,0.2); border:2px solid var(--sync-emerald); color:var(--sync-emerald); display:flex; align-items:center; justify-content:center;">
              <span class="material-symbols-outlined" style="font-size:40px;">check</span>
            </div>
          </div>

          <!-- Breakdown Table -->
          <div class="data-table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Komponen Beban Gantung</th>
                  <th>Sumber Data Sistem</th>
                  <th>Kuantitas</th>
                  <th>Bobot Total (Kg)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style="font-weight:600;">Lampu Panggung & Moving Heads</td>
                  <td><span class="badge badge-planning">Studio Planner (C12)</span></td>
                  <td>36 Units</td>
                  <td style="font-family:var(--font-mono); font-weight:700; color:var(--text-primary);">${this.riggingAudit.fixtureWeightKg} kg</td>
                </tr>
                <tr>
                  <td style="font-weight:600;">Kabel Power & Data DMX</td>
                  <td><span class="badge badge-planning">Live Setup BOM (Wire Pro)</span></td>
                  <td>410 Meter</td>
                  <td style="font-family:var(--font-mono); font-weight:700; color:var(--text-primary);">${this.riggingAudit.cableWeightKg} kg</td>
                </tr>
                <tr>
                  <td style="font-weight:600;">Struktur Truss Aluminium</td>
                  <td><span class="badge badge-planning">RIG-CAD Spec</span></td>
                  <td>48 Meter</td>
                  <td style="font-family:var(--font-mono); font-weight:700; color:var(--text-primary);">${this.riggingAudit.trussSelfWeightKg} kg</td>
                </tr>
                <tr style="background:var(--surface-ground); font-weight:700;">
                  <td colspan="3">TOTAL BEBAN GANTUNG SUSPENSI:</td>
                  <td style="font-family:var(--font-mono); font-size:15px; color:var(--primary-amber);">${this.riggingAudit.totalSuspendedLoadKg} kg</td>
                </tr>
                <tr style="background:var(--surface-ground); font-weight:700;">
                  <td colspan="3">KAPASITAS MAKSIMAL 8 MOTOR HOIST (1 TON D8+):</td>
                  <td style="font-family:var(--font-mono); font-size:15px; color:var(--sync-emerald);">${this.riggingAudit.totalHoistCapacityKg} kg</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }
};
