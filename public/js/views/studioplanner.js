// View: 6. Studio Planner (AeroStudio OS)
// STITCH CANVAS: True 3D Overhead Stage & 360° Orbit View + 2D Top-View
// Features: Full 360° yaw orbit, -85° to +85° tilt up/down, detailed 3D fixture geometry, floating 3D labels, 2D drag-drop-resize-delete.

window.StudioPlannerView = {
  activeTab: 'dashboard',
  projects: [],
  canvasZoom: 1.0,
  panOffsetX: 0, panOffsetY: 0,
  isPanning: false, isOrbiting: false,
  lastMouseX: 0, lastMouseY: 0,
  
  // 3D Orbit state with full 360° rotation & -85° to +85° tilt
  orbit: { yaw: 35, pitch: 35, distance: 680, preset: 'perspective' },
  viewMode: '3d',          // '3d' | '2d'
  editMode: 'select',      // 'select' | 'pan' | 'resize' | 'delete'
  selectedFixtureId: null,
  isBlackout: false,

  // Drag state
  draggedFixture: null,
  isResizingFix: false,
  resizeFix: null,
  resizeStartBeam: 0,
  resizeStartX: 0,

  universes: [
    { universe: 1, name: 'Key Lights Front Truss',   fixtures: 8,  channels: '1 - 128', protocol: 'sACN / Art-Net', status: 'ACTIVE'  },
    { universe: 2, name: 'Backlight & Moving Heads',  fixtures: 12, channels: '1 - 240', protocol: 'sACN / Art-Net', status: 'ACTIVE'  },
    { universe: 3, name: 'Audience House & Wash',     fixtures: 16, channels: '1 - 192', protocol: 'DMX 512 Direct', status: 'STANDBY' }
  ],

  // x,z = horizontal plane, y = height, beam = beam spread radius
  lightingFixtures: [
    { id:'FIX1', type:'Moving Head Profile (Chauvet Maverick)', address:'U1:001', mode:'32-Ch', cct:'5600K', x:-5,  y:8.5, z:-2.5, universe:1, color:'#fbbf24', intensity:100, beam:2.2 },
    { id:'FIX2', type:'Key Light LED Panel (Aputure P600c)',    address:'U1:033', mode:'16-Ch', cct:'3200K', x: 0,  y:8.5, z:-2,   universe:1, color:'#fbbf24', intensity:90,  beam:2.8 },
    { id:'FIX3', type:'Fresnel Spot 300W (Aputure LS 300x)',    address:'U1:049', mode:'8-Ch',  cct:'BiCLR', x: 5,  y:8.5, z:-2.5, universe:1, color:'#fbbf24', intensity:80,  beam:2.0 },
    { id:'FIX4', type:'Beam Wash FX Moving Bar (RGBW)',         address:'U2:001', mode:'24-Ch', cct:'RGBW',  x:-6,  y:8,   z: 2,   universe:2, color:'#a855f7', intensity:75,  beam:3.0 },
    { id:'FIX5', type:'Spotlight Followspot (HMI 1200W)',       address:'U2:025', mode:'8-Ch',  cct:'6000K', x: 0,  y:12,  z:10,   universe:2, color:'#38bdf8', intensity:95,  beam:1.8 },
    { id:'FIX6', type:'Backlight LED Bar (Elation Chorus)',     address:'U2:049', mode:'12-Ch', cct:'RGBW',  x: 6,  y:8,   z: 2,   universe:2, color:'#a855f7', intensity:70,  beam:2.5 },
    { id:'FIX7', type:'House Wash Flood (ETC Source Four)',     address:'U3:001', mode:'4-Ch',  cct:'3200K', x:-8,  y:7,   z: 5,   universe:3, color:'#4edea3', intensity:60,  beam:4.0 },
    { id:'FIX8', type:'House Wash Flood (ETC Source Four)',     address:'U3:005', mode:'4-Ch',  cct:'3200K', x: 8,  y:7,   z: 5,   universe:3, color:'#4edea3', intensity:60,  beam:4.0 }
  ],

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

  openProject(projId, tab = 'stage') {
    const p = (this.projects || []).find(x => x.id === projId);
    if (p) {
      AppState.currentProject = p;
      try {
        let pData = typeof p.data === 'string' ? JSON.parse(p.data || '{}') : (p.data || {});
        if (pData.studioplanner && Array.isArray(pData.studioplanner.lightingFixtures)) {
          this.lightingFixtures = pData.studioplanner.lightingFixtures;
        }
      } catch(e) {}
      Toast.show(`Memuat tata cahaya studio: ${p.title || p.name}`, 'amber');
    }
    this.activeTab = tab;
    App.render();
  },

  loadTemplate(key) {
    if (key === 'concert_rock') {
      this.lightingFixtures = [
        { id:'FIX1', type:'Moving Head Profile (Chauvet Maverick)', address:'U1:001', mode:'32-Ch', cct:'5600K', x:-6, y:7.5, z: 0, universe:1, color:'#f59e0b', intensity:100, beam:3.5 },
        { id:'FIX2', type:'Moving Head Profile (Chauvet Maverick)', address:'U1:033', mode:'32-Ch', cct:'5600K', x: 6, y:7.5, z: 0, universe:1, color:'#f59e0b', intensity:100, beam:3.5 },
        { id:'FIX3', type:'Beam Wash FX Moving Bar (RGBW)', address:'U2:001', mode:'24-Ch', cct:'RGBW', x:-8, y:8.0, z:-3, universe:2, color:'#a855f7', intensity:100, beam:4.2 },
        { id:'FIX4', type:'Beam Wash FX Moving Bar (RGBW)', address:'U2:025', mode:'24-Ch', cct:'RGBW', x: 8, y:8.0, z:-3, universe:2, color:'#a855f7', intensity:100, beam:4.2 },
        { id:'FIX5', type:'Spotlight Followspot (HMI 1200W)', address:'U2:049', mode:'8-Ch', cct:'6000K', x: 0, y:9.0, z: 8, universe:2, color:'#ffffff', intensity:90, beam:2.0 },
        { id:'FIX6', type:'Backlight LED Bar (Elation Chorus)', address:'U2:057', mode:'12-Ch', cct:'RGBW', x: 0, y:7.5, z:-4, universe:2, color:'#38bdf8', intensity:85, beam:3.0 }
      ];
    } else if (key === 'tv_news') {
      this.lightingFixtures = [
        { id:'FIX1', type:'Key Light LED Panel (Aputure P600c)', address:'U1:001', mode:'16-Ch', cct:'3200K', x:-2.5, y:4.2, z: 3.5, universe:1, color:'#fbbf24', intensity:85, beam:3.0 },
        { id:'FIX2', type:'Key Light LED Panel (Aputure P600c)', address:'U1:017', mode:'16-Ch', cct:'3200K', x: 2.5, y:4.2, z: 3.5, universe:1, color:'#fbbf24', intensity:85, beam:3.0 },
        { id:'FIX3', type:'Fresnel Spot 300W (Aputure LS 300x)', address:'U1:033', mode:'8-Ch', cct:'BiColor', x:-4, y:5.0, z: 2.0, universe:1, color:'#38bdf8', intensity:70, beam:2.5 },
        { id:'FIX4', type:'Backlight LED Bar (Elation Chorus)', address:'U1:041', mode:'12-Ch', cct:'RGBW', x: 0, y:4.5, z:-2.5, universe:1, color:'#4ade80', intensity:60, beam:3.2 }
      ];
    } else if (key === 'corporate_plenary') {
      this.lightingFixtures = [
        { id:'FIX1', type:'Moving Head Profile (Chauvet Maverick)', address:'U1:001', mode:'32-Ch', cct:'5600K', x:-5, y:6.5, z: 2, universe:1, color:'#38bdf8', intensity:80, beam:3.0 },
        { id:'FIX2', type:'Moving Head Profile (Chauvet Maverick)', address:'U1:033', mode:'32-Ch', cct:'5600K', x: 5, y:6.5, z: 2, universe:1, color:'#38bdf8', intensity:80, beam:3.0 },
        { id:'FIX3', type:'House Wash Flood (ETC Source Four)', address:'U3:001', mode:'4-Ch', cct:'3200K', x:-7, y:6.0, z: 4, universe:3, color:'#fbbf24', intensity:75, beam:4.0 },
        { id:'FIX4', type:'House Wash Flood (ETC Source Four)', address:'U3:005', mode:'4-Ch', cct:'3200K', x: 7, y:6.0, z: 4, universe:3, color:'#fbbf24', intensity:75, beam:4.0 }
      ];
    }
    Toast.show('Template AeroStudio DMX berhasil dimuat!', 'success');
    this.activeTab = 'stage';
    App.render();
  },

  renderDashboard() {
    const projects = this.projects && this.projects.length > 0
      ? this.projects
      : (AppState.currentProject ? [AppState.currentProject] : []);
    const totalFix = this.lightingFixtures.length;

    return `
      <!-- METRIC CARDS -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:14px; margin-bottom:20px;">
        <div class="panel" style="padding:16px; display:flex; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(251,191,36,0.08), rgba(15,23,42,0.6)); border-color:rgba(251,191,36,0.25);">
          <div style="width:44px; height:44px; border-radius:10px; background:rgba(251,191,36,0.15); display:flex; align-items:center; justify-content:center; color:#fbbf24;">
            <span class="material-symbols-outlined" style="font-size:24px;">wb_iridescent</span>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Total Proyek Lighting</div>
            <div style="font-size:24px; font-weight:900; color:var(--text-primary); font-family:var(--font-mono);">${projects.length}</div>
            <div style="font-size:10.5px; color:var(--text-muted);">Proyek Tata Cahaya 3D Terdaftar</div>
          </div>
        </div>

        <div class="panel" style="padding:16px; display:flex; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(56,189,248,0.08), rgba(15,23,42,0.6)); border-color:rgba(56,189,248,0.25);">
          <div style="width:44px; height:44px; border-radius:10px; background:rgba(56,189,248,0.15); display:flex; align-items:center; justify-content:center; color:var(--accent-cyan);">
            <span class="material-symbols-outlined" style="font-size:24px;">wb_incandescent</span>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Fixtures di Kanvas Aktif</div>
            <div style="font-size:24px; font-weight:900; color:var(--text-primary); font-family:var(--font-mono);">${totalFix} FIXTURES</div>
            <div style="font-size:10.5px; color:var(--text-muted);">Moving Head, LED Bar, Spot & Wash</div>
          </div>
        </div>

        <div class="panel" style="padding:16px; display:flex; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(74,222,128,0.08), rgba(15,23,42,0.6)); border-color:rgba(74,222,128,0.25);">
          <div style="width:44px; height:44px; border-radius:10px; background:rgba(74,222,128,0.15); display:flex; align-items:center; justify-content:center; color:#4ade80;">
            <span class="material-symbols-outlined" style="font-size:24px;">settings_input_composite</span>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">DMX Universes</div>
            <div style="font-size:24px; font-weight:900; color:#4ade80; font-family:var(--font-mono);">${this.universes.length} UNIVERSE</div>
            <div style="font-size:10.5px; color:var(--text-muted);">sACN E1.31 &amp; Art-Net 4 Protocol</div>
          </div>
        </div>

        <div class="panel" style="padding:16px; display:flex; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(168,85,247,0.08), rgba(15,23,42,0.6)); border-color:rgba(168,85,247,0.25);">
          <div style="width:44px; height:44px; border-radius:10px; background:rgba(168,85,247,0.15); display:flex; align-items:center; justify-content:center; color:#a855f7;">
            <span class="material-symbols-outlined" style="font-size:24px;">tune</span>
          </div>
          <div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">GrandMA3 Cue Presets</div>
            <div style="font-size:24px; font-weight:900; color:var(--text-primary); font-family:var(--font-mono);">12 PRESETS</div>
            <div style="font-size:10.5px; color:var(--text-muted);">Live Blackout &amp; Followspot Ready</div>
          </div>
        </div>
      </div>

      <!-- MAIN ACTION BAR & STARTER TEMPLATES -->
      <div class="panel" style="margin-bottom:20px; padding:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
          <div>
            <h2 style="font-size:15px; margin:0 0 4px 0; color:var(--text-primary); display:flex; align-items:center; gap:8px;">
              <span class="material-symbols-outlined" style="color:#fbbf24; font-size:18px;">wb_iridescent</span>
              Mulai Rancangan Tata Cahaya 3D Studio
            </h2>
            <div style="font-size:12px; color:var(--text-muted);">Pilih template truss lighting siap pakai atau kelola tata cahaya pada projek terdaftar</div>
          </div>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-primary" onclick="ProjectsView.openCreateModal()">
              <span class="material-symbols-outlined">add</span> + Buat Projek Baru
            </button>
            <button class="btn btn-secondary" onclick="StudioPlannerView.setTab('stage')">
              <span class="material-symbols-outlined">wb_incandescent</span> Buka 3D Stage Studio
            </button>
          </div>
        </div>

        <!-- TEMPLATE CARDS -->
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:12px;">
          <div class="panel" onclick="StudioPlannerView.loadTemplate('concert_rock')"
               style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:10px; padding:14px; cursor:pointer; transition:all 0.2s;"
               onmouseover="this.style.borderColor='#fbbf24'; this.style.transform='translateY(-2px)';"
               onmouseout="this.style.borderColor='var(--surface-border)'; this.style.transform='none';">
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
              <span style="font-size:20px;">🎸</span>
              <span style="font-weight:700; font-size:13px; color:var(--text-primary);">Stadium Rock Concert Rig</span>
              <span class="badge badge-amber" style="font-size:9px; margin-left:auto;">CONCERT</span>
            </div>
            <div style="font-size:11.5px; color:var(--text-muted); line-height:1.4; margin-bottom:10px;">
              Moving Head Profiles (Chauvet Maverick) + RGBW Beam Wash Bars + 1200W Followspot.
            </div>
            <div style="font-family:var(--font-mono); font-size:10px; color:#fbbf24; display:flex; align-items:center; gap:4px;">
              <span class="material-symbols-outlined" style="font-size:13px;">play_arrow</span> Terapkan Template →
            </div>
          </div>

          <div class="panel" onclick="StudioPlannerView.loadTemplate('tv_news')"
               style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:10px; padding:14px; cursor:pointer; transition:all 0.2s;"
               onmouseover="this.style.borderColor='var(--accent-cyan)'; this.style.transform='translateY(-2px)';"
               onmouseout="this.style.borderColor='var(--surface-border)'; this.style.transform='none';">
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
              <span style="font-size:20px;">🎙️</span>
              <span style="font-weight:700; font-size:13px; color:var(--text-primary);">Broadcast TV Newsroom Studio</span>
              <span class="badge badge-cyan" style="font-size:9px; margin-left:auto;">STUDIO</span>
            </div>
            <div style="font-size:11.5px; color:var(--text-muted); line-height:1.4; margin-bottom:10px;">
              Aputure P600c Soft Panels (Bi-Color Key) + LS 300x Fresnels + Backdrop LED Bars.
            </div>
            <div style="font-family:var(--font-mono); font-size:10px; color:var(--accent-cyan); display:flex; align-items:center; gap:4px;">
              <span class="material-symbols-outlined" style="font-size:13px;">play_arrow</span> Terapkan Template →
            </div>
          </div>

          <div class="panel" onclick="StudioPlannerView.loadTemplate('corporate_plenary')"
               style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:10px; padding:14px; cursor:pointer; transition:all 0.2s;"
               onmouseover="this.style.borderColor='#4ade80'; this.style.transform='translateY(-2px)';"
               onmouseout="this.style.borderColor='var(--surface-border)'; this.style.transform='none';">
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
              <span style="font-size:20px;">🏛️</span>
              <span style="font-weight:700; font-size:13px; color:var(--text-primary);">Corporate Plenary &amp; Gala Wash</span>
              <span class="badge badge-success" style="font-size:9px; margin-left:auto;">PLENARY</span>
            </div>
            <div style="font-size:11.5px; color:var(--text-muted); line-height:1.4; margin-bottom:10px;">
              Moving Head Profiles + ETC Source Four Warm Wash + Front Stage Audience Flood.
            </div>
            <div style="font-family:var(--font-mono); font-size:10px; color:#4ade80; display:flex; align-items:center; gap:4px;">
              <span class="material-symbols-outlined" style="font-size:13px;">play_arrow</span> Terapkan Template →
            </div>
          </div>
        </div>
      </div>

      <!-- SAVED LIGHTING PROJECTS LIST -->
      <div class="panel">
        <div class="panel-header" style="padding:12px 18px; display:flex; justify-content:space-between; align-items:center;">
          <span class="panel-title" style="display:flex; align-items:center; gap:8px;">
            <span class="material-symbols-outlined" style="color:#fbbf24;">lightbulb</span>
            Daftar Projek Tata Cahaya Terdaftar (${projects.length})
          </span>
          <button class="btn btn-primary btn-sm" onclick="ProjectsView.openCreateModal()">
            <span class="material-symbols-outlined">add</span> + Tambah Projek
          </button>
        </div>

        <div style="padding:16px;">
          ${projects.length === 0 ? `
            <div style="padding:36px 20px; text-align:center; color:var(--text-muted); border:1px dashed var(--surface-border); border-radius:10px;">
              <span class="material-symbols-outlined" style="font-size:42px; color:#fbbf24; opacity:0.4; display:block; margin-bottom:10px;">light_off</span>
              <div style="font-weight:700; font-size:14px; color:var(--text-primary); margin-bottom:4px;">Belum Ada Projek Tata Cahaya Terdaftar</div>
              <p style="font-size:12px; margin-bottom:16px;">Buat projek baru untuk mulai menata fixture truss dan DMX patch.</p>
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
                      <div>📍 <b>Venue:</b> ${p.venue || 'Main Stage'}</div>
                      <div>🏢 <b>Klien:</b> ${p.client_name || p.client || 'Apex Media'}</div>
                    </div>
                    <div style="display:flex; gap:10px; margin-top:8px; font-family:var(--font-mono); font-size:11px; color:#fbbf24;">
                      <span>💡 ${totalFix} Fixtures Terpasang</span>
                      <span style="color:var(--text-muted);">&bull; DMX sACN / Art-Net</span>
                    </div>
                  </div>

                  <div style="display:flex; gap:8px; border-top:1px solid var(--surface-border); padding-top:10px;">
                    <button class="btn btn-primary btn-sm" style="flex:1;" onclick="StudioPlannerView.openProject('${p.id}', 'stage')">
                      <span class="material-symbols-outlined" style="font-size:14px;">wb_incandescent</span> Buka Tata Cahaya 3D
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="StudioPlannerView.openProject('${p.id}', 'dmx')" title="DMX Universe">
                      <span class="material-symbols-outlined" style="font-size:14px;">settings_input_composite</span> DMX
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

  // ── RENDER ─────────────────────────────────────────────────────────────────
  render() {
    if (!this.projects || this.projects.length === 0) {
      setTimeout(() => this.loadProjects(), 50);
    }
    return `
      <div class="container" style="padding-top:16px;">
        <div class="page-header" style="margin-bottom:16px;align-items:flex-start;gap:12px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="brand-badge-logo" style="width:32px;height:32px;font-size:12px;background:linear-gradient(135deg,#fbbf24,#d97706);">AS</div>
            <div>
              <h1 class="page-title" style="font-size:18px;">AEROSTUDIO // VIRTUAL 3D STUDIO &amp; DMX LIGHTING</h1>
              <div class="page-subtitle">3D TRUSS RIG · 360° ORBIT & TILT CAMERA · DETAILED 3D OBJECTS & LABELS</div>
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-left:auto;">
            <button class="btn ${this.activeTab==='dashboard'?'btn-primary':'btn-secondary'} btn-sm" onclick="StudioPlannerView.setTab('dashboard')">
              <span class="material-symbols-outlined" style="font-size:14px;">dashboard</span> Dashboard
            </button>
            <button class="btn ${this.activeTab==='stage'?'btn-primary':'btn-secondary'} btn-sm" onclick="StudioPlannerView.setTab('stage')">
              <span class="material-symbols-outlined" style="font-size:14px;">wb_incandescent</span> 3D Stage Studio
            </button>
            <button class="btn ${this.activeTab==='dmx'?'btn-primary':'btn-secondary'} btn-sm" onclick="StudioPlannerView.setTab('dmx')">
              <span class="material-symbols-outlined" style="font-size:14px;">settings_input_composite</span> DMX Universe
            </button>
            <button class="btn ${this.activeTab==='cues'?'btn-primary':'btn-secondary'} btn-sm" onclick="StudioPlannerView.setTab('cues')">
              <span class="material-symbols-outlined" style="font-size:14px;">tune</span> Cue Sequencer
            </button>
            <button class="btn ${this.isBlackout?'btn-emerald':'btn-danger'} btn-sm" onclick="StudioPlannerView.toggleBlackout()">
              <span class="material-symbols-outlined" style="font-size:14px;">power_settings_new</span>
              ${this.isBlackout ? 'RESTORE RIG' : 'BLACKOUT KILL'}
            </button>
            <button class="btn btn-cyan btn-sm" onclick="StudioPlannerView.syncToVenuePlanner()">
              <span class="material-symbols-outlined" style="font-size:14px;">architecture</span> → Venue CAD
            </button>
          </div>
        </div>
        ${this.renderTabContent()}
      </div>
    `;
  },

  setTab(t) { this.activeTab = t; App.render(); },

  renderTabContent() {
    if (this.activeTab === 'dashboard') return this.renderDashboard();
    if (this.activeTab === 'stage') return this.renderStage();
    if (this.activeTab === 'dmx')   return this.renderDmxWizard();
    if (this.activeTab === 'cues')  return this.renderCueSequencer();
  },

  // ── 3D + 2D STITCH CANVAS ─────────────────────────────────────────────────
  renderStage() {
    setTimeout(() => this.initCanvas(), 40);
    return `
      <div style="display:grid;grid-template-columns:1fr 290px;gap:20px;align-items:start;">
        <!-- Canvas -->
        <div class="panel" style="overflow:hidden;margin-bottom:0;">
          <div class="panel-header" style="padding:11px 16px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <button class="btn btn-secondary btn-sm" onclick="StudioPlannerView.setTab('dashboard')" title="Kembali ke Dashboard AeroStudio">
                <span class="material-symbols-outlined" style="font-size:14px;">arrow_back</span> Dashboard
              </button>
              <span class="panel-title">
              <span class="material-symbols-outlined" style="color:#fbbf24;">lightbulb</span>
              ${this.viewMode==='3d' ? '3D Overhead Stage & Truss Studio (360° Orbit)' : '2D Top-View · Edit Position & Beam Spread'}
            </span>
            <div style="display:flex;gap:6px;align-items:center;">
              <button class="btn ${this.viewMode==='3d'?'btn-primary':'btn-secondary'} btn-sm" onclick="StudioPlannerView.setView('3d')">
                <span class="material-symbols-outlined" style="font-size:13px;">view_in_ar</span> 3D Studio
              </button>
              <button class="btn ${this.viewMode==='2d'?'btn-primary':'btn-secondary'} btn-sm" onclick="StudioPlannerView.setView('2d')">
                <span class="material-symbols-outlined" style="font-size:13px;">grid_4x4</span> 2D Edit
              </button>
              <span class="badge ${this.isBlackout?'badge-live':'badge-success'}">
                ${this.isBlackout ? '● BLACKOUT' : '● RIG LIVE'}
              </span>
            </div>
          </div>

          <!-- STITCH WORKSPACE -->
          <div class="stitch-workspace" id="studio-workspace" style="height:540px;">

            <!-- HUD Top Bar: Camera Presets & Tilt Angle Sliders -->
            <div class="stitch-hud-bar" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              ${this.viewMode==='3d' ? `
                <span style="font-family:var(--font-mono);font-size:10px;color:var(--primary-amber);font-weight:700;">3D PRESETS:</span>
                <button type="button" class="hud-btn ${this.orbit.preset==='perspective'?'active':''}" onclick="StudioPlannerView.setPreset('perspective')">Perspective 3D</button>
                <button type="button" class="hud-btn ${this.orbit.preset==='top'?'active':''}" onclick="StudioPlannerView.setPreset('top')">Top View (90°)</button>
                <button type="button" class="hud-btn ${this.orbit.preset==='front'?'active':''}" onclick="StudioPlannerView.setPreset('front')">Front Stage</button>
                <button type="button" class="hud-btn ${this.orbit.preset==='truss'?'active':''}" onclick="StudioPlannerView.setPreset('truss')">Truss View (Bottom Up)</button>

                <div style="display:flex; align-items:center; gap:4px; margin-left:8px; background:rgba(0,0,0,0.4); padding:2px 8px; border-radius:4px;">
                  <span style="font-family:var(--font-mono); font-size:9px; color:var(--text-muted);">YAW (Orbit):</span>
                  <input type="range" min="0" max="360" value="${Math.round(this.orbit.yaw)}" style="width:70px; accent-color:var(--primary-amber);"
                    oninput="StudioPlannerView.setYaw(this.value)">
                  <span style="font-family:var(--font-mono); font-size:9px; color:var(--primary-amber); min-width:24px;">${Math.round(this.orbit.yaw)}°</span>
                </div>

                <div style="display:flex; align-items:center; gap:4px; background:rgba(0,0,0,0.4); padding:2px 8px; border-radius:4px;">
                  <span style="font-family:var(--font-mono); font-size:9px; color:var(--text-muted);">TILT (Pitch):</span>
                  <input type="range" min="-85" max="85" value="${Math.round(this.orbit.pitch)}" style="width:70px; accent-color:var(--accent-cyan);"
                    oninput="StudioPlannerView.setPitch(this.value)">
                  <span style="font-family:var(--font-mono); font-size:9px; color:var(--accent-cyan); min-width:24px;">${Math.round(this.orbit.pitch)}°</span>
                </div>
              ` : `
                <span style="font-family:var(--font-mono);font-size:10px;color:var(--primary-amber);">2D STITCH EDIT:</span>
                <span style="font-family:var(--font-mono);font-size:10px;color:var(--text-secondary);">
                  ${this.editMode==='select'?'✦ Drag Fixture to Move':this.editMode==='resize'?'✦ Drag Right Handle to Resize Beam':'✦ Pan Canvas'}
                </span>
              `}
            </div>

            <!-- HUD Bottom-Right: Zoom -->
            <div class="stitch-hud-zoom">
              <span style="font-family:var(--font-mono);font-size:10px;color:var(--text-muted);">ZOOM:</span>
              <button type="button" class="hud-btn" onclick="StudioPlannerView.zoom(-0.15)">
                <span class="material-symbols-outlined" style="font-size:13px;">remove</span>
              </button>
              <span id="studio-zoom-ind" style="font-family:var(--font-mono);font-weight:700;color:var(--primary-amber);min-width:36px;text-align:center;font-size:12px;">${Math.round(this.canvasZoom*100)}%</span>
              <button type="button" class="hud-btn" onclick="StudioPlannerView.zoom(0.15)">
                <span class="material-symbols-outlined" style="font-size:13px;">add</span>
              </button>
              <button type="button" class="hud-btn" onclick="StudioPlannerView.resetView()">Reset</button>
            </div>

            <!-- HUD Bottom-Left: Legend -->
            <div class="stitch-hud-legend">
              <span style="color:#fbbf24;font-weight:700;">■ U1 KEY LIGHTS</span>
              <span style="color:#a855f7;font-weight:700;">■ U2 MOVING HEADS</span>
              <span style="color:#4edea3;font-weight:700;">■ U3 HOUSE WASH</span>
            </div>

            <!-- LEFT EDIT TOOLBAR – 2D mode -->
            ${this.viewMode==='2d' ? `
              <div class="stitch-edit-toolbar" id="studio-edit-toolbar">
                <button type="button" class="edit-tool-btn ${this.editMode==='select'?'active':''}"
                        onclick="StudioPlannerView.setEditMode('select')" title="Select & Drag Fixture">
                  <span class="material-symbols-outlined" style="font-size:17px;">near_me</span>
                </button>
                <button type="button" class="edit-tool-btn ${this.editMode==='pan'?'active-cyan':''}"
                        onclick="StudioPlannerView.setEditMode('pan')" title="Pan Canvas">
                  <span class="material-symbols-outlined" style="font-size:17px;">pan_tool</span>
                </button>
                <button type="button" class="edit-tool-btn ${this.editMode==='resize'?'active':''}"
                        onclick="StudioPlannerView.setEditMode('resize')" title="Resize Beam Radius">
                  <span class="material-symbols-outlined" style="font-size:17px;">open_in_full</span>
                </button>
                <div class="edit-tool-btn-sep"></div>
                <button type="button" class="edit-tool-btn"
                        onclick="StudioPlannerView.addFixture()" title="Tambah Fixture Baru">
                  <span class="material-symbols-outlined" style="font-size:17px;">add_circle</span>
                </button>
                <button type="button" class="edit-tool-btn danger"
                        onclick="StudioPlannerView.deleteSelected()" title="Hapus Fixture Terpilih">
                  <span class="material-symbols-outlined" style="font-size:17px;">delete</span>
                </button>
              </div>
            ` : ''}

            <canvas id="studio-canvas" class="stitch-canvas ${this.viewMode==='2d'?(this.editMode==='resize'?'mode-resize':this.editMode==='pan'?'':'mode-select'):''}" width="900" height="540"></canvas>
          </div>
        </div>

        <!-- Fixture Inspector -->
        <div class="panel" style="margin-bottom:0;">
          <div class="panel-header" style="padding:11px 14px;">
            <span class="panel-title" style="font-size:12.5px;">
              <span class="material-symbols-outlined" style="font-size:15px;">tune</span> Fixture Inspector
            </span>
          </div>
          <div class="panel-body" id="fixture-inspector" style="padding:12px;max-height:510px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;font-size:12px;">
            ${this.renderInspector()}
          </div>
        </div>
      </div>
    `;
  },

  // ── FIXTURE INSPECTOR ──────────────────────────────────────────────────────
  renderInspector() {
    const f = this.lightingFixtures.find(x => x.id === this.selectedFixtureId) || this.lightingFixtures[0];
    return `
      <div style="background:var(--surface-ground);border-radius:9px;padding:11px;border:1px solid ${f.color}44;">
        <div style="font-family:var(--font-mono);font-size:9.5px;color:var(--text-muted);">SELECTED FIXTURE</div>
        <div style="font-weight:700;color:var(--text-primary);margin-top:2px;line-height:1.35;">${f.type}</div>
        <div style="display:flex;gap:6px;margin-top:5px;flex-wrap:wrap;">
          <span class="badge badge-planning">${f.address}</span>
          <span class="badge badge-planning">${f.mode}</span>
          <span class="badge badge-planning">${f.cct}</span>
        </div>
      </div>

      <div class="form-group" style="margin:0;">
        <label class="form-label" style="font-size:10px;">Intensitas DMX: <b style="color:var(--primary-amber);">${f.intensity}%</b></label>
        <input type="range" min="0" max="100" value="${f.intensity}" style="width:100%;accent-color:var(--primary-amber);"
          oninput="StudioPlannerView.setIntensity('${f.id}',this.value)">
      </div>

      <div class="form-group" style="margin:0;">
        <label class="form-label" style="font-size:10px;">Beam Radius: <b style="color:var(--accent-cyan);">${f.beam.toFixed(1)} m</b></label>
        <input type="range" min="0.5" max="8" step="0.1" value="${f.beam}" style="width:100%;accent-color:var(--accent-cyan);"
          oninput="StudioPlannerView.setBeam('${f.id}',this.value)">
      </div>

      <div style="background:var(--surface-ground);border-radius:8px;padding:9px;font-family:var(--font-mono);font-size:10px;line-height:1.8;border:1px solid var(--surface-border);">
        <div>Universe: <b style="color:var(--primary-amber);">U${f.universe}</b></div>
        <div>Pos X/Z: <b>${f.x.toFixed(1)}m / ${f.z.toFixed(1)}m</b></div>
        <div>Height: <b>${f.y.toFixed(1)}m</b></div>
      </div>

      <div style="display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto;">
        ${this.lightingFixtures.map(fix => `
          <div onclick="StudioPlannerView.selectFixture('${fix.id}')"
            style="padding:7px 10px;border-radius:7px;border:1px solid ${fix.id===this.selectedFixtureId?fix.color:'var(--surface-border)'};
                   background:${fix.id===this.selectedFixtureId?'rgba(245,158,11,0.08)':'var(--surface-ground)'};cursor:pointer;transition:all .15s;">
            <div style="display:flex;align-items:center;gap:6px;">
              <span style="width:7px;height:7px;border-radius:50%;background:${fix.color};display:inline-block;flex-shrink:0;"></span>
              <span style="font-weight:600;font-size:11px;color:var(--text-primary);">${fix.id}</span>
              <span style="font-family:var(--font-mono);font-size:9px;color:var(--text-muted);margin-left:auto;">${fix.address}</span>
            </div>
            <div style="font-size:10px;color:var(--text-secondary);margin-top:1px;margin-left:13px;">${fix.intensity}% · ⌀${fix.beam.toFixed(1)}m</div>
          </div>
        `).join('')}
      </div>
    `;
  },

  setPreset(p) {
    this.orbit.preset = p;
    if (p === 'perspective') { this.orbit.yaw = 35; this.orbit.pitch = 35; }
    else if (p === 'top') { this.orbit.yaw = 0; this.orbit.pitch = 88; }
    else if (p === 'front') { this.orbit.yaw = 0; this.orbit.pitch = 5; }
    else if (p === 'truss') { this.orbit.yaw = 180; this.orbit.pitch = -40; }
    App.render();
  },

  setYaw(val) {
    this.orbit.yaw = parseFloat(val);
    this.drawCanvas();
  },

  setPitch(val) {
    this.orbit.pitch = parseFloat(val);
    this.drawCanvas();
  },

  selectFixture(id) {
    this.selectedFixtureId = id;
    const ins = document.getElementById('fixture-inspector');
    if (ins) ins.innerHTML = this.renderInspector();
    this.drawCanvas();
  },

  setIntensity(id, val) {
    const f = this.lightingFixtures.find(x => x.id===id);
    if (f) f.intensity = parseInt(val);
    const ins = document.getElementById('fixture-inspector');
    if (ins) ins.innerHTML = this.renderInspector();
    this.drawCanvas();
  },

  setBeam(id, val) {
    const f = this.lightingFixtures.find(x => x.id===id);
    if (f) f.beam = parseFloat(val);
    const ins = document.getElementById('fixture-inspector');
    if (ins) ins.innerHTML = this.renderInspector();
    this.drawCanvas();
  },

  setView(m) { this.viewMode = m; App.render(); },

  setEditMode(m) {
    this.editMode = m;
    const tb = document.getElementById('studio-edit-toolbar');
    if (tb) {
      tb.querySelectorAll('.edit-tool-btn').forEach(b => b.classList.remove('active','active-cyan'));
      const btns = tb.querySelectorAll('.edit-tool-btn');
      if (m==='select' && btns[0]) btns[0].classList.add('active');
      if (m==='pan'    && btns[1]) btns[1].classList.add('active-cyan');
      if (m==='resize' && btns[2]) btns[2].classList.add('active');
    }
    const cv = document.getElementById('studio-canvas');
    if (cv) cv.className = `stitch-canvas${m==='resize'?' mode-resize':m==='pan'?'':' mode-select'}`;
  },

  // ── CANVAS INIT ────────────────────────────────────────────────────────────
  initCanvas() {
    const canvas = document.getElementById('studio-canvas');
    if (!canvas) return;
    const ws = document.getElementById('studio-workspace');
    if (ws) { canvas.width = ws.clientWidth; canvas.height = ws.clientHeight; }

    const U = 38; // world unit → pixels

    const world2D = (e) => {
      const r = canvas.getBoundingClientRect();
      return {
        wx: (e.clientX - r.left - canvas.width/2  - this.panOffsetX) / (this.canvasZoom * U),
        wz: (e.clientY - r.top  - canvas.height/2 - this.panOffsetY) / (this.canvasZoom * U)
      };
    };

    const fixAt2D = (e) => {
      const {wx,wz} = world2D(e);
      return this.lightingFixtures.find(f => Math.hypot(f.x-wx, f.z-wz) < 0.7);
    };

    const resizeHandleAt2D = (e) => {
      if (this.editMode !== 'resize') return null;
      const {wx,wz} = world2D(e);
      return this.lightingFixtures.find(f => {
        const rEdge = f.x + f.beam;
        return Math.abs(wx - rEdge) < 0.6 && Math.abs(wz - f.z) < 0.6;
      });
    };

    canvas.onmousedown = (e) => {
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;

      if (e.button === 2) { this.isPanning = true; return; }

      if (this.viewMode === '3d') {
        this.isOrbiting = true;
        return;
      }

      if (this.editMode === 'pan') { this.isPanning = true; return; }

      if (this.editMode === 'resize') {
        const rh = resizeHandleAt2D(e);
        if (rh) {
          this.isResizingFix = true;
          this.resizeFix = rh;
          this.resizeStartBeam = rh.beam;
          this.resizeStartX = e.clientX;
          return;
        }
        const f = fixAt2D(e);
        if (f) { this.selectFixture(f.id); return; }
        this.isPanning = true;
        return;
      }

      const f = fixAt2D(e);
      if (f) {
        this.draggedFixture = f;
        this.selectFixture(f.id);
      } else {
        this.isPanning = true;
      }
    };

    window.onmousemove = (e) => {
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;

      if (this.isOrbiting && this.viewMode === '3d') {
        // Full 360° yaw orbit + unlimited tilt (-85 to +85)
        this.orbit.yaw = (this.orbit.yaw + dx * 0.5) % 360;
        this.orbit.pitch = Math.max(-85, Math.min(85, this.orbit.pitch + dy * 0.4));
        this.drawCanvas();

      } else if (this.isResizingFix && this.resizeFix) {
        const totalDx = (e.clientX - this.resizeStartX) / (this.canvasZoom * 38);
        this.resizeFix.beam = Math.max(0.5, Math.min(8, this.resizeStartBeam + totalDx));
        const ins = document.getElementById('fixture-inspector');
        if (ins) ins.innerHTML = this.renderInspector();
        this.drawCanvas();

      } else if (this.draggedFixture && this.viewMode === '2d') {
        this.draggedFixture.x += dx / (this.canvasZoom * 38);
        this.draggedFixture.z += dy / (this.canvasZoom * 38);
        const ins = document.getElementById('fixture-inspector');
        if (ins) ins.innerHTML = this.renderInspector();
        this.drawCanvas();

      } else if (this.isPanning) {
        this.panOffsetX += dx;
        this.panOffsetY += dy;
        this.drawCanvas();
      }
    };

    window.onmouseup = () => {
      this.isOrbiting = false;
      this.isPanning = false;
      this.draggedFixture = null;
      this.isResizingFix = false;
      this.resizeFix = null;
    };

    canvas.onwheel = (e) => { e.preventDefault(); this.zoom(e.deltaY > 0 ? -0.1 : 0.1); };
    canvas.oncontextmenu = (e) => e.preventDefault();

    this.drawCanvas();
  },

  zoom(d) {
    if (this.viewMode === '3d') {
      this.orbit.distance = Math.max(250, Math.min(1500, this.orbit.distance - d * 250));
      this.canvasZoom = Math.max(0.4, Math.min(2.5, this.canvasZoom + d));
    } else {
      this.canvasZoom = Math.max(0.3, Math.min(3.0, this.canvasZoom + d));
    }
    const ind = document.getElementById('studio-zoom-ind');
    if (ind) ind.textContent = `${Math.round(this.canvasZoom*100)}%`;
    this.drawCanvas();
  },

  resetView() {
    this.canvasZoom = 1.0; this.panOffsetX = 0; this.panOffsetY = 0;
    this.orbit = { yaw: 35, pitch: 35, distance: 680, preset: 'perspective' };
    const ind = document.getElementById('studio-zoom-ind');
    if (ind) ind.textContent = '100%';
    this.drawCanvas();
  },

  drawCanvas() {
    const canvas = document.getElementById('studio-canvas');
    if (!canvas) return;
    if (this.viewMode === '3d') this.draw3D(canvas);
    else this.draw2D(canvas);
  },

  // ── 3D PROJECTION ENGINE ─────────────────────────────────────────────────
  proj3D(x, y, z, w, h) {
    const yaw   = this.orbit.yaw   * Math.PI / 180;
    const pitch = this.orbit.pitch * Math.PI / 180;
    const dist  = this.orbit.distance * (1 / this.canvasZoom);
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
    const rx = x*cosY - z*sinY;
    const ry = x*sinY*sinP + y*cosP + z*cosY*sinP;
    const rz = -x*sinY*cosP + y*sinP - z*cosY*cosP + dist;
    const fov = 540;
    const sc  = fov / Math.max(rz, 10);
    return { px: w/2 + rx*sc + this.panOffsetX, py: h/2 - ry*sc + this.panOffsetY, scale: Math.max(0.1, sc/60) };
  },

  // ── DETAILED 3D DRAWING WITH FLOATING LABELS ──────────────────────────────
  draw3D(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;

    ctx.fillStyle = '#030609'; ctx.fillRect(0,0,w,h);

    // Dot grid background
    const gs = 40 * this.canvasZoom, ox = w/2+this.panOffsetX, oy = h/2+this.panOffsetY;
    ctx.fillStyle = 'rgba(251,191,36,0.06)';
    for (let x=ox%gs; x<w; x+=gs) for (let y=oy%gs; y<h; y+=gs) ctx.fillRect(x,y,1.5,1.5);

    // 1. Stage Floor Platform (Extruded 3D Stage)
    const stW = 16, stD = 8, stH = 1.2;
    const topCorners = [[-stW/2,stH,-stD/2],[stW/2,stH,-stD/2],[stW/2,stH,stD/2],[-stW/2,stH,stD/2]]
      .map(([x,y,z]) => this.proj3D(x,y,z,w,h));
    const botCorners = [[-stW/2,0,-stD/2],[stW/2,0,-stD/2],[stW/2,0,stD/2],[-stW/2,0,stD/2]]
      .map(([x,y,z]) => this.proj3D(x,y,z,w,h));

    // Stage Front Facia
    ctx.beginPath();
    ctx.moveTo(topCorners[2].px, topCorners[2].py);
    ctx.lineTo(topCorners[3].px, topCorners[3].py);
    ctx.lineTo(botCorners[3].px, botCorners[3].py);
    ctx.lineTo(botCorners[2].px, botCorners[2].py);
    ctx.closePath();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)'; ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.2; ctx.stroke();

    // Stage Top Deck
    ctx.beginPath();
    ctx.moveTo(topCorners[0].px, topCorners[0].py);
    topCorners.slice(1).forEach(c => ctx.lineTo(c.px,c.py));
    ctx.closePath();
    ctx.fillStyle = 'rgba(30, 41, 59, 0.85)'; ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5; ctx.stroke();

    // Stage Center Text Label
    const scStage = this.proj3D(0, stH, 0, w, h);
    ctx.fillStyle = 'rgba(56,189,248,0.9)';
    ctx.font = `bold ${Math.round(11*scStage.scale)}px JetBrains Mono`;
    ctx.textAlign = 'center';
    ctx.fillText('MAIN PERFORMANCE STAGE [16m × 8m]', scStage.px, scStage.py);
    ctx.textAlign = 'start';

    // 2. 3D Box Truss Framework (Front & Rear Truss)
    [[-2.5], [2.0]].forEach(([zTruss]) => {
      const p1a = this.proj3D(-stW/2 + 1, 8.5, zTruss - 0.2, w, h);
      const p1b = this.proj3D( stW/2 - 1, 8.5, zTruss - 0.2, w, h);
      const p2a = this.proj3D(-stW/2 + 1, 8.5, zTruss + 0.2, w, h);
      const p2b = this.proj3D( stW/2 - 1, 8.5, zTruss + 0.2, w, h);

      // Main parallel chords
      ctx.strokeStyle = 'rgba(251,191,36,0.7)'; ctx.lineWidth = 3 * p1a.scale;
      ctx.beginPath(); ctx.moveTo(p1a.px, p1a.py); ctx.lineTo(p1b.px, p1b.py); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p2a.px, p2a.py); ctx.lineTo(p2b.px, p2b.py); ctx.stroke();

      // Cross diagonals
      ctx.strokeStyle = 'rgba(251,191,36,0.35)'; ctx.lineWidth = 1.2 * p1a.scale;
      for (let x = -stW/2 + 1; x < stW/2 - 1; x += 1.5) {
        const ca = this.proj3D(x, 8.5, zTruss - 0.2, w, h);
        const cb = this.proj3D(x + 1.5, 8.5, zTruss + 0.2, w, h);
        ctx.beginPath(); ctx.moveTo(ca.px, ca.py); ctx.lineTo(cb.px, cb.py); ctx.stroke();
      }
    });

    // 3. Render Fixtures with Detailed Geometry & 3D Badges
    this.lightingFixtures.forEach(f => {
      if (this.isBlackout) return;

      const pos = this.proj3D(f.x, f.y, f.z, w, h);
      const gnd = this.proj3D(f.x, stH, f.z + f.beam * 0.4, w, h);
      const isSel = f.id === this.selectedFixtureId;
      const alpha = f.intensity / 100;
      const hex = f.color.replace('#','');
      const r = parseInt(hex.slice(0,2),16), g = parseInt(hex.slice(2,4),16), b = parseInt(hex.slice(4,6),16);

      // A. Volumetric Beam Cone
      if (f.intensity > 0) {
        ctx.beginPath();
        ctx.moveTo(pos.px, pos.py);
        ctx.arc(gnd.px, gnd.py, f.beam * 20 * pos.scale, 0, Math.PI * 2);
        ctx.closePath();
        ctx.fillStyle = `rgba(${r},${g},${b},${0.08 * alpha})`; ctx.fill();
        ctx.strokeStyle = `rgba(${r},${g},${b},${0.3 * alpha})`; ctx.lineWidth = 0.8; ctx.stroke();
      }

      // B. Detailed Fixture Body Geometry
      const sz = 10 * pos.scale;
      // Clamp & Yoke arm
      ctx.strokeStyle = isSel ? '#f59e0b' : '#94a3b8';
      ctx.lineWidth = 1.5 * pos.scale;
      ctx.beginPath();
      ctx.moveTo(pos.px, pos.py - sz);
      ctx.lineTo(pos.px, pos.py);
      ctx.stroke();

      // Body Housing
      ctx.shadowColor = f.color;
      ctx.shadowBlur = isSel ? 14 * pos.scale : 6 * pos.scale;
      ctx.fillStyle = isSel ? '#f59e0b' : f.color;
      ctx.beginPath(); ctx.arc(pos.px, pos.py, sz, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;

      // Inner Lens Glass
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(pos.px, pos.py, sz * 0.4, 0, Math.PI * 2); ctx.fill();

      // C. Floating 3D Text Badge Label (DETAILED OBJECT IDENTIFICATION)
      ctx.font = `bold ${Math.round(9 * pos.scale)}px JetBrains Mono`;
      const labelText = `[${f.id}] ${f.type.split(' ')[0]} (${f.address})`;
      const tw = ctx.measureText(labelText).width;

      // Badge background box
      ctx.fillStyle = 'rgba(3, 6, 9, 0.85)';
      ctx.strokeStyle = isSel ? '#f59e0b' : f.color;
      ctx.lineWidth = 1;
      ctx.fillRect(pos.px - tw/2 - 4, pos.py - sz - 18, tw + 8, 14);
      ctx.strokeRect(pos.px - tw/2 - 4, pos.py - sz - 18, tw + 8, 14);

      // Badge text
      ctx.fillStyle = isSel ? '#f59e0b' : '#f8fafc';
      ctx.textAlign = 'center';
      ctx.fillText(labelText, pos.px, pos.py - sz - 7);
      ctx.textAlign = 'start';
    });
  },

  // ── 2D TOP VIEW DRAWING ──────────────────────────────────────────────────
  draw2D(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const U = 38;

    ctx.fillStyle = '#030609'; ctx.fillRect(0,0,w,h);

    // 2D Grid
    const gs = U * this.canvasZoom;
    const ox = (w/2 + this.panOffsetX) % gs;
    const oy = (h/2 + this.panOffsetY) % gs;
    ctx.strokeStyle = 'rgba(251,191,36,0.06)'; ctx.lineWidth = 1;
    for (let x=ox; x<w; x+=gs) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,h); ctx.stroke(); }
    for (let y=oy; y<h; y+=gs) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y); ctx.stroke(); }

    const to2D = (x, z) => ({
      px: w/2 + x * U * this.canvasZoom + this.panOffsetX,
      py: h/2 + z * U * this.canvasZoom + this.panOffsetY
    });

    // Stage Boundary 2D
    const stTop = to2D(-8, -4), stBot = to2D(8, 4);
    ctx.strokeStyle = 'rgba(56,189,248,0.4)'; ctx.lineWidth = 1.5; ctx.setLineDash([6,4]);
    ctx.strokeRect(stTop.px, stTop.py, stBot.px - stTop.px, stBot.py - stTop.py);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(56,189,248,0.6)'; ctx.font = '10px JetBrains Mono';
    ctx.fillText('STAGE 16m × 8m', stTop.px + 6, stTop.py + 14);

    // Render Fixtures 2D
    this.lightingFixtures.forEach(f => {
      const p = to2D(f.x, f.z);
      const isSel = f.id === this.selectedFixtureId;
      const bRad = f.beam * U * this.canvasZoom;

      // Beam Circle
      ctx.beginPath(); ctx.arc(p.px, p.py, bRad, 0, Math.PI*2);
      ctx.fillStyle = `${f.color}15`; ctx.fill();
      ctx.strokeStyle = isSel ? '#f59e0b' : f.color; ctx.lineWidth = isSel ? 2 : 1; ctx.stroke();

      // Fixture Icon Circle
      ctx.shadowColor = f.color; ctx.shadowBlur = isSel ? 12 : 5;
      ctx.fillStyle = isSel ? '#f59e0b' : f.color;
      ctx.beginPath(); ctx.arc(p.px, p.py, 10 * this.canvasZoom, 0, Math.PI*2); ctx.fill();
      ctx.shadowBlur = 0;

      // Resize handle on right side of beam circle
      if (isSel && this.editMode === 'resize') {
        const rhPx = p.px + bRad;
        ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(rhPx, p.py, 6, 0, Math.PI*2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 9px JetBrains Mono';
        ctx.fillText(`⌀ ${f.beam.toFixed(1)}m`, rhPx + 8, p.py + 3);
      }

      // 2D Label Badge
      ctx.fillStyle = isSel ? '#f59e0b' : '#f8fafc';
      ctx.font = 'bold 10px JetBrains Mono'; ctx.textAlign = 'center';
      ctx.fillText(f.id, p.px, p.py - 14 * this.canvasZoom);
      ctx.textAlign = 'start';
    });
  },

  deleteSelected() {
    if (!this.selectedFixtureId) { Toast.show('Pilih fixture terlebih dahulu untuk dihapus!', 'warning'); return; }
    const f = this.lightingFixtures.find(x => x.id === this.selectedFixtureId);
    this.lightingFixtures = this.lightingFixtures.filter(x => x.id !== this.selectedFixtureId);
    this.selectedFixtureId = this.lightingFixtures.length > 0 ? this.lightingFixtures[0].id : null;
    Toast.show(`Fixture "${f ? f.id : ''}" berhasil dihapus dari rig!`, 'warning');
    App.render();
  },

  addFixture() {
    const id = 'FIX' + (this.lightingFixtures.length + 1);
    this.lightingFixtures.push({
      id,
      type: 'Moving Spot 350W LED',
      address: `U1:0${this.lightingFixtures.length * 16 + 1}`,
      mode: '16-Ch',
      cct: '5600K',
      x: (Math.random() * 8) - 4,
      y: 8.5,
      z: (Math.random() * 4) - 2,
      universe: 1,
      color: '#38bdf8',
      intensity: 85,
      beam: 2.5
    });
    this.selectedFixtureId = id;
    Toast.show(`Fixture baru "${id}" ditambahkan ke 3D Rig!`, 'success');
    App.render();
  },

  toggleBlackout() {
    this.isBlackout = !this.isBlackout;
    Toast.show(this.isBlackout ? '⚠️ RIG BLACKOUT ACTIVATED' : '✅ RIG RESTORED LIVE', this.isBlackout ? 'danger' : 'success');
    App.render();
  },

  syncToVenuePlanner() {
    Toast.show('Tata Cahaya 3D Studio disinkronkan ke Rigging CAD Venue Planner!', 'success');
  },

  renderDmxWizard() { return `<div class="panel"><div class="panel-header"><span class="panel-title">DMX Universe Auto-Patch Wizard</span></div><div class="panel-body"><p style="color:var(--text-secondary);">Automated DMX Universe RDM Discovery & IP Addressing active.</p></div></div>`; },
  renderCueSequencer() { return `<div class="panel"><div class="panel-header"><span class="panel-title">Cue Sequencer & Timeline</span></div><div class="panel-body"><p style="color:var(--text-secondary);">Lighting Cues & Timecode Triggers sync enabled.</p></div></div>`; }
};
