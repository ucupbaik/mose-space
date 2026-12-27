// View: Dashboard Utama
window.DashboardView = {
  async render() {
    const user = AppState.currentUser;
    if (!user) {
      return `
        <div class="container" style="text-align:center; padding:80px 20px;">
          <span class="material-symbols-outlined" style="font-size:64px; color:var(--primary-amber);">lock</span>
          <h1 style="font-family:var(--font-display); font-size:24px; color:var(--text-primary); margin-top:12px;">Sesi Belum Masuk</h1>
          <p style="color:var(--text-secondary); font-size:13px; margin:8px 0 20px;">Silakan masuk ke akun Anda terlebih dahulu untuk mengakses Dashboard Utama.</p>
          <button class="btn btn-primary" onclick="App.navigate('auth')">
            <span class="material-symbols-outlined">login</span> Masuk ke Akun
          </button>
        </div>
      `;
    }

    // Fetch active project from real database if not yet loaded in AppState
    if (!AppState.currentProject) {
      try {
        const res = await API.get('/api/projects');
        if (res && res.projects && res.projects.length > 0) {
          AppState.currentProject = res.projects[0];
        }
      } catch(e) {}
    }

    const project = AppState.currentProject;
    const hasProject = Boolean(project && (project.id || project.title));

    let projData = {};
    if (hasProject) {
      try {
        projData = typeof project.data === 'string' ? JSON.parse(project.data || '{}') : (project.data || {});
      } catch(e) { projData = {}; }
    }

    // Dynamic telemetry from real project data or clean neutral standby state (NO DUMMY DATA)
    const hasActiveTimer = Boolean(projData.stagetimer?.activeSession);
    const timerVal = hasActiveTimer 
      ? (projData.stagetimer.remainingSeconds ? Math.floor(projData.stagetimer.remainingSeconds / 60) + ':' + String(projData.stagetimer.remainingSeconds % 60).padStart(2, '0') : 'LIVE')
      : '00:00';
    const timerSub = hasActiveTimer ? `Sesi: <b>${projData.stagetimer.activeSession}</b>` : 'Tidak Ada Sesi Timer Berjalan';

    const camCount = projData.camplot?.cameras?.length || 0;
    const camVal = camCount > 0 ? `${camCount} CAM` : '0 CAM';
    const camSub = camCount > 0 ? `${camCount} Feed Kamera Dikonfigurasi` : 'Belum Ada Kamera Diplot';

    const danteCount = projData.livesetup?.routes?.length || 0;
    const danteVal = danteCount > 0 ? `${danteCount} ROUTES` : '0 CH';
    const danteSub = danteCount > 0 ? 'Matriks Sinyal Aktif' : 'Matriks Audio Standby';

    const pcVal = projData.pcbuild?.name ? 'RIG SIAP' : 'STANDBY';
    const pcSub = projData.pcbuild?.cpu ? `${projData.pcbuild.cpu}` : 'Hardware Siaran Siap Digunakan';

    return `
      <div class="container">
        <!-- Top Project Context Header -->
        <div class="panel" style="margin-bottom: 32px; border-left: 5px solid var(--primary-amber);">
          <div class="panel-body dash-project-banner" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:20px;">
            <div>
              <div style="display:flex; align-items:center; gap:10px; margin-bottom:6px;">
                <span class="badge ${hasProject ? 'badge-live' : 'badge-secondary'}">
                  ${hasProject ? '● LIVE PRODUCTION' : '○ STANDBY'}
                </span>
                <span style="font-family:var(--font-mono); font-size:11.5px; color:var(--text-secondary);">
                  PROJ-ID: <b>${hasProject ? (project.project_code || project.id) : 'BELUM ADA PROYEK'}</b>
                </span>
              </div>
              <h1 style="font-family:var(--font-display); font-size:24px; font-weight:700; color:var(--text-primary); letter-spacing:0.02em;">
                ${hasProject ? project.title : 'Belum Ada Proyek Aktif'}
              </h1>
              <div style="font-size:13px; color:var(--text-secondary); margin-top:6px; line-height:1.6;">
                ${hasProject ? `
                  Venue: <b>${project.venue || 'TBA'}</b> &nbsp;&bull;&nbsp; Klien: <b>${project.client_name || '-'}</b> &nbsp;&bull;&nbsp; Operator: <b style="color:var(--primary-amber);">${user.name} (${user.role.toUpperCase()})</b>
                ` : `
                  Pilih atau buat proyek baru untuk menghubungkan seluruh instrumen siaran.
                `}
              </div>
            </div>

            <div style="display:flex; gap:10px; align-items:center;">
              <button class="btn btn-primary" onclick="ProjectsView.openCreateModal()">
                <span class="material-symbols-outlined">add_box</span> + Proyek Baru
              </button>
              <button class="btn btn-secondary" onclick="App.navigate('projects')">
                <span class="material-symbols-outlined">folder_open</span> Ganti Proyek
              </button>
              ${user.role === 'admin' ? `
                <button class="btn btn-secondary" onclick="App.navigate('admin')">
                  <span class="material-symbols-outlined">admin_panel_settings</span> Konsol Admin
                </button>
              ` : ''}
            </div>

            <!-- 🕐 Real-time Google Synced Animated Clock Cards -->
            ${window.AnimatedClock ? AnimatedClock.getDashboardHtml() : `
              <div class="dash-clock-widget">
                <div class="dash-clock-digits" aria-label="Jam saat ini">
                  <span class="dcd-unit" id="dcd-H0"><span class="dcd-val">0</span></span>
                  <span class="dcd-unit" id="dcd-H1"><span class="dcd-val">0</span></span>
                  <span class="dcd-sep">:</span>
                  <span class="dcd-unit" id="dcd-M0"><span class="dcd-val">0</span></span>
                  <span class="dcd-unit" id="dcd-M1"><span class="dcd-val">0</span></span>
                  <span class="dcd-sep">:</span>
                  <span class="dcd-unit" id="dcd-S0"><span class="dcd-val">0</span></span>
                  <span class="dcd-unit" id="dcd-S1"><span class="dcd-val">0</span></span>
                </div>
                <div class="dash-clock-meta">
                  <span class="dash-clock-tz">WIB &mdash; UTC+7 Jakarta</span>
                  <span class="dash-clock-date" id="dash-clock-date-label">Memuat tanggal...</span>
                </div>
              </div>
            `}
          </div>
        </div>

        <!-- Telemetry Cards Bar (Real Data / Standby State) -->
        <div class="stat-grid">
          <!-- Timer Telemetry -->
          <div class="stat-card" style="border-top: 4px solid var(--alert-red); cursor:pointer;" onclick="App.navigate('stagetimer')">
            <div class="stat-header">
              <span>LIVE STAGE TIMER</span>
              <span class="material-symbols-outlined" style="color:var(--alert-red);">timer</span>
            </div>
            <div class="stat-value" id="dash-timer" style="color:var(--alert-red); letter-spacing:0.05em;">${timerVal}</div>
            <div class="stat-sub">${timerSub}</div>
          </div>

          <!-- Camera Tally Telemetry -->
          <div class="stat-card" style="border-top: 4px solid var(--primary-amber); cursor:pointer;" onclick="App.navigate('camplot')">
            <div class="stat-header">
              <span>CAMPLOT MULTICAM</span>
              <span class="material-symbols-outlined" style="color:var(--primary-amber);">videocam</span>
            </div>
            <div class="stat-value" style="color:var(--primary-amber);">${camVal}</div>
            <div class="stat-sub">${camSub}</div>
          </div>

          <!-- Dante & Wire Telemetry -->
          <div class="stat-card" style="border-top: 4px solid var(--sync-emerald); cursor:pointer;" onclick="App.navigate('livesetup')">
            <div class="stat-header">
              <span>DANTE & WIRING MATRIX</span>
              <span class="material-symbols-outlined" style="color:var(--sync-emerald);">graphic_eq</span>
            </div>
            <div class="stat-value" style="color:var(--sync-emerald);">${danteVal}</div>
            <div class="stat-sub">${danteSub}</div>
          </div>

          <!-- PC Hardware Telemetry -->
          <div class="stat-card" style="border-top: 4px solid var(--accent-cyan); cursor:pointer;" onclick="App.navigate('pcbuild')">
            <div class="stat-header">
              <span>INGEST PC TELEMETRY</span>
              <span class="material-symbols-outlined" style="color:var(--accent-cyan);">memory</span>
            </div>
            <div class="stat-value" style="color:var(--accent-cyan);">${pcVal}</div>
            <div class="stat-sub">${pcSub}</div>
          </div>
        </div>

        <!-- 8 Main Operation Suites Navigation Cards -->
        <div style="margin-top:36px; margin-bottom:22px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <h2 style="font-family:var(--font-display); font-size:17px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-primary);">
            8 Modul Kerja Produksi Terhubung
          </h2>
          <span style="font-family:var(--font-mono); font-size:11.5px; color:var(--text-secondary);">
            DATABASE MASTER: 5,908 ITEMS CONNECTED
          </span>
        </div>

        <div class="dash-modules-grid">
          <!-- 1. EVENT MANAGEMENT -->
          <div class="panel panel-grid-item" style="cursor:pointer; transition:transform 0.18s, border-color 0.18s;" onclick="App.navigate('rundown')">
            <div class="panel-header">
              <span class="panel-title"><span class="material-symbols-outlined" style="color:var(--sync-emerald);">view_timeline</span> 1. EVENT MANAGEMENT</span>
              <span class="material-symbols-outlined">chevron_right</span>
            </div>
            <div class="panel-body">
              <div style="font-size:13px; line-height:1.65; color:var(--text-secondary); margin-bottom:14px;">
                Master Rundown SMPTE timecode, live cuesheet show-runner, simulasi denda venue, dan rekonsiliasi RAB sewa.
              </div>
              <div style="font-family:var(--font-mono); font-size:12px; font-weight:600; color:var(--sync-emerald);">
                ➔ Memicu hitungan mundur di Stage Timer
              </div>
            </div>
          </div>

          <!-- 2. STAGE TIMER -->
          <div class="panel panel-grid-item" style="cursor:pointer; transition:transform 0.18s, border-color 0.18s;" onclick="App.navigate('stagetimer')">
            <div class="panel-header">
              <span class="panel-title"><span class="material-symbols-outlined" style="color:var(--alert-red);">timer</span> 2. STAGE TIMER</span>
              <span class="material-symbols-outlined">chevron_right</span>
            </div>
            <div class="panel-body">
              <div style="font-size:13px; line-height:1.65; color:var(--text-secondary); margin-bottom:14px;">
                Broadcast cockpit timekeeper, manajemen multi-room, layar prompter presenter full-screen, laci flash message, overlay OBS.
              </div>
              <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                <button type="button" class="btn btn-sm btn-secondary" onclick="event.stopPropagation(); StageTimerView.openDashboard();" style="font-size:11px; padding:4px 10px; border-color:#ec4899; color:#ec4899; background:rgba(236,72,153,0.08);" onmouseover="this.style.background='rgba(236,72,153,0.18)'" onmouseout="this.style.background='rgba(236,72,153,0.08)'">
                  <span class="material-symbols-outlined" style="font-size:14px;">grid_view</span> Dashboard Room
                </button>
                <div style="font-family:var(--font-mono); font-size:12px; font-weight:600; color:var(--alert-red);">
                  ➔ Buka Controller Live
                </div>
              </div>
            </div>
          </div>

          <!-- 3. SCORE BOARD -->
          <div class="panel panel-grid-item" style="cursor:pointer; transition:transform 0.18s, border-color 0.18s; border-color:rgba(34,197,94,0.3);" onclick="App.navigate('scoreboard')">
            <div class="panel-header">
              <span class="panel-title"><span class="material-symbols-outlined" style="color:#22c55e;">leaderboard</span> 3. SCORE BOARD</span>
              <span class="material-symbols-outlined">chevron_right</span>
            </div>
            <div class="panel-body">
              <div style="font-size:13px; line-height:1.65; color:var(--text-secondary); margin-bottom:14px;">
                Papan skor digital & leaderboard real-time untuk turnamen esports, kuis siaran, dan live event showcaller.
              </div>
              <div style="font-family:var(--font-mono); font-size:12px; font-weight:600; color:#22c55e;">
                ➔ Buka Modul Score Board Live
              </div>
            </div>
          </div>

          <!-- 4. VENUE PLAN -->
          <div class="panel panel-grid-item" style="cursor:pointer; transition:transform 0.18s, border-color 0.18s;" onclick="App.navigate('venueplanner')">
            <div class="panel-header">
              <span class="panel-title"><span class="material-symbols-outlined" style="color:var(--accent-cyan);">architecture</span> 4. VENUE PLAN</span>
              <span class="material-symbols-outlined">chevron_right</span>
            </div>
            <div class="panel-body">
              <div style="font-size:13px; line-height:1.65; color:var(--text-secondary); margin-bottom:14px;">
                Technical CAD blueprint venue tampak atas & elevasi Z, Rigging Load Check safety factor, zoning audiens.
              </div>
              <div style="font-family:var(--font-mono); font-size:12px; font-weight:600; color:var(--accent-cyan);">
                ➔ Validasi beban aman struktur gantung truss
              </div>
            </div>
          </div>

          <!-- 5. WIRE LIVE -->
          <div class="panel panel-grid-item" style="cursor:pointer; transition:transform 0.18s, border-color 0.18s;" onclick="App.navigate('livesetup')">
            <div class="panel-header">
              <span class="panel-title"><span class="material-symbols-outlined" style="color:var(--accent-cyan);">cable</span> 5. WIRE LIVE</span>
              <span class="material-symbols-outlined">chevron_right</span>
            </div>
            <div class="panel-body">
              <div style="font-size:13px; line-height:1.65; color:var(--text-secondary); margin-bottom:14px;">
                Routing sinyal SDI/HDMI/NDI, matriks audio Dante 64-Channel, kalkulator cut-sheet kabel & BOM.
              </div>
              <div style="font-family:var(--font-mono); font-size:12px; font-weight:600; color:var(--accent-cyan);">
                ➔ Menghubungkan Ingest PC & Patchbay Audio
              </div>
            </div>
          </div>

          <!-- 6. STUDIO SETUP -->
          <div class="panel panel-grid-item" style="cursor:pointer; transition:transform 0.18s, border-color 0.18s;" onclick="App.navigate('studioplanner')">
            <div class="panel-header">
              <span class="panel-title"><span class="material-symbols-outlined" style="color:#fbbf24;">lightbulb</span> 6. STUDIO SETUP</span>
              <span class="material-symbols-outlined">chevron_right</span>
            </div>
            <div class="panel-body">
              <div style="font-size:13px; line-height:1.65; color:var(--text-secondary); margin-bottom:14px;">
                Denah tata cahaya 3D studio, wizard patching DMX 512 (Universe 1-4), preset cue, tombol darurat blackout.
              </div>
              <div style="font-family:var(--font-mono); font-size:12px; font-weight:600; color:#fbbf24;">
                ➔ Meneruskan bobot rig ke Venue Plan
              </div>
            </div>
          </div>

          <!-- 7. BUILD PC -->
          <div class="panel panel-grid-item" style="cursor:pointer; transition:transform 0.18s, border-color 0.18s;" onclick="App.navigate('pcbuild')">
            <div class="panel-header">
              <span class="panel-title"><span class="material-symbols-outlined" style="color:var(--purple-accent);">memory</span> 7. BUILD PC</span>
              <span class="material-symbols-outlined">chevron_right</span>
            </div>
            <div class="panel-body">
              <div style="font-size:13px; line-height:1.65; color:var(--text-secondary); margin-bottom:14px;">
                Perakitan PC siaran 3D, validasi soket CPU/GPU/RAM/PSU, simulasi termal CFD & akustik fan profile.
              </div>
              <div style="font-family:var(--font-mono); font-size:12px; font-weight:600; color:var(--purple-accent);">
                ➔ Terintegrasi sebagai Host Ingest Node
              </div>
            </div>
          </div>

          <!-- 8. CAMPLOT -->
          <div class="panel panel-grid-item" style="cursor:pointer; transition:transform 0.18s, border-color 0.18s;" onclick="App.navigate('camplot')">
            <div class="panel-header">
              <span class="panel-title"><span class="material-symbols-outlined" style="color:var(--primary-amber);">videocam</span> 8. CAMPLOT</span>
              <span class="material-symbols-outlined">chevron_right</span>
            </div>
            <div class="panel-body">
              <div style="font-size:13px; line-height:1.65; color:var(--text-secondary); margin-bottom:14px;">
                Plot posisi kamera studio 2D & 3D, 118 skenario siaran interaktif, Tally bus switching, kalkulator DOF & optik lensa.
              </div>
              <div style="font-family:var(--font-mono); font-size:12px; font-weight:600; color:var(--primary-amber);">
                ➔ Buka Galeri 118 Skenario Interaktif
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>
    `;
  }
};
