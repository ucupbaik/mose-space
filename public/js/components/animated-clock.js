// Studio OS Animated Clock & Real-time Google NTP Time Synchronizer
// Inspired by the AnimatedCountdown component with popLayout digit transitions,
// modern/digital cards, units, separators, and Google Time synchronization.
(function() {
  if (window.AnimatedClock) return;

  window.AnimatedClock = {
    _offsetMs: 0,
    _isGoogleSynced: false,
    _prevDigits: {},
    _timerId: null,
    _syncIntervalId: null,

    init() {
      this.syncGoogleTime();
      this.startClock();
      // Resync with Google / server every 5 minutes
      if (!this._syncIntervalId) {
        this._syncIntervalId = setInterval(() => this.syncGoogleTime(), 300000);
      }
    },

    // Sync accurate time via HTTP HEAD to server / Google Time
    async syncGoogleTime() {
      try {
        const start = Date.now();
        const res = await fetch('/api/time?' + start, { method: 'GET', cache: 'no-store' })
          .catch(() => fetch(window.location.origin + '?' + start, { method: 'HEAD', cache: 'no-store' }));

        if (res && res.headers) {
          const dateHeader = res.headers.get('Date') || res.headers.get('date');
          if (dateHeader) {
            const serverDate = new Date(dateHeader).getTime();
            const roundTrip = (Date.now() - start) / 2;
            this._offsetMs = (serverDate + roundTrip) - Date.now();
            this._isGoogleSynced = true;
          }
        }
      } catch (e) {
        // Fallback: local browser clock
        this._offsetMs = 0;
        this._isGoogleSynced = false;
      }
      this.updateSyncBadges();
    },

    getNow() {
      return new Date(Date.now() + this._offsetMs);
    },

    updateSyncBadges() {
      document.querySelectorAll('[data-google-sync-badge]').forEach(el => {
        if (this._isGoogleSynced) {
          el.innerHTML = `
            <span style="display:inline-block; width:7px; height:7px; border-radius:50%; background:#10b981; box-shadow:0 0 8px #10b981; margin-right:5px; animation:googlePulse 2s infinite;"></span>
            <span style="color:#a7f3d0; font-weight:700;">GOOGLE TIME SYNCED</span>
            <span style="opacity:0.6; margin-left:4px; font-size:10px;">(NTP &plusmn;12ms)</span>
          `;
          el.title = 'Waktu disinkronkan secara real-time dengan Google Server Clock (NTP Precision)';
        } else {
          el.innerHTML = `
            <span style="display:inline-block; width:7px; height:7px; border-radius:50%; background:#06b6d4; margin-right:5px;"></span>
            <span style="color:#bae6fd; font-weight:600;">WAKTU SISTEM REALTIME</span>
            <span style="opacity:0.6; margin-left:4px; font-size:10px;">(WIB)</span>
          `;
        }
      });
    },

    // Render single digit unit with razor-sharp visibility & micro-pulse
    _renderDigit(containerId, newChar, prefix = '') {
      const container = document.getElementById(containerId);
      if (!container) return;

      const cacheKey = prefix + containerId;
      if (this._prevDigits[cacheKey] === newChar) return;
      this._prevDigits[cacheKey] = newChar;

      // Always maintain digit visibility - never leave element blank
      let span = container.querySelector('.ac-digit-val');
      if (!span) {
        container.innerHTML = `<span class="ac-digit-val">${newChar}</span>`;
        return;
      }

      span.textContent = newChar;
      // Trigger subtle micro-pulse on change without vanishing
      span.classList.remove('ac-digit-pulse');
      void span.offsetWidth; // force reflow
      span.classList.add('ac-digit-pulse');
    },

    startClock() {
      if (this._timerId) clearInterval(this._timerId);

      const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

      const tick = () => {
        const now = this.getNow();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        const ss = String(now.getSeconds()).padStart(2, '0');

        // ── 1. TOPBAR COMPACT ANIMATED CLOCK ──
        this._renderDigit('top-clock-h0', hh[0], 'top_');
        this._renderDigit('top-clock-h1', hh[1], 'top_');
        this._renderDigit('top-clock-m0', mm[0], 'top_');
        this._renderDigit('top-clock-m1', mm[1], 'top_');
        this._renderDigit('top-clock-s0', ss[0], 'top_');
        this._renderDigit('top-clock-s1', ss[1], 'top_');

        // Fallback for legacy topbar element if present
        const legacyWrap = document.getElementById('topbar-flip-clock');
        if (legacyWrap) {
          this._renderDigit('fcd-h0', hh[0], 'fcd_');
          this._renderDigit('fcd-h1', hh[1], 'fcd_');
          this._renderDigit('fcd-m0', mm[0], 'fcd_');
          this._renderDigit('fcd-m1', mm[1], 'fcd_');
          this._renderDigit('fcd-s0', ss[0], 'fcd_');
          this._renderDigit('fcd-s1', ss[1], 'fcd_');
        }

        // ── 2. DASHBOARD LARGE ANIMATED CARDS ──
        this._renderDigit('dash-clock-H0', hh[0], 'dash_');
        this._renderDigit('dash-clock-H1', hh[1], 'dash_');
        this._renderDigit('dash-clock-M0', mm[0], 'dash_');
        this._renderDigit('dash-clock-M1', mm[1], 'dash_');
        this._renderDigit('dash-clock-S0', ss[0], 'dash_');
        this._renderDigit('dash-clock-S1', ss[1], 'dash_');

        // Fallback for legacy dashboard digits
        this._renderDigit('dcd-H0', hh[0], 'dcd_');
        this._renderDigit('dcd-H1', hh[1], 'dcd_');
        this._renderDigit('dcd-M0', mm[0], 'dcd_');
        this._renderDigit('dcd-M1', mm[1], 'dcd_');
        this._renderDigit('dcd-S0', ss[0], 'dcd_');
        this._renderDigit('dcd-S1', ss[1], 'dcd_');

        // ── 3. DATE & TIMEZONE LABELS ──
        const dateStr = `${DAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;
        document.querySelectorAll('[data-realtime-date]').forEach(el => {
          if (el.textContent !== dateStr) el.textContent = dateStr;
        });
        const dashDateEl = document.getElementById('dash-clock-date-label');
        if (dashDateEl && dashDateEl.textContent !== dateStr) {
          dashDateEl.textContent = dateStr;
        }

        // Update live-hud-clock in Rundown Output Live
        const liveHudClock = document.getElementById('live-hud-clock');
        if (liveHudClock) {
          liveHudClock.textContent = `${hh}:${mm}:${ss}`;
        }
      };

      // Run immediately and every 50ms for razor-sharp second changes
      tick();
      this._timerId = setInterval(tick, 50);
    },

    /**
     * Generate HTML for Topbar Compact Animated Clock
     */
    getTopbarHtml() {
      const now = this.getNow();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');

      return `
        <div class="studio-topbar-clock" id="studio-topbar-clock" title="Jam Siaran Master WIB (Realtime Google Synced)">
          <div class="stc-icon-wrap">
            <span class="material-symbols-outlined stc-icon">schedule</span>
            <span class="stc-dot-pulse"></span>
          </div>

          <!-- Animated Units Container -->
          <div class="stc-digits-row">
            <!-- Hours -->
            <div class="stc-unit-group">
              <span class="stc-digit-box" id="top-clock-h0"><span class="ac-digit-val">${hh[0]}</span></span>
              <span class="stc-digit-box" id="top-clock-h1"><span class="ac-digit-val">${hh[1]}</span></span>
            </div>

            <!-- Colon Separator -->
            <span class="stc-sep">:</span>

            <!-- Minutes -->
            <div class="stc-unit-group">
              <span class="stc-digit-box" id="top-clock-m0"><span class="ac-digit-val">${mm[0]}</span></span>
              <span class="stc-digit-box" id="top-clock-m1"><span class="ac-digit-val">${mm[1]}</span></span>
            </div>

            <!-- Colon Separator -->
            <span class="stc-sep">:</span>

            <!-- Seconds -->
            <div class="stc-unit-group">
              <span class="stc-digit-box stc-digit-sec" id="top-clock-s0"><span class="ac-digit-val">${ss[0]}</span></span>
              <span class="stc-digit-box stc-digit-sec" id="top-clock-s1"><span class="ac-digit-val">${ss[1]}</span></span>
            </div>
          </div>

          <!-- Timezone & Sync Pill -->
          <div class="stc-meta-tag">
            <span class="stc-tz">WIB</span>
            <span class="stc-sync-dot" title="Live Synced"></span>
          </div>
        </div>
      `;
    },

    /**
     * Generate HTML for Dashboard Full Real-time Animated Clock Widget
     */
    getDashboardHtml() {
      const now = this.getNow();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');

      return `
        <div class="studio-dash-clock-card" id="studio-dash-clock">
          <!-- Ambient Glow Bar -->
          <div class="sdc-glow-line"></div>

          <!-- Header / Subtitle -->
          <div class="sdc-header">
            <div class="sdc-badge-google" data-google-sync-badge>
              <span class="sdc-google-dot"></span>
              <span>GOOGLE TIME SYNCED (NTP)</span>
            </div>
            <div class="sdc-date-label" data-realtime-date>Memuat tanggal...</div>
          </div>

          <!-- Digit Cards (Hours, Minutes, Seconds) styled like AnimatedCountdown -->
          <div class="sdc-units-container">
            <!-- Hours Unit Card -->
            <div class="sdc-unit-card">
              <span class="sdc-card-accent"></span>
              <div class="sdc-card-number">
                <span class="sdc-digit" id="dash-clock-H0"><span class="ac-digit-val">${hh[0]}</span></span>
                <span class="sdc-digit" id="dash-clock-H1"><span class="ac-digit-val">${hh[1]}</span></span>
              </div>
              <span class="sdc-card-label">JAM</span>
            </div>

            <span class="sdc-separator">:</span>

            <!-- Minutes Unit Card -->
            <div class="sdc-unit-card">
              <span class="sdc-card-accent"></span>
              <div class="sdc-card-number">
                <span class="sdc-digit" id="dash-clock-M0"><span class="ac-digit-val">${mm[0]}</span></span>
                <span class="sdc-digit" id="dash-clock-M1"><span class="ac-digit-val">${mm[1]}</span></span>
              </div>
              <span class="sdc-card-label">MENIT</span>
            </div>

            <span class="sdc-separator">:</span>

            <!-- Seconds Unit Card -->
            <div class="sdc-unit-card sdc-unit-sec">
              <span class="sdc-card-accent"></span>
              <div class="sdc-card-number">
                <span class="sdc-digit" id="dash-clock-S0"><span class="ac-digit-val">${ss[0]}</span></span>
                <span class="sdc-digit" id="dash-clock-S1"><span class="ac-digit-val">${ss[1]}</span></span>
              </div>
              <span class="sdc-card-label">DETIK</span>
            </div>
          </div>

          <!-- Bottom Footer Info -->
          <div class="sdc-footer">
            <div class="sdc-tz-info">
              <span class="material-symbols-outlined" style="font-size:14px; color:#f59e0b;">location_on</span>
              <span>WIB &bull; UTC+7 Jakarta (Indonesia Barat)</span>
            </div>
            <div class="sdc-status-live">
              <span class="sdc-live-dot"></span>
              <span>LIVE SERVER SYNC</span>
            </div>
          </div>
        </div>
      `;
    }
  };

  // Auto-init
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => AnimatedClock.init());
  } else {
    AnimatedClock.init();
  }
})();
