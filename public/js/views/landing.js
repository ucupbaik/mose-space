// View: Landing Page
window.LandingView = {
  render() {
    return `
      <div class="landing-hero" style="padding: 60px 24px; text-align: center; background: radial-gradient(circle at 50% 10%, rgba(245, 158, 11, 0.12) 0%, rgba(8, 8, 10, 1) 70%); border-bottom: 1px solid var(--surface-border);">
        <div class="container" style="max-width: 960px;">
          <div style="display:inline-flex; align-items:center; gap:8px; background:var(--surface-ground); border:1px solid var(--surface-border); padding:6px 14px; border-radius:30px; margin-bottom:20px;">
            <span class="status-dot"></span>
            <span style="font-family:var(--font-mono); font-size:11px; color:var(--primary-amber); text-transform:uppercase; letter-spacing:0.05em;">
              Unified Broadcast Architecture v4.8 Active · 5,908 Master Gear Items
            </span>
          </div>

          <h1 style="font-family:var(--font-display); font-size:44px; font-weight:800; line-height:1.15; letter-spacing:-0.02em; color:var(--text-primary); margin-bottom:16px;">
            Satu Akun Terpadu untuk Seluruh <br>
            <span style="background:linear-gradient(90deg, var(--primary-amber), #fbbf24); -webkit-background-clip:text; -webkit-text-fill-color:transparent;">
              Ekosistem Produksi Siaran & Acara Langsung
            </span>
          </h1>

          <p style="font-size:16px; color:var(--text-secondary); max-width:760px; margin:0 auto 28px; line-height:1.6;">
            Mengintegrasikan 8 pilar industri siaran & event: mulai dari Event Management (Rundown & Budget), Stage Timer, Score Board, 
            Venue Plan (Rigging & CAD), Wire Live (SDI/Dante), Studio Setup (DMX 512), Build PC workstation, hingga CamPlot 3D multi-cam.
          </p>

          <div style="display:flex; justify-content:center; gap:14px; flex-wrap:wrap;">
            ${(window.AppState && AppState.currentUser) ? `
              <button class="btn btn-primary btn-lg" onclick="App.navigate('dashboard')">
                <span class="material-symbols-outlined">space_dashboard</span> Buka Dashboard Utama
              </button>
              <button class="btn btn-secondary btn-lg" onclick="PaymentModal.show()">
                <span class="material-symbols-outlined">loyalty</span> Beli 10-Day Event Pass ($49)
              </button>
              <button class="btn btn-secondary btn-lg" onclick="App.logout()">
                <span class="material-symbols-outlined">logout</span> Keluar Sesi
              </button>
            ` : `
              <button class="btn btn-primary btn-lg" onclick="App.navigate('auth')">
                <span class="material-symbols-outlined">login</span> Masuk ke Dashboard
              </button>
              <button class="btn btn-cyan btn-lg" onclick="App.navigate('auth')">
                <span class="material-symbols-outlined">person_add</span> Daftar Akun Kru
              </button>
              <button class="btn btn-secondary btn-lg" onclick="PaymentModal.show()">
                <span class="material-symbols-outlined">loyalty</span> Beli 10-Day Event Pass ($49)
              </button>
            `}
          </div>
        </div>
      </div>

      <!-- Trust Bar & Stats -->
      <div style="background:var(--surface-ground); border-bottom:1px solid var(--surface-border); padding:20px 0;">
        <div class="container" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:20px; text-align:center;">
          <div>
            <div style="font-family:var(--font-mono); font-size:26px; font-weight:800; color:var(--primary-amber);">118 SCENARIOS</div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-family:var(--font-mono);">CamPlot Studio 3D Gallery</div>
          </div>
          <div>
            <div style="font-family:var(--font-mono); font-size:26px; font-weight:800; color:var(--accent-cyan);">64 CH</div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-family:var(--font-mono);">Dante AES67 Matrix Patchbay</div>
          </div>
          <div>
            <div style="font-family:var(--font-mono); font-size:26px; font-weight:800; color:var(--sync-emerald);">4 UNIVERSE</div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-family:var(--font-mono);">DMX 512 Lighting Control</div>
          </div>
          <div>
            <div style="font-family:var(--font-mono); font-size:26px; font-weight:800; color:#c084fc;">SMPTE 12M</div>
            <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-family:var(--font-mono);">Timecode Real-Time Sync</div>
          </div>
        </div>
      </div>

      <!-- 8 Pillars Grid Showcase -->
      <div class="container" style="padding: 40px 24px;">
        <div style="text-align:center; margin-bottom:36px;">
          <div style="font-family:var(--font-mono); font-size:11px; color:var(--primary-amber); text-transform:uppercase;">THE 8 PRODUCTION INSTRUMENTS</div>
          <h2 style="font-family:var(--font-display); font-size:28px; font-weight:700; color:var(--text-primary); margin-top:4px;">
            8 Modul Produksi Siaran yang Terhubung Sempurna
          </h2>
        </div>

        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap:20px;">
          <!-- 1. EVENT MANAGEMENT -->
          <div class="panel" style="transition:transform 0.2s; cursor:pointer;" onclick="App.navigate('rundown')">
            <div class="panel-header">
              <div class="panel-title"><span class="material-symbols-outlined" style="color:var(--sync-emerald);">view_timeline</span> 1. EVENT MANAGEMENT</div>
              <span class="badge badge-live">Live Cuesheet</span>
            </div>
            <div class="panel-body">
              <p style="color:var(--text-secondary); font-size:12px; margin-bottom:12px;">
                Master Rundown real-time dengan SMPTE timecode, live cue sheet show-runner, studio teks MC prompter, serta rekonsiliasi otomatis anggaran RAB sewa event.
              </p>
              <div style="font-family:var(--font-mono); font-size:11px; color:var(--sync-emerald);">→ Memicu hitungan mundur di STAGE TIMER</div>
            </div>
          </div>

          <!-- 2. STAGE TIMER -->
          <div class="panel" style="transition:transform 0.2s; cursor:pointer;" onclick="App.navigate('stagetimer')">
            <div class="panel-header">
              <div class="panel-title"><span class="material-symbols-outlined" style="color:var(--alert-red);">timer</span> 2. STAGE TIMER</div>
              <span class="badge badge-live">Broadcast Cockpit</span>
            </div>
            <div class="panel-body">
              <p style="color:var(--text-secondary); font-size:12px; margin-bottom:12px;">
                Konsol pengatur waktu siaran panggung, prompter presenter layar penuh (hijau/kuning/merah overtime alert), laci flash message prompter, dan overlay OBS transparan.
              </p>
              <div style="font-family:var(--font-mono); font-size:11px; color:var(--alert-red);">→ Sinkron dengan Sesi EVENT MANAGEMENT</div>
            </div>
          </div>

          <!-- 3. SCORE BOARD -->
          <div class="panel" style="transition:transform 0.2s; cursor:pointer; border-color:rgba(34,197,94,0.3);" onclick="App.navigate('scoreboard')">
            <div class="panel-header">
              <div class="panel-title"><span class="material-symbols-outlined" style="color:#22c55e;">leaderboard</span> 3. SCORE BOARD</div>
              <span class="badge badge-success" style="background:rgba(34,197,94,0.15); color:#22c55e; border-color:rgba(34,197,94,0.3);">Live Scoring</span>
            </div>
            <div class="panel-body">
              <p style="color:var(--text-secondary); font-size:12px; margin-bottom:12px;">
                Papan skor digital & leaderboard real-time untuk turnamen esports, kuis siaran, dan live event showcaller dengan sinkronisasi scoring interaktif.
              </p>
              <div style="font-family:var(--font-mono); font-size:11px; color:#22c55e;">→ Buka Modul Score Board Live</div>
            </div>
          </div>

          <!-- 4. VENUE PLAN -->
          <div class="panel" style="transition:transform 0.2s; cursor:pointer;" onclick="App.navigate('venueplanner')">
            <div class="panel-header">
              <div class="panel-title"><span class="material-symbols-outlined" style="color:#3b82f6;">architecture</span> 4. VENUE PLAN</div>
              <span class="badge badge-success">CAD Blueprint</span>
            </div>
            <div class="panel-body">
              <p style="color:var(--text-secondary); font-size:12px; margin-bottom:12px;">
                Denah arsitektur venue teknis CAD 2D tampak atas & elevasi Z, analisis titik gantung beban truss (*Rigging Load Check Safety Factor*), serta zonasi penonton & stage.
              </p>
              <div style="font-family:var(--font-mono); font-size:11px; color:#3b82f6;">→ Menghitung safety factor beban rig Studio Setup</div>
            </div>
          </div>

          <!-- 5. WIRE LIVE -->
          <div class="panel" style="transition:transform 0.2s; cursor:pointer;" onclick="App.navigate('livesetup')">
            <div class="panel-header">
              <div class="panel-title"><span class="material-symbols-outlined" style="color:var(--accent-cyan);">settings_ethernet</span> 5. WIRE LIVE</div>
              <span class="badge badge-success">Routing & Audio</span>
            </div>
            <div class="panel-body">
              <p style="color:var(--text-secondary); font-size:12px; margin-bottom:12px;">
                Routing sinyal siaran terpusat, matriks patchbay audio Dante 64-Channel, kalkulator cut-sheet kabel otomatis, dan Bill of Materials (BOM) kabel SDI, HDMI, XLR, serta Cat6.
              </p>
              <div style="font-family:var(--font-mono); font-size:11px; color:var(--accent-cyan);">→ Mengintegrasikan Rig BUILD PC & CAMPLOT</div>
            </div>
          </div>

          <!-- 6. STUDIO SETUP -->
          <div class="panel" style="transition:transform 0.2s; cursor:pointer;" onclick="App.navigate('studioplanner')">
            <div class="panel-header">
              <div class="panel-title"><span class="material-symbols-outlined" style="color:#eab308;">wb_iridescent</span> 6. STUDIO SETUP</div>
              <span class="badge badge-planning">DMX Lighting</span>
            </div>
            <div class="panel-body">
              <p style="color:var(--text-secondary); font-size:12px; margin-bottom:12px;">
                Perencana studio virtual & pencahayaan panggung, wizard DMX 512 auto-patching (Universe 1-4), lighting cue sequencer, scene preset, dan tombol darurat blackout stage.
              </p>
              <div style="font-family:var(--font-mono); font-size:11px; color:#eab308;">→ Bobot fixture diteruskan ke VENUE PLAN</div>
            </div>
          </div>

          <!-- 7. BUILD PC -->
          <div class="panel" style="transition:transform 0.2s; cursor:pointer;" onclick="App.navigate('pcbuild')">
            <div class="panel-header">
              <div class="panel-title"><span class="material-symbols-outlined" style="color:var(--purple-accent);">memory</span> 7. BUILD PC</div>
              <span class="badge badge-rehearsal">Hardware & CFD</span>
            </div>
            <div class="panel-body">
              <p style="color:var(--text-secondary); font-size:12px; margin-bottom:12px;">
                Perakit workstation siaran 3D dengan katalog 1.068 komponen PC (CPU, Motherboard, GPU, RAM, PSU, Cooler), pengecekan soket/daya kompatibel, serta simulasi termal & akustik.
              </p>
              <div style="font-family:var(--font-mono); font-size:11px; color:var(--purple-accent);">→ Menjadi Host Ingest Node di WIRE LIVE</div>
            </div>
          </div>

          <!-- 8. CAMPLOT -->
          <div class="panel" style="transition:transform 0.2s; cursor:pointer;" onclick="App.navigate('camplot')">
            <div class="panel-header">
              <div class="panel-title"><span class="material-symbols-outlined" style="color:var(--primary-amber);">videocam</span> 8. CAMPLOT</div>
              <span class="badge badge-planning">118 Skenario 3D</span>
            </div>
            <div class="panel-body">
              <p style="color:var(--text-secondary); font-size:12px; margin-bottom:12px;">
                Studio blocking multi-kamera dengan 118 skenario siaran interaktif: 3D spatial frustum, multiviewer MCR switcher 16-grid, telemetri live, dan kontrol optik interaktif.
              </p>
              <div style="font-family:var(--font-mono); font-size:11px; color:var(--primary-amber);">→ Buka Galeri 118 Skenario Siaran Interaktif</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Pricing Plans Table -->
      <div style="background:var(--surface-panel); border-top:1px solid var(--surface-border); padding:50px 24px;">
        <div class="container" style="max-width:1100px;">
          <div style="text-align:center; margin-bottom:30px;">
            <h2 style="font-family:var(--font-display); font-size:26px; font-weight:700; color:var(--text-primary);">Pilihan Paket Langganan Terpadu</h2>
            <p style="color:var(--text-secondary); font-size:13px; margin-top:4px;">Satu lisensi berlaku untuk seluruh 7 aplikasi tanpa biaya tersembunyi.</p>
          </div>

          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:20px;">
            <!-- Free Crew -->
            <div style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:10px; padding:24px; display:flex; flex-direction:column;">
              <div style="font-family:var(--font-mono); font-size:11px; color:var(--text-muted);">CREW VIEW ONLY</div>
              <div style="font-family:var(--font-display); font-size:20px; font-weight:700; margin:4px 0;">CamPlot Crew</div>
              <div style="font-family:var(--font-mono); font-size:28px; font-weight:800; margin-bottom:16px;">$0 <span style="font-size:12px; color:var(--text-muted);">/selamanya</span></div>
              <ul style="list-style:none; display:flex; flex-direction:column; gap:8px; font-size:12px; color:var(--text-secondary); margin-bottom:24px; flex:1;">
                <li>✓ Lihat plot panggung & rundown</li>
                <li>✓ Layar prompter speaker view</li>
                <li>✓ Akses 5 kalkulator optik</li>
                <li style="color:var(--text-muted);">✗ Edit routing kabel & DMX</li>
              </ul>
              <button class="btn btn-secondary" onclick="App.navigate('auth')">Mulai Gratis</button>
            </div>

            <!-- 10-Day Event Pass -->
            <div style="background:var(--surface-ground); border:2px solid var(--primary-amber); border-radius:10px; padding:24px; display:flex; flex-direction:column; position:relative; box-shadow:var(--shadow-glow-amber);">
              <div style="position:absolute; top:-10px; right:20px; background:var(--primary-amber); color:#000; font-family:var(--font-mono); font-size:10px; font-weight:700; padding:2px 8px; border-radius:10px;">MOST POPULAR</div>
              <div style="font-family:var(--font-mono); font-size:11px; color:var(--primary-amber);">SINGLE EVENT FULL PASS</div>
              <div style="font-family:var(--font-display); font-size:20px; font-weight:700; margin:4px 0;">10-Day Pass</div>
              <div style="font-family:var(--font-mono); font-size:28px; font-weight:800; margin-bottom:16px;">$49 <span style="font-size:12px; color:var(--text-muted);">/acara</span></div>
              <ul style="list-style:none; display:flex; flex-direction:column; gap:8px; font-size:12px; color:var(--text-secondary); margin-bottom:24px; flex:1;">
                <li>✓ Seluruh 7 Modul Akses Editor Penuh</li>
                <li>✓ Sinkronisasi WebSocket Live Multi-Device</li>
                <li>✓ Database 5,908 Perangkat Excel</li>
                <li>✓ Ekspor Rekonsiliasi RAB PDF & Excel</li>
              </ul>
              <button class="btn btn-primary" onclick="PaymentModal.show('10-Day Event Pass', 49.00)">Beli Pass 10-Hari ($49)</button>
            </div>

            <!-- Annual Plus -->
            <div style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:10px; padding:24px; display:flex; flex-direction:column;">
              <div style="font-family:var(--font-mono); font-size:11px; color:var(--sync-emerald);">PRODUCTION HOUSE</div>
              <div style="font-family:var(--font-display); font-size:20px; font-weight:700; margin:4px 0;">Annual Plus</div>
              <div style="font-family:var(--font-mono); font-size:28px; font-weight:800; margin-bottom:16px;">$299 <span style="font-size:12px; color:var(--text-muted);">/tahun</span></div>
              <ul style="list-style:none; display:flex; flex-direction:column; gap:8px; font-size:12px; color:var(--text-secondary); margin-bottom:24px; flex:1;">
                <li>✓ Proyek Acara Tak Terbatas</li>
                <li>✓ Kolaborasi Kru Real-Time hingga 20 Orang</li>
                <li>✓ Integrasi Stream Deck & OBS Hardware</li>
                <li>✓ Cloud Rolling Backup Otomatis</li>
              </ul>
              <button class="btn btn-secondary" onclick="PaymentModal.show('Annual Plus Broadcast', 299.00)">Pilih Annual Plus</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }
};
