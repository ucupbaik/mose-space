// Studio Maintenance & Access Control Modal (Popup Notifikasi Pemeliharaan / Perbaikan)
// Conforms to Studio OS Cyber Dark Luxury Design System
(function() {
  if (window.MaintenanceModal) return;

  window.MaintenanceModal = {
    _modalEl: null,

    init() {
      if (this._modalEl) return;
      const el = document.createElement('div');
      el.id = 'studio-maintenance-modal-root';
      el.innerHTML = `
        <div id="sm-backdrop" style="position:fixed; inset:0; z-index:99999999; background:rgba(3,7,18,0.88); backdrop-filter:blur(18px); -webkit-backdrop-filter:blur(18px); display:none; align-items:center; justify-content:center; padding:20px; opacity:0; transition:opacity 0.25s cubic-bezier(0.16,1,0.3,1);">
          <div id="sm-card" style="background:#0b0f19; border:1px solid rgba(255,255,255,0.14); box-shadow:0 24px 64px rgba(0,0,0,0.9), 0 0 0 1px rgba(255,255,255,0.06), 0 0 50px rgba(245,158,11,0.12); border-radius:24px; width:100%; max-width:480px; overflow:hidden; transform:scale(0.92) translateY(16px); transition:transform 0.25s cubic-bezier(0.16,1,0.3,1); font-family:'Plus Jakarta Sans',sans-serif;">
            
            <!-- Top Gradient Accent Bar -->
            <div id="sm-top-bar" style="height:5px; width:100%; background:linear-gradient(90deg, #f59e0b, #ef4444, #a855f7);"></div>

            <div style="padding:32px 30px 28px 30px;">
              <!-- Icon + Badge + Title Header -->
              <div style="display:flex; align-items:flex-start; gap:18px; margin-bottom:18px;">
                <div id="sm-icon-box" style="width:54px; height:54px; border-radius:16px; background:rgba(245,158,11,0.15); border:1px solid rgba(245,158,11,0.35); display:flex; align-items:center; justify-content:center; flex-shrink:0; box-shadow:0 0 20px rgba(245,158,11,0.2);">
                  <span id="sm-icon" class="material-symbols-outlined" style="font-size:30px; color:#f59e0b;">construction</span>
                </div>
                <div style="flex:1;">
                  <div id="sm-badge" style="display:inline-flex; align-items:center; gap:6px; font-family:'JetBrains Mono',monospace; font-size:10.5px; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#fde68a; background:rgba(245,158,11,0.14); padding:3px 9px; border-radius:6px; border:1px solid rgba(245,158,11,0.3); margin-bottom:8px;">
                    <span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:#f59e0b; animation:smPulse 1.5s infinite;"></span>
                    <span>SEDANG DIPERBAIKI</span>
                  </div>
                  <h3 id="sm-title" style="margin:0; font-size:20px; font-weight:800; color:#ffffff; letter-spacing:0.01em; line-height:1.3;">
                    Modul Sementara Dinonaktifkan
                  </h3>
                </div>
              </div>

              <!-- Module Subtitle -->
              <div id="sm-module-name-bar" style="font-family:'JetBrains Mono',monospace; font-size:12px; color:#38bdf8; font-weight:700; margin-bottom:14px; display:flex; align-items:center; gap:6px;">
                <span class="material-symbols-outlined" style="font-size:16px;">tune</span>
                <span id="sm-module-name">CamPlot Studio // Multi-Camera 3D</span>
              </div>

              <!-- Message Body (High Contrast & Clear) -->
              <div style="background:rgba(15,23,42,0.7); border:1px solid rgba(255,255,255,0.08); border-radius:14px; padding:16px; margin-bottom:18px;">
                <p id="sm-message" style="margin:0; font-size:13.5px; line-height:1.6; color:#f8fafc; font-weight:500;">
                  Fitur ini sedang dalam proses pemeliharaan rutin dan perbaikan sistem oleh Administrator. Seluruh akses menu dan tautan publik yang dibagikan dinonaktifkan sementara waktu.
                </p>
              </div>

              <!-- Subtext Note -->
              <div style="font-size:11.5px; color:#94a3b8; line-height:1.5; margin-bottom:24px; display:flex; align-items:flex-start; gap:8px;">
                <span class="material-symbols-outlined" style="font-size:16px; color:#f59e0b; flex-shrink:0;">info</span>
                <span>Tautan publik (shared room/viewer link) serta fungsi kanvas otomatis ditutup hingga perbaikan selesai.</span>
              </div>

              <!-- Action Buttons Row -->
              <div style="display:flex; align-items:center; justify-content:flex-end; gap:10px; flex-wrap:wrap;">
                <button id="sm-btn-admin" type="button" style="display:none; padding:10px 18px; border-radius:12px; background:rgba(168,85,247,0.15); border:1px solid rgba(168,85,247,0.4); color:#c084fc; font-size:12.5px; font-weight:700; cursor:pointer; align-items:center; gap:6px;">
                  <span class="material-symbols-outlined" style="font-size:15px;">admin_panel_settings</span>
                  <span>Kelola di Admin</span>
                </button>
                <button id="sm-btn-dashboard" type="button" style="padding:10px 22px; border-radius:12px; background:linear-gradient(135deg, #f59e0b, #d97706); border:1px solid rgba(245,158,11,0.5); color:#0b0f19; font-size:13px; font-weight:800; cursor:pointer; box-shadow:0 6px 20px rgba(245,158,11,0.35); display:flex; align-items:center; gap:8px;">
                  <span class="material-symbols-outlined" style="font-size:17px; font-weight:900;">arrow_back</span>
                  <span id="sm-btn-dashboard-text">Kembali ke Dashboard</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;

      // Add CSS animation for pulsing dot
      const style = document.createElement('style');
      style.textContent = `
        @keyframes smPulse {
          0% { opacity: 0.4; transform: scale(0.9); }
          50% { opacity: 1; transform: scale(1.2); }
          100% { opacity: 0.4; transform: scale(0.9); }
        }
      `;
      document.head.appendChild(style);
      document.body.appendChild(el);
      this._modalEl = el;

      // Event handlers
      document.getElementById('sm-btn-dashboard').onclick = () => {
        this.hide();
        if (window.App && typeof window.App.navigate === 'function') {
          const target = (window.AppState && window.AppState.currentUser) ? 'dashboard' : 'landing';
          window.App.navigate(target);
        } else {
          window.location.href = '/#/dashboard';
        }
      };

      document.getElementById('sm-btn-admin').onclick = () => {
        this.hide();
        if (window.App && typeof window.App.navigate === 'function') {
          window.App.navigate('admin');
          setTimeout(() => {
            if (window.AdminView && typeof window.AdminView.switchTab === 'function') {
              window.AdminView.switchTab('modules');
            }
          }, 80);
        }
      };
    },

    show(options = {}) {
      this.init();
      const backdrop = document.getElementById('sm-backdrop');
      const card = document.getElementById('sm-card');
      const topBar = document.getElementById('sm-top-bar');
      const iconBox = document.getElementById('sm-icon-box');
      const icon = document.getElementById('sm-icon');
      const badge = document.getElementById('sm-badge');
      const title = document.getElementById('sm-title');
      const moduleName = document.getElementById('sm-module-name');
      const message = document.getElementById('sm-message');
      const btnAdmin = document.getElementById('sm-btn-admin');

      const name = options.name || options.moduleName || 'Modul Sistem';
      const statusType = options.statusType || 'maintenance';
      const msg = options.message || 'Fitur ini sedang dalam proses pemeliharaan rutin dan perbaikan sistem oleh Administrator.';

      moduleName.textContent = name;
      message.textContent = msg;

      // Style based on statusType
      if (statusType === 'error') {
        topBar.style.background = 'linear-gradient(90deg, #ef4444, #b91c1c)';
        iconBox.style.background = 'rgba(239,68,68,0.15)';
        iconBox.style.borderColor = 'rgba(239,68,68,0.4)';
        iconBox.style.boxShadow = '0 0 20px rgba(239,68,68,0.25)';
        icon.textContent = 'report_problem';
        icon.style.color = '#f87171';
        badge.style.color = '#fca5a5';
        badge.style.background = 'rgba(239,68,68,0.15)';
        badge.style.borderColor = 'rgba(239,68,68,0.3)';
        badge.innerHTML = `<span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:#ef4444; animation:smPulse 1.5s infinite;"></span><span>GANGGUAN TEKNIS</span>`;
        title.textContent = `${name} Mengalami Gangguan`;
      } else if (statusType === 'disabled') {
        topBar.style.background = 'linear-gradient(90deg, #94a3b8, #64748b)';
        iconBox.style.background = 'rgba(148,163,184,0.15)';
        iconBox.style.borderColor = 'rgba(148,163,184,0.3)';
        iconBox.style.boxShadow = '0 0 20px rgba(148,163,184,0.15)';
        icon.textContent = 'block';
        icon.style.color = '#cbd5e1';
        badge.style.color = '#e2e8f0';
        badge.style.background = 'rgba(148,163,184,0.15)';
        badge.style.borderColor = 'rgba(148,163,184,0.3)';
        badge.innerHTML = `<span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:#94a3b8;"></span><span>AKSES DINONAKTIFKAN</span>`;
        title.textContent = `Akses ke ${name} Ditutup`;
      } else {
        // Default: maintenance
        topBar.style.background = 'linear-gradient(90deg, #f59e0b, #ef4444, #a855f7)';
        iconBox.style.background = 'rgba(245,158,11,0.15)';
        iconBox.style.borderColor = 'rgba(245,158,11,0.35)';
        iconBox.style.boxShadow = '0 0 20px rgba(245,158,11,0.2)';
        icon.textContent = 'construction';
        icon.style.color = '#f59e0b';
        badge.style.color = '#fde68a';
        badge.style.background = 'rgba(245,158,11,0.14)';
        badge.style.borderColor = 'rgba(245,158,11,0.3)';
        badge.innerHTML = `<span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:#f59e0b; animation:smPulse 1.5s infinite;"></span><span>SEDANG DIPERBAIKI</span>`;
        title.textContent = `${name} Sedang Dalam Perbaikan`;
      }

      // If user is admin, show admin button
      const currentUser = window.AppState && window.AppState.currentUser;
      if (currentUser && currentUser.role === 'admin') {
        btnAdmin.style.display = 'inline-flex';
      } else {
        btnAdmin.style.display = 'none';
      }

      // Animate In
      backdrop.style.display = 'flex';
      requestAnimationFrame(() => {
        backdrop.style.opacity = '1';
        card.style.transform = 'scale(1) translateY(0)';
      });
    },

    hide() {
      const backdrop = document.getElementById('sm-backdrop');
      const card = document.getElementById('sm-card');
      if (!backdrop || !card) return;

      backdrop.style.opacity = '0';
      card.style.transform = 'scale(0.92) translateY(16px)';
      setTimeout(() => {
        backdrop.style.display = 'none';
      }, 250);
    }
  };

  // Pre-initialize on script load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.MaintenanceModal.init());
  } else {
    window.MaintenanceModal.init();
  }
})();
