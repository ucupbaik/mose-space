// Network Guard & Access Control Popups
// Handles: offline/slow internet overlay, blocked view popups
(function() {
  if (window.NetworkGuard) return;

  window.NetworkGuard = {
    _offlineBar: null,
    _accessPopup: null,
    _pingInterval: null,
    _isOffline: false,

    init() {
      this._createOfflineBar();
      this._createAccessPopup();
      this._bindNetworkEvents();
      this._startLatencyPing();
    },

    // ── OFFLINE BAR ─────────────────────────────────────────────────────────
    _createOfflineBar() {
      if (this._offlineBar) return;
      const bar = document.createElement('div');
      bar.id = 'ng-offline-bar';
      bar.innerHTML = `
        <div style="display:flex; align-items:center; gap:10px;">
          <span style="font-size:18px;" class="material-symbols-outlined">wifi_off</span>
          <div>
            <div style="font-weight:800; font-size:13px; letter-spacing:0.05em;">KONEKSI INTERNET TERPUTUS</div>
            <div id="ng-offline-detail" style="font-size:11px; opacity:0.75; font-weight:500;">Memeriksa jaringan...</div>
          </div>
        </div>
        <div id="ng-offline-dots" style="display:flex; gap:4px; align-items:center;">
          <span style="width:6px;height:6px;border-radius:50%;background:#ef4444;display:inline-block;animation:ng-pulse 1.2s ease-in-out infinite;"></span>
          <span style="width:6px;height:6px;border-radius:50%;background:#ef4444;display:inline-block;animation:ng-pulse 1.2s ease-in-out 0.4s infinite;"></span>
          <span style="width:6px;height:6px;border-radius:50%;background:#ef4444;display:inline-block;animation:ng-pulse 1.2s ease-in-out 0.8s infinite;"></span>
        </div>
      `;
      bar.style.cssText = `
        position: fixed;
        bottom: -80px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 9999998;
        background: linear-gradient(135deg, #1a0a0a, #2a0f0f);
        border: 1.5px solid #ef4444;
        border-radius: 14px;
        color: #fca5a5;
        padding: 12px 20px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        min-width: 320px;
        max-width: 90vw;
        box-shadow: 0 8px 40px rgba(239,68,68,0.4), 0 2px 8px rgba(0,0,0,0.6);
        font-family: 'JetBrains Mono', monospace;
        transition: bottom 0.4s cubic-bezier(0.34,1.56,0.64,1);
        backdrop-filter: blur(12px);
      `;

      // Inject keyframes once
      if (!document.getElementById('ng-styles')) {
        const style = document.createElement('style');
        style.id = 'ng-styles';
        style.textContent = `
          @keyframes ng-pulse { 0%,100%{opacity:0.3;transform:scale(0.8)} 50%{opacity:1;transform:scale(1.2)} }
          @keyframes ng-slidein { from{bottom:-80px} to{bottom:24px} }
          @keyframes ng-slideout { from{bottom:24px} to{bottom:-80px} }
          @keyframes ng-reconnect { 0%{opacity:1} 100%{opacity:0;transform:scale(0.95)} }
          #ng-offline-bar.ng-reconnected {
            background: linear-gradient(135deg, #0a1a0f, #0f2a15) !important;
            border-color: #22c55e !important;
            color: #86efac !important;
            animation: ng-reconnect 1.5s ease-out 1.5s forwards;
          }
        `;
        document.head.appendChild(style);
      }

      document.body.appendChild(bar);
      this._offlineBar = bar;
    },

    _showOffline(detail) {
      this._isOffline = true;
      const bar = this._offlineBar;
      if (!bar) return;
      bar.classList.remove('ng-reconnected');
      document.getElementById('ng-offline-detail').textContent = detail || 'Koneksi tidak tersedia. Data mungkin tidak tersimpan.';
      bar.style.bottom = '24px';

      // Update dots to red
      const dots = bar.querySelectorAll('#ng-offline-dots span');
      dots.forEach(d => { d.style.background = '#ef4444'; });
      const icon = bar.querySelector('.material-symbols-outlined');
      if (icon) icon.textContent = 'wifi_off';
    },

    _showReconnected() {
      this._isOffline = false;
      const bar = this._offlineBar;
      if (!bar) return;

      // Show reconnected briefly then hide
      bar.classList.add('ng-reconnected');
      document.getElementById('ng-offline-detail').textContent = 'Koneksi pulih. Sinkronisasi data...';
      const dots = bar.querySelectorAll('#ng-offline-dots span');
      dots.forEach(d => { d.style.background = '#22c55e'; });
      const icon = bar.querySelector('.material-symbols-outlined');
      if (icon) { icon.textContent = 'wifi'; icon.style.color = '#86efac'; }

      setTimeout(() => {
        bar.style.bottom = '-80px';
        setTimeout(() => bar.classList.remove('ng-reconnected'), 500);
      }, 3000);
    },

    _hideOffline() {
      if (!this._offlineBar) return;
      this._offlineBar.style.bottom = '-80px';
    },

    // ── NETWORK EVENT LISTENERS ──────────────────────────────────────────────
    _bindNetworkEvents() {
      window.addEventListener('offline', () => {
        this._showOffline('Koneksi internet terputus.');
      });

      window.addEventListener('online', () => {
        // Verify actual connectivity before hiding
        this._pingServer().then(ok => {
          if (ok) {
            this._showReconnected();
          } else {
            this._showOffline('Sinyal lemah — server tidak merespons.');
          }
        });
      });

      // Initial check
      if (!navigator.onLine) {
        setTimeout(() => this._showOffline('Tidak ada koneksi internet.'), 1000);
      }
    },

    // ── LATENCY PING MONITOR (check every 15s) ───────────────────────────────
    _startLatencyPing() {
      this._pingInterval = setInterval(() => {
        if (!navigator.onLine) {
          if (!this._isOffline) this._showOffline('Koneksi internet terputus.');
          return;
        }
        this._pingServer().then(ok => {
          if (!ok && !this._isOffline) {
            this._showOffline('Server tidak merespons / koneksi sangat lambat.');
          } else if (ok && this._isOffline) {
            this._showReconnected();
          }
        });
      }, 15000);
    },

    async _pingServer() {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        const res = await fetch('/api/ping?' + Date.now(), { signal: controller.signal, cache: 'no-store' });
        clearTimeout(timeout);
        return res.ok || res.status < 500;
      } catch(e) {
        return false;
      }
    },

    // ── ACCESS BLOCKED POPUP ─────────────────────────────────────────────────
    _createAccessPopup() {
      if (this._accessPopup) return;
      const popup = document.createElement('div');
      popup.id = 'ng-access-popup';
      popup.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 9999999;
        display: none;
        align-items: center;
        justify-content: center;
        background: rgba(0,0,0,0.75);
        backdrop-filter: blur(8px);
        animation: none;
        font-family: 'Plus Jakarta Sans', sans-serif;
      `;
      popup.innerHTML = `
        <div id="ng-access-card" style="
          background: linear-gradient(135deg, #0f0a1a, #1a0f2a);
          border: 1.5px solid #7c3aed;
          border-radius: 20px;
          padding: 32px 36px;
          max-width: 420px;
          width: 90vw;
          text-align: center;
          box-shadow: 0 24px 60px rgba(124,58,237,0.35), 0 4px 12px rgba(0,0,0,0.8);
          transform: scale(0.9);
          transition: transform 0.3s cubic-bezier(0.34,1.56,0.64,1);
        ">
          <div style="width:56px;height:56px;border-radius:50%;background:rgba(124,58,237,0.15);border:1.5px solid #7c3aed;display:flex;align-items:center;justify-content:center;margin:0 auto 16px;">
            <span class="material-symbols-outlined" style="font-size:28px;color:#a78bfa;">lock</span>
          </div>
          <div style="font-size:12px;font-weight:800;letter-spacing:0.12em;color:#7c3aed;margin-bottom:8px;font-family:'JetBrains Mono',monospace;">AKSES DIBATASI</div>
          <h2 id="ng-access-title" style="font-size:18px;font-weight:800;color:#ffffff;margin:0 0 8px;">Halaman Terkunci</h2>
          <p id="ng-access-msg" style="font-size:13px;color:#94a3b8;line-height:1.6;margin:0 0 20px;"></p>
          <div style="display:flex;gap:10px;justify-content:center;">
            <button id="ng-access-back" onclick="NetworkGuard.dismissAccessPopup(); window.history.back();" style="
              padding:10px 20px;border-radius:10px;border:1px solid #334155;background:#1e293b;
              color:#94a3b8;font-weight:700;font-size:12px;cursor:pointer;
            ">← Kembali</button>
            <button id="ng-access-home" onclick="NetworkGuard.dismissAccessPopup(); App.navigate('dashboard');" style="
              padding:10px 20px;border-radius:10px;border:none;
              background:linear-gradient(135deg,#7c3aed,#4f46e5);
              color:#fff;font-weight:800;font-size:12px;cursor:pointer;
              box-shadow:0 4px 12px rgba(124,58,237,0.4);
            ">🏠 Ke Dashboard</button>
          </div>
          <button onclick="NetworkGuard.dismissAccessPopup()" style="
            position:absolute;top:12px;right:16px;background:none;border:none;
            color:#64748b;cursor:pointer;font-size:20px;line-height:1;
          ">✕</button>
        </div>
      `;
      document.body.appendChild(popup);
      this._accessPopup = popup;
    },

    showAccessBlocked(title, message, autoDismissMs) {
      const popup = this._accessPopup;
      if (!popup) return;
      document.getElementById('ng-access-title').textContent = title || 'Akses Diblokir';
      document.getElementById('ng-access-msg').textContent = message || 'Anda tidak memiliki izin untuk mengakses halaman ini.';
      popup.style.display = 'flex';
      setTimeout(() => {
        const card = document.getElementById('ng-access-card');
        if (card) card.style.transform = 'scale(1)';
      }, 10);

      if (autoDismissMs) {
        setTimeout(() => this.dismissAccessPopup(), autoDismissMs);
      }
    },

    dismissAccessPopup() {
      const popup = this._accessPopup;
      if (!popup) return;
      const card = document.getElementById('ng-access-card');
      if (card) card.style.transform = 'scale(0.9)';
      setTimeout(() => { popup.style.display = 'none'; }, 300);
    },

    // ── VIEW PIN / LOCK NOTIFICATION ─────────────────────────────────────────
    showViewPinned(viewName, pinnerName) {
      if (window.Toast) {
        Toast.show(
          `<strong>${viewName || 'Halaman ini'}</strong> sedang di-pin atau dikunci oleh <strong>${pinnerName || 'Admin'}</strong>. Tunggu sebentar.`,
          'danger',
          6000
        );
      }
    },
  };

  // Auto-init on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => NetworkGuard.init());
  } else {
    NetworkGuard.init();
  }
})();
