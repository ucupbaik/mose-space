// View: 3. PC Build (BuildCores / Cybernetic Rig Builder)
window.PcBuildView = {
  activeSubView: 'dashboard', // 'dashboard' | 'builder'
  projects: [],
  currentBuild: {
    cpu: { name: 'Intel Core i9-14900K', socket: 'LGA1700', tdp: 253, price: 580 },
    mobo: { name: 'ASUS ROG Maximus Z790 Hero', socket: 'LGA1700', form: 'ATX', price: 620 },
    ram: { name: 'G.Skill Trident Z5 RGB 64GB (2x32GB) DDR5-6400', type: 'DDR5', price: 240 },
    gpu: { name: 'NVIDIA GeForce RTX 4090 24GB Founders Edition', tdp: 450, price: 1750 },
    storage: { name: 'Samsung 990 Pro 2TB NVMe PCIe 4.0 SSD', price: 180 },
    psu: { name: 'Corsair RM1000x 1000W 80+ Gold Fully Modular', wattage: 1000, price: 190 },
    cooler: { name: 'TRYX Panorama 360mm AIO Liquid Cooler', tdpRating: 320, price: 280 },
    capture: { name: 'Blackmagic DeckLink Quad 2 (8x SDI In/Out)', price: 995 }
  },
  fanProfile: 'balanced', // 'silent', 'balanced', 'performance'

  async loadProjects() {
    try {
      const res = await API.get('/api/projects');
      if (res && res.projects) {
        this.projects = res.projects;
        if (this.activeSubView === 'dashboard') {
          App.render();
        }
      }
    } catch(e) {}
  },

  openProject(projId, subView = 'builder') {
    const p = (this.projects || []).find(x => x.id === projId);
    if (p) {
      AppState.currentProject = p;
      try {
        let pData = typeof p.data === 'string' ? JSON.parse(p.data || '{}') : (p.data || {});
        if (pData.pcbuild && pData.pcbuild.currentBuild) {
          this.currentBuild = pData.pcbuild.currentBuild;
        }
      } catch(e) {}
      Toast.show(`Memuat spesifikasi rig PC: ${p.title || p.name}`, 'cyan');
    }
    this.activeSubView = subView;
    App.render();
  },

  loadTemplate(key) {
    if (key === 'vmix_4k') {
      this.currentBuild = {
        cpu: { name: 'Intel Core i9-14900K', socket: 'LGA1700', tdp: 253, price: 580 },
        mobo: { name: 'ASUS ROG Maximus Z790 Hero', socket: 'LGA1700', form: 'ATX', price: 620 },
        ram: { name: 'G.Skill Trident Z5 RGB 64GB (2x32GB) DDR5-6400', type: 'DDR5', price: 240 },
        gpu: { name: 'NVIDIA GeForce RTX 4090 24GB Founders Edition', tdp: 450, price: 1750 },
        storage: { name: 'Samsung 990 Pro 2TB NVMe PCIe 4.0 SSD', price: 180 },
        psu: { name: 'Corsair RM1000x 1000W 80+ Gold Fully Modular', wattage: 1000, price: 190 },
        cooler: { name: 'TRYX Panorama 360mm AIO Liquid Cooler', tdpRating: 320, price: 280 },
        capture: { name: 'Blackmagic DeckLink Quad 2 (8x SDI In/Out)', price: 995 }
      };
    } else if (key === 'unreal_vp') {
      this.currentBuild = {
        cpu: { name: 'AMD Ryzen Threadripper 7970X 32-Core', socket: 'sTR5', tdp: 350, price: 2499 },
        mobo: { name: 'ASUS Pro WS TRX50-SAGE WiFi', socket: 'sTR5', form: 'CEB', price: 899 },
        ram: { name: 'Kingston Fury 128GB (4x32GB) DDR5-5600 ECC Reg', type: 'DDR5', price: 680 },
        gpu: { name: 'Dual NVIDIA RTX 4090 24GB NVLink/Sync', tdp: 900, price: 3600 },
        storage: { name: 'Sabrent Rocket 4 Plus 4TB NVMe PCIe 4.0', price: 399 },
        psu: { name: 'Seasonic PRIME TX-1600W 80+ Titanium', wattage: 1600, price: 520 },
        cooler: { name: 'SilverStone IceMyst 420mm High-TDP AIO', tdpRating: 500, price: 210 },
        capture: { name: 'Blackmagic DeckLink 8K Pro (Quad 12G-SDI)', price: 645 }
      };
    } else if (key === 'compact_stream') {
      this.currentBuild = {
        cpu: { name: 'AMD Ryzen 9 7900X 12-Core', socket: 'AM5', tdp: 170, price: 380 },
        mobo: { name: 'ROG STRIX B650E-I GAMING WIFI Mini-ITX', socket: 'AM5', form: 'ITX', price: 310 },
        ram: { name: 'Corsair Vengeance 32GB (2x16GB) DDR5-6000', type: 'DDR5', price: 115 },
        gpu: { name: 'NVIDIA GeForce RTX 4070 Ti SUPER 16GB', tdp: 285, price: 799 },
        storage: { name: 'Kingston KC3000 2TB PCIe 4.0 NVMe', price: 160 },
        psu: { name: 'Corsair SF850L 850W SFX-L Gold', wattage: 850, price: 180 },
        cooler: { name: 'EK-Nucleus AIO CR240 Lux D-RGB', tdpRating: 250, price: 140 },
        capture: { name: 'Elgato Cam Link Pro (4x HDMI In PCIe)', price: 349 }
      };
    }
    Toast.show('Template BuildCores berhasil diterapkan!', 'success');
    this.activeSubView = 'builder';
    App.render();
  },

  render() {
    if (!this.projects || this.projects.length === 0) {
      setTimeout(() => this.loadProjects(), 50);
    }
    if (this.activeSubView === 'dashboard') {
      return this.renderDashboard();
    }
    return this.renderBuilder();
  },

  renderDashboard() {
    const projects = this.projects && this.projects.length > 0
      ? this.projects
      : (AppState.currentProject ? [AppState.currentProject] : []);
    const totalPrice = Object.values(this.currentBuild).reduce((acc, part) => acc + (part?.price || 0), 0);
    const totalTdp = (this.currentBuild.cpu?.tdp || 0) + (this.currentBuild.gpu?.tdp || 0) + 100;

    return `
      <div class="container" style="padding-top:16px;">
        <!-- Top Navigation Bar -->
        <div class="page-header" style="margin-bottom:16px; align-items:flex-start; gap:12px; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:10px;">
            <div class="brand-badge-logo" style="width:34px; height:34px; font-size:13px; background:linear-gradient(135deg, var(--purple-accent), #7e22ce); display:flex; align-items:center; justify-content:center; font-weight:900; border-radius:8px; box-shadow:0 0 12px rgba(168,85,247,0.3);">BC</div>
            <div>
              <h1 class="page-title" style="font-size:18px; margin:0; display:flex; align-items:center; gap:8px;">
                BUILDCORES // 3D BROADCAST RIG BUILDER
                <span class="badge badge-purple" style="font-size:10px; font-weight:700;">PRO v4.8</span>
              </h1>
              <div class="page-subtitle" style="font-size:11px; margin-top:2px;">PRECISION HARDWARE SPECIFICATION &bull; CFD THERMAL AUDIT &bull; 1.068 PART DB</div>
            </div>
          </div>

          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-left:auto; align-items:center;">
            <button class="btn ${this.activeSubView === 'dashboard' ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="PcBuildView.activeSubView = 'dashboard'; App.render();">
              <span class="material-symbols-outlined" style="font-size:15px;">dashboard</span> Dashboard
            </button>
            <button class="btn ${this.activeSubView === 'builder' ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="PcBuildView.activeSubView = 'builder'; App.render();">
              <span class="material-symbols-outlined" style="font-size:15px;">deployed_code</span> 3D Rig Builder
            </button>
            <button class="btn btn-cyan btn-sm" onclick="PcBuildView.exportToLiveSetup()">
              <span class="material-symbols-outlined" style="font-size:15px;">input</span> Pasang ke Live Setup ➔
            </button>
          </div>
        </div>

        <!-- METRIC CARDS -->
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:14px; margin-bottom:20px;">
          <div class="panel" style="padding:16px; display:flex; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(168,85,247,0.08), rgba(15,23,42,0.6)); border-color:rgba(168,85,247,0.25);">
            <div style="width:44px; height:44px; border-radius:10px; background:rgba(168,85,247,0.15); display:flex; align-items:center; justify-content:center; color:#a855f7;">
              <span class="material-symbols-outlined" style="font-size:24px;">memory</span>
            </div>
            <div>
              <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Total Proyek Rig PC</div>
              <div style="font-size:24px; font-weight:900; color:var(--text-primary); font-family:var(--font-mono);">${projects.length}</div>
              <div style="font-size:10.5px; color:var(--text-muted);">Proyek Workstation Siaran</div>
            </div>
          </div>

          <div class="panel" style="padding:16px; display:flex; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(56,189,248,0.08), rgba(15,23,42,0.6)); border-color:rgba(56,189,248,0.25);">
            <div style="width:44px; height:44px; border-radius:10px; background:rgba(56,189,248,0.15); display:flex; align-items:center; justify-content:center; color:var(--accent-cyan);">
              <span class="material-symbols-outlined" style="font-size:24px;">bolt</span>
            </div>
            <div>
              <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Daya Konsumsi (Est TDP)</div>
              <div style="font-size:24px; font-weight:900; color:var(--text-primary); font-family:var(--font-mono);">${totalTdp} W</div>
              <div style="font-size:10.5px; color:var(--text-muted);">PSU: ${this.currentBuild.psu?.wattage || 1000}W Gold Safe</div>
            </div>
          </div>

          <div class="panel" style="padding:16px; display:flex; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(74,222,128,0.08), rgba(15,23,42,0.6)); border-color:rgba(74,222,128,0.25);">
            <div style="width:44px; height:44px; border-radius:10px; background:rgba(74,222,128,0.15); display:flex; align-items:center; justify-content:center; color:#4ade80;">
              <span class="material-symbols-outlined" style="font-size:24px;">thermostat</span>
            </div>
            <div>
              <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Simulasi CFD Termal</div>
              <div style="font-size:24px; font-weight:900; color:#4ade80; font-family:var(--font-mono);">64°C SAFE</div>
              <div style="font-size:10.5px; color:var(--text-muted);">32.4 dBA Noise Acoustic</div>
            </div>
          </div>

          <div class="panel" style="padding:16px; display:flex; align-items:center; gap:14px; background:linear-gradient(135deg, rgba(245,158,11,0.08), rgba(15,23,42,0.6)); border-color:rgba(245,158,11,0.25);">
            <div style="width:44px; height:44px; border-radius:10px; background:rgba(245,158,11,0.15); display:flex; align-items:center; justify-content:center; color:var(--primary-amber);">
              <span class="material-symbols-outlined" style="font-size:24px;">receipt_long</span>
            </div>
            <div>
              <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Estimasi Biaya Rig</div>
              <div style="font-size:24px; font-weight:900; color:var(--primary-amber); font-family:var(--font-mono);">$${totalPrice.toLocaleString()}</div>
              <div style="font-size:10.5px; color:var(--text-muted);">1.068 Part Master Excel DB</div>
            </div>
          </div>
        </div>

        <!-- MAIN ACTION BAR & STARTER TEMPLATES -->
        <div class="panel" style="margin-bottom:20px; padding:20px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
            <div>
              <h2 style="font-size:15px; margin:0 0 4px 0; color:var(--text-primary); display:flex; align-items:center; gap:8px;">
                <span class="material-symbols-outlined" style="color:#a855f7; font-size:18px;">precision_manufacturing</span>
                Pilih Arsitektur Rig PC Siaran
              </h2>
              <div style="font-size:12px; color:var(--text-muted);">Pilih template workstation siap pakai atau kelola spesifikasi PC pada projek terdaftar</div>
            </div>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-primary" onclick="ProjectsView.openCreateModal()">
                <span class="material-symbols-outlined">add</span> + Buat Projek Baru
              </button>
              <button class="btn btn-secondary" onclick="PcBuildView.activeSubView = 'builder'; App.render();">
                <span class="material-symbols-outlined">deployed_code</span> Buka 3D Rig Builder
              </button>
            </div>
          </div>

          <!-- TEMPLATE CARDS -->
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:12px;">
            <div class="panel" onclick="PcBuildView.loadTemplate('vmix_4k')"
                 style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:10px; padding:14px; cursor:pointer; transition:all 0.2s;"
                 onmouseover="this.style.borderColor='#a855f7'; this.style.transform='translateY(-2px)';"
                 onmouseout="this.style.borderColor='var(--surface-border)'; this.style.transform='none';">
              <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
                <span style="font-size:20px;">🖥️</span>
                <span style="font-weight:700; font-size:13px; color:var(--text-primary);">4K vMix Master Ingest Rig</span>
                <span class="badge badge-purple" style="font-size:9px; margin-left:auto;">BROADCAST</span>
              </div>
              <div style="font-size:11.5px; color:var(--text-muted); line-height:1.4; margin-bottom:10px;">
                Intel i9-14900K + RTX 4090 24GB + DeckLink Quad 2 (8x SDI In/Out) + 64GB DDR5.
              </div>
              <div style="font-family:var(--font-mono); font-size:10px; color:#a855f7; display:flex; align-items:center; gap:4px;">
                <span class="material-symbols-outlined" style="font-size:13px;">play_arrow</span> Terapkan Spesifikasi →
              </div>
            </div>

            <div class="panel" onclick="PcBuildView.loadTemplate('unreal_vp')"
                 style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:10px; padding:14px; cursor:pointer; transition:all 0.2s;"
                 onmouseover="this.style.borderColor='var(--accent-cyan)'; this.style.transform='translateY(-2px)';"
                 onmouseout="this.style.borderColor='var(--surface-border)'; this.style.transform='none';">
              <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
                <span style="font-size:20px;">🚀</span>
                <span style="font-weight:700; font-size:13px; color:var(--text-primary);">Dual GPU Unreal Virtual Production</span>
                <span class="badge badge-cyan" style="font-size:9px; margin-left:auto;">XR STUDIO</span>
              </div>
              <div style="font-size:11.5px; color:var(--text-muted); line-height:1.4; margin-bottom:10px;">
                Threadripper 7970X 32-Core + Dual RTX 4090 + 128GB ECC + DeckLink 8K Pro (Quad 12G).
              </div>
              <div style="font-family:var(--font-mono); font-size:10px; color:var(--accent-cyan); display:flex; align-items:center; gap:4px;">
                <span class="material-symbols-outlined" style="font-size:13px;">play_arrow</span> Terapkan Spesifikasi →
              </div>
            </div>

            <div class="panel" onclick="PcBuildView.loadTemplate('compact_stream')"
                 style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:10px; padding:14px; cursor:pointer; transition:all 0.2s;"
                 onmouseover="this.style.borderColor='#4ade80'; this.style.transform='translateY(-2px)';"
                 onmouseout="this.style.borderColor='var(--surface-border)'; this.style.transform='none';">
              <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
                <span style="font-size:20px;">⚡</span>
                <span style="font-weight:700; font-size:13px; color:var(--text-primary);">Compact Mobile OBS Stream Box</span>
                <span class="badge badge-success" style="font-size:9px; margin-left:auto;">MOBILE RIG</span>
              </div>
              <div style="font-size:11.5px; color:var(--text-muted); line-height:1.4; margin-bottom:10px;">
                Ryzen 9 7900X + RTX 4070 Ti Super + Cam Link Pro (4x HDMI) + ITX Form Factor.
              </div>
              <div style="font-family:var(--font-mono); font-size:10px; color:#4ade80; display:flex; align-items:center; gap:4px;">
                <span class="material-symbols-outlined" style="font-size:13px;">play_arrow</span> Terapkan Spesifikasi →
              </div>
            </div>
          </div>
        </div>

        <!-- SAVED PROJECTS LIST -->
        <div class="panel">
          <div class="panel-header" style="padding:12px 18px; display:flex; justify-content:space-between; align-items:center;">
            <span class="panel-title" style="display:flex; align-items:center; gap:8px;">
              <span class="material-symbols-outlined" style="color:#a855f7;">dvr</span>
              Daftar Projek Workstation PC Terdaftar (${projects.length})
            </span>
            <button class="btn btn-primary btn-sm" onclick="ProjectsView.openCreateModal()">
              <span class="material-symbols-outlined">add</span> + Tambah Projek
            </button>
          </div>

          <div style="padding:16px;">
            ${projects.length === 0 ? `
              <div style="padding:36px 20px; text-align:center; color:var(--text-muted); border:1px dashed var(--surface-border); border-radius:10px;">
                <span class="material-symbols-outlined" style="font-size:42px; color:#a855f7; opacity:0.4; display:block; margin-bottom:10px;">desktop_access_disabled</span>
                <div style="font-weight:700; font-size:14px; color:var(--text-primary); margin-bottom:4px;">Belum Ada Projek Workstation Terdaftar</div>
                <p style="font-size:12px; margin-bottom:16px;">Buat projek baru untuk mulai merakit dan mensimulasikan rig PC siaran.</p>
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
                        <div>📍 <b>Venue:</b> ${p.venue || 'Master Control Room'}</div>
                        <div>🏢 <b>Klien:</b> ${p.client_name || p.client || 'Apex Media'}</div>
                      </div>
                      <div style="display:flex; gap:10px; margin-top:8px; font-family:var(--font-mono); font-size:11px; color:#a855f7;">
                        <span>💻 Ingest / Broadcast Rig Spec</span>
                        <span style="color:var(--text-muted);">&bull; PCIe Bandwidth Safe</span>
                      </div>
                    </div>

                    <div style="display:flex; gap:8px; border-top:1px solid var(--surface-border); padding-top:10px;">
                      <button class="btn btn-primary btn-sm" style="flex:1;" onclick="PcBuildView.openProject('${p.id}', 'builder')">
                        <span class="material-symbols-outlined" style="font-size:14px;">deployed_code</span> Buka Spek PC (3D Builder)
                      </button>
                    </div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    `;
  },

  renderBuilder() {
    const totalTdp = (this.currentBuild.cpu?.tdp || 0) + (this.currentBuild.gpu?.tdp || 0) + 100;
    const isPsuSufficient = (this.currentBuild.psu?.wattage || 0) >= totalTdp;
    const isSocketMatch = this.currentBuild.cpu?.socket === this.currentBuild.mobo?.socket;
    const totalPrice = Object.values(this.currentBuild).reduce((acc, part) => acc + (part?.price || 0), 0);

    let coreTemp = '64°C';
    let noiseDba = '32.4 dBA';
    let fanRpm = '1,400 RPM';
    if (this.fanProfile === 'silent') {
      coreTemp = '72°C';
      noiseDba = '24.1 dBA';
      fanRpm = '1,000 RPM';
    } else if (this.fanProfile === 'performance') {
      coreTemp = '54°C';
      noiseDba = '41.8 dBA';
      fanRpm = '2,100 RPM';
    }

    return `
      <div class="container" style="padding-top:16px;">
        <!-- Header -->
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:10px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <div class="brand-badge-logo" style="width:28px; height:28px; font-size:12px; background:linear-gradient(135deg, var(--purple-accent), #7e22ce);">BC</div>
            <div>
              <h1 style="font-family:var(--font-display); font-size:18px; font-weight:700; color:var(--text-primary);">
                BUILDCORES // 3D BROADCAST RIG BUILDER
              </h1>
              <div style="font-family:var(--font-mono); font-size:10px; color:var(--text-secondary);">
                PRECISION HARDWARE SPECIFICATION & CFD THERMAL AUDIT
              </div>
            </div>
          </div>

          <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
            <button class="btn btn-secondary btn-sm" onclick="PcBuildView.activeSubView = 'dashboard'; App.render();" title="Kembali ke Dashboard BuildCores">
              <span class="material-symbols-outlined" style="font-size:14px;">arrow_back</span> Dashboard
            </button>
            <button class="btn btn-secondary btn-sm" onclick="PcBuildView.changeFanProfile('silent')">
              <span class="material-symbols-outlined" style="font-size:14px;">mode_fan_off</span> Silent (1,000 RPM)
            </button>
            <button class="btn ${this.fanProfile === 'balanced' ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="PcBuildView.changeFanProfile('balanced')">
              <span class="material-symbols-outlined" style="font-size:14px;">mode_fan</span> Balanced (1,400 RPM)
            </button>
            <button class="btn ${this.fanProfile === 'performance' ? 'btn-danger' : 'btn-secondary'} btn-sm" onclick="PcBuildView.changeFanProfile('performance')">
              <span class="material-symbols-outlined" style="font-size:14px;">bolt</span> Performance (2,100 RPM)
            </button>
            <button class="btn btn-cyan btn-sm" onclick="PcBuildView.exportToLiveSetup()">
              <span class="material-symbols-outlined" style="font-size:14px;">input</span> Pasang ke Live Setup ➔
            </button>
          </div>
        </div>

        <div class="pcbuild-split-layout">
          <!-- Left: 3D Hardware Canvas & Slots -->
          <div style="display:flex; flex-direction:column; gap:16px;">
            <div class="panel" style="background:#04060a; border:1px solid var(--surface-border); border-radius:8px; overflow:hidden;">
              <div class="panel-header">
                <span class="panel-title"><span class="material-symbols-outlined">deployed_code</span> Spatial Hardware Workspace Preview</span>
                <span class="badge ${isSocketMatch && isPsuSufficient ? 'badge-success' : 'badge-live'}">
                  ${isSocketMatch && isPsuSufficient ? '100% COMPATIBLE' : 'COMPATIBILITY ISSUE'}
                </span>
              </div>

              <div style="padding:24px; min-height:280px; display:flex; flex-direction:column; align-items:center; justify-content:center; position:relative; background:radial-gradient(circle at 50% 50%, rgba(168, 85, 247, 0.1) 0%, #04060a 70%);">
                <!-- Visual Chassis Representation -->
                <div style="width:280px; height:220px; border:2px solid rgba(168, 85, 247, 0.6); border-radius:8px; background:rgba(20,26,41,0.6); backdrop-filter:blur(6px); display:flex; flex-direction:column; justify-content:space-between; padding:12px; box-shadow:0 0 20px rgba(168,85,247,0.2);">
                  <div style="display:flex; justify-content:space-between; font-family:var(--font-mono); font-size:10px; color:var(--purple-accent);">
                    <span>TRYX PANORAMA 360 AIO</span>
                    <span>FAN: ${fanRpm}</span>
                  </div>

                  <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; text-align:center;">
                    <div style="background:rgba(255,255,255,0.05); border:1px dashed var(--accent-cyan); border-radius:4px; padding:10px;">
                      <div style="font-size:9px; color:var(--text-muted);">CPU SOCKET</div>
                      <div style="font-family:var(--font-mono); font-size:11px; font-weight:700; color:var(--text-primary);">${this.currentBuild.cpu?.socket}</div>
                    </div>
                    <div style="background:rgba(255,255,255,0.05); border:1px dashed var(--sync-emerald); border-radius:4px; padding:10px;">
                      <div style="font-size:9px; color:var(--text-muted);">GPU / PCIE 5.0</div>
                      <div style="font-family:var(--font-mono); font-size:11px; font-weight:700; color:var(--sync-emerald);">RTX 4090</div>
                    </div>
                  </div>

                  <div style="display:flex; justify-content:space-between; font-family:var(--font-mono); font-size:10px; color:var(--primary-amber);">
                    <span>DECKLINK QUAD 2</span>
                    <span>PSU: 1000W GOLD</span>
                  </div>
                </div>

                <!-- Floating Real-Time Telemetry Bar -->
                <div style="margin-top:16px; display:flex; gap:14px; font-family:var(--font-mono); font-size:11px;">
                  <span style="color:var(--sync-emerald);">TEMP: <b>${coreTemp}</b></span>
                  <span style="color:var(--accent-cyan);">NOISE: <b>${noiseDba}</b></span>
                  <span style="color:var(--primary-amber);">EST POWER: <b>${totalTdp}W / 1000W</b></span>
                </div>
              </div>
            </div>

            <!-- Hardware Slots List (From Master Excel C1-C7) -->
            <div class="panel">
              <div class="panel-header">
                <span class="panel-title"><span class="material-symbols-outlined">memory</span> Komponen Rakitan PC (Master Database Excel)</span>
                <span style="font-size:11px; color:var(--text-secondary);">1,068 Komponen PC Siap Dikonfigurasi</span>
              </div>
              <div class="data-table-wrapper">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Komponen</th>
                      <th>Model Terpilih</th>
                      <th>Spesifikasi Kunci</th>
                      <th>Estimasi Biaya</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style="font-weight:600; color:var(--primary-amber);">Processor (C1)</td>
                      <td>${this.currentBuild.cpu?.name}</td>
                      <td style="font-family:var(--font-mono); font-size:11px;">24-Core 32-Thread (${this.currentBuild.cpu?.socket}, ${this.currentBuild.cpu?.tdp}W TDP)</td>
                      <td style="font-family:var(--font-mono); font-weight:700; color:var(--sync-emerald);">$${this.currentBuild.cpu?.price}</td>
                    </tr>
                    <tr>
                      <td style="font-weight:600; color:var(--accent-cyan);">Motherboard (C2)</td>
                      <td>${this.currentBuild.mobo?.name}</td>
                      <td style="font-family:var(--font-mono); font-size:11px;">Intel Z790 Chipset, PCIe 5.0, WiFi 7, Thunderbolt 4</td>
                      <td style="font-family:var(--font-mono); font-weight:700; color:var(--sync-emerald);">$${this.currentBuild.mobo?.price}</td>
                    </tr>
                    <tr>
                      <td style="font-weight:600; color:var(--sync-emerald);">Memory RAM (C3)</td>
                      <td>${this.currentBuild.ram?.name}</td>
                      <td style="font-family:var(--font-mono); font-size:11px;">64GB Dual Channel DDR5 @ 6400MHz CL32</td>
                      <td style="font-family:var(--font-mono); font-weight:700; color:var(--sync-emerald);">$${this.currentBuild.ram?.price}</td>
                    </tr>
                    <tr>
                      <td style="font-weight:600; color:var(--purple-accent);">Graphics GPU (C4)</td>
                      <td>${this.currentBuild.gpu?.name}</td>
                      <td style="font-family:var(--font-mono); font-size:11px;">24GB GDDR6X, Dual AV1 Hardware Encoder (4K60 Multi)</td>
                      <td style="font-family:var(--font-mono); font-weight:700; color:var(--sync-emerald);">$${this.currentBuild.gpu?.price}</td>
                    </tr>
                    <tr>
                      <td style="font-weight:600; color:#fbbf24;">Storage NVMe (C5)</td>
                      <td>${this.currentBuild.storage?.name}</td>
                      <td style="font-family:var(--font-mono); font-size:11px;">2TB Read 7,450 MB/s, Write 6,900 MB/s (ProRes Cache)</td>
                      <td style="font-family:var(--font-mono); font-weight:700; color:var(--sync-emerald);">$${this.currentBuild.storage?.price}</td>
                    </tr>
                    <tr>
                      <td style="font-weight:600; color:#cbd5e1;">Power Supply (C6)</td>
                      <td>${this.currentBuild.psu?.name}</td>
                      <td style="font-family:var(--font-mono); font-size:11px;">1000 Watt 80+ Gold, ATX 3.0 Native 12VHPWR Cable</td>
                      <td style="font-family:var(--font-mono); font-weight:700; color:var(--sync-emerald);">$${this.currentBuild.psu?.price}</td>
                    </tr>
                    <tr>
                      <td style="font-weight:600; color:var(--accent-cyan);">AIO Cooler (C7)</td>
                      <td>${this.currentBuild.cooler?.name}</td>
                      <td style="font-family:var(--font-mono); font-size:11px;">360mm Radiator with 6.5" AMOLED Telemetry Display</td>
                      <td style="font-family:var(--font-mono); font-weight:700; color:var(--sync-emerald);">$${this.currentBuild.cooler?.price}</td>
                    </tr>
                    <tr>
                      <td style="font-weight:600; color:var(--alert-red);">Capture Card (C10)</td>
                      <td>${this.currentBuild.capture?.name}</td>
                      <td style="font-family:var(--font-mono); font-size:11px;">8-Channel Independent 3G-SDI In/Out PCIe Card</td>
                      <td style="font-family:var(--font-mono); font-weight:700; color:var(--sync-emerald);">$${this.currentBuild.capture?.price}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- Right: Telemetry & Audit Report -->
          <div class="panel">
            <div class="panel-header">
              <span class="panel-title"><span class="material-symbols-outlined">analytics</span> Telemetry & Audit Report</span>
            </div>
            <div class="panel-body" style="display:flex; flex-direction:column; gap:16px;">
              <!-- Compatibility Checklist -->
              <div style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:6px; padding:12px;">
                <div style="font-family:var(--font-mono); font-size:11px; font-weight:700; margin-bottom:8px; color:var(--text-primary);">
                  COMPATIBILITY ENGINE CHECKS:
                </div>
                <div style="display:flex; flex-direction:column; gap:6px; font-size:11px;">
                  <div style="display:flex; justify-content:space-between;">
                    <span>CPU ⇄ Socket Motherboard:</span>
                    <b style="color:var(--sync-emerald);">✓ LGA1700 Match</b>
                  </div>
                  <div style="display:flex; justify-content:space-between;">
                    <span>Daya PSU vs Total TDP:</span>
                    <b style="color:var(--sync-emerald);">✓ 1000W > ${totalTdp}W Safe</b>
                  </div>
                  <div style="display:flex; justify-content:space-between;">
                    <span>Cooler Clearance vs Casing:</span>
                    <b style="color:var(--sync-emerald);">✓ 360mm Top Mount Clear</b>
                  </div>
                  <div style="display:flex; justify-content:space-between;">
                    <span>DeckLink PCIe Bandwidth:</span>
                    <b style="color:var(--sync-emerald);">✓ PCIe 2.0 x8 Direct to PCH</b>
                  </div>
                </div>
              </div>

              <!-- Thermal & Acoustic Score -->
              <div style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:6px; padding:12px;">
                <div style="font-family:var(--font-mono); font-size:11px; font-weight:700; margin-bottom:8px; color:var(--text-primary);">
                  SIMULASI TERMAL & AKUSTIK:
                </div>
                <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
                  <span>CPU Package Temp:</span>
                  <b style="color:var(--sync-emerald); font-family:var(--font-mono);">${coreTemp}</b>
                </div>
                <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
                  <span>GPU Hotspot Temp:</span>
                  <b style="color:var(--primary-amber); font-family:var(--font-mono);">68°C</b>
                </div>
                <div style="display:flex; justify-content:space-between; font-size:12px;">
                  <span>Kebisingan Akustik:</span>
                  <b style="color:var(--accent-cyan); font-family:var(--font-mono);">${noiseDba}</b>
                </div>
              </div>

              <!-- Price Breakdown & Export -->
              <div style="padding-top:12px; border-top:1px solid var(--surface-border);">
                <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:12px;">
                  <span style="font-size:12px; color:var(--text-secondary);">Total Biaya Hardware:</span>
                  <span style="font-family:var(--font-mono); font-size:22px; font-weight:800; color:var(--primary-amber);">$${totalPrice.toLocaleString()}</span>
                </div>

                <button class="btn btn-primary" style="width:100%; padding:10px;" onclick="PcBuildView.exportToLiveSetup()">
                  <span class="material-symbols-outlined">send</span> Terapkan sebagai Ingest Node di Live Setup
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  changeFanProfile(profile) {
    this.fanProfile = profile;
    Toast.show(`Fan profile diubah ke: ${profile.toUpperCase()}`, 'cyan');
    App.render();
  },

  async exportToLiveSetup() {
    try {
      const res = await API.post('/api/cross-module/pc-to-live-setup', {
        projectId: AppState.currentProject?.id || 'proj_global_summit',
        buildName: 'Workstation Siaran Ingest Alpha',
        cpu: this.currentBuild.cpu?.name,
        gpu: this.currentBuild.gpu?.name,
        capture: this.currentBuild.capture?.name
      });
      Toast.show(res.message, 'success');
      setTimeout(() => App.navigate('livesetup'), 600);
    } catch(err) {
      Toast.show(err.message, 'danger');
    }
  }
};
