// Studio Action Confirmation Modal (Popup Konfirmasi Tindakan)
// Matches Studio OS Dark Cyber Aesthetic with bright, high-contrast text
(function() {
  if (window.StudioConfirm) return;

  window.StudioConfirm = {
    _modalEl: null,
    _resolvePromise: null,

    init() {
      if (this._modalEl) return;
      const el = document.createElement('div');
      el.id = 'studio-confirm-modal-root';
      el.innerHTML = `
        <div id="sc-backdrop" style="position:fixed; inset:0; z-index:9999999; background:rgba(4,7,14,0.85); backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px); display:none; align-items:center; justify-content:center; padding:16px; opacity:0; transition:opacity 0.25s cubic-bezier(0.16,1,0.3,1);">
          <div id="sc-card" style="background:#0b0f19; border:1px solid rgba(255,255,255,0.12); box-shadow:0 24px 64px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.06), 0 0 40px rgba(245,158,11,0.08); border-radius:22px; width:100%; max-width:440px; overflow:hidden; transform:scale(0.94) translateY(12px); transition:transform 0.25s cubic-bezier(0.16,1,0.3,1); font-family:'Plus Jakarta Sans',sans-serif;">
            
            <!-- Top Gradient Accent Bar -->
            <div id="sc-top-bar" style="height:4px; width:100%; background:linear-gradient(90deg, #f59e0b, #ef4444);"></div>

            <div style="padding:28px 28px 24px 28px;">
              <!-- Icon + Title Header -->
              <div style="display:flex; align-items:flex-start; gap:16px; margin-bottom:14px;">
                <div id="sc-icon-box" style="width:48px; height:48px; border-radius:14px; background:rgba(239,68,68,0.14); border:1px solid rgba(239,68,68,0.3); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                  <span id="sc-icon" class="material-symbols-outlined" style="font-size:26px; color:#f87171;">warning</span>
                </div>
                <div style="flex:1;">
                  <h3 id="sc-title" style="margin:0 0 6px 0; font-size:18px; font-weight:800; color:#ffffff; letter-spacing:0.01em; line-height:1.3;">
                    Konfirmasi Tindakan
                  </h3>
                  <div id="sc-badge" style="display:inline-flex; align-items:center; gap:5px; font-family:'JetBrains Mono',monospace; font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:#fca5a5; background:rgba(239,68,68,0.12); padding:2px 8px; border-radius:6px; border:1px solid rgba(239,68,68,0.25);">
                    PENTING &bull; TINDAKAN KRITIS
                  </div>
                </div>
              </div>

              <!-- Message Body (Bright & High Contrast) -->
              <p id="sc-message" style="margin:0 0 16px 0; font-size:14px; line-height:1.6; color:#f1f5f9; font-weight:500;">
                Apakah Anda yakin ingin melanjutkan tindakan ini?
              </p>

              <!-- Subtext / Note -->
              <div id="sc-subtext-box" style="padding:10px 14px; border-radius:12px; background:rgba(15,23,42,0.85); border:1px solid rgba(255,255,255,0.06); font-size:12px; color:#94a3b8; font-family:'JetBrains Mono',monospace; margin-bottom:24px; line-height:1.5;">
                <span style="color:#f59e0b; font-weight:700;">⚠ CATATAN:</span> <span id="sc-subtext">Perubahan data yang belum disimpan dapat hilang.</span>
              </div>

              <!-- Buttons Row -->
              <div style="display:flex; align-items:center; justify-content:flex-end; gap:12px;">
                <button id="sc-btn-cancel" type="button" style="padding:10px 20px; border-radius:12px; background:rgba(30,41,59,0.8); border:1px solid rgba(255,255,255,0.12); color:#f8fafc; font-size:13px; font-weight:700; cursor:pointer; transition:all 0.18s ease; display:flex; align-items:center; gap:6px;">
                  <span class="material-symbols-outlined" style="font-size:16px;">close</span>
                  <span id="sc-btn-cancel-text">Batal</span>
                </button>
                <button id="sc-btn-confirm" type="button" style="padding:10px 22px; border-radius:12px; background:linear-gradient(135deg, #ef4444, #dc2626); border:1px solid rgba(239,68,68,0.4); color:#ffffff; font-size:13px; font-weight:800; cursor:pointer; box-shadow:0 6px 20px rgba(239,68,68,0.35); transition:all 0.18s ease; display:flex; align-items:center; gap:6px;">
                  <span id="sc-confirm-icon" class="material-symbols-outlined" style="font-size:16px;">check</span>
                  <span id="sc-btn-confirm-text">Konfirmasi</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(el);
      this._modalEl = el;

      // Event listeners
      const backdrop = document.getElementById('sc-backdrop');
      const btnCancel = document.getElementById('sc-btn-cancel');
      const btnConfirm = document.getElementById('sc-btn-confirm');

      btnCancel.addEventListener('click', () => this._handleClose(false));
      btnConfirm.addEventListener('click', () => this._handleClose(true));
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) this._handleClose(false);
      });

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && backdrop.style.display === 'flex') {
          this._handleClose(false);
        }
      });
    },

    /**
     * Show custom Studio confirmation popup
     * @param {Object} options
     * @param {string} options.title - Header title
     * @param {string} options.message - Main message (bright, high readability)
     * @param {string} [options.subtext] - Detailed note / warning
     * @param {string} [options.icon] - Material symbol icon name (logout, delete, warning, etc.)
     * @param {string} [options.confirmText] - Confirm button label
     * @param {string} [options.cancelText] - Cancel button label
     * @param {'danger'|'warning'|'primary'} [options.type='danger'] - Color scheme
     * @returns {Promise<boolean>}
     */
    show(options = {}) {
      this.init();
      const backdrop = document.getElementById('sc-backdrop');
      const card = document.getElementById('sc-card');
      const topBar = document.getElementById('sc-top-bar');
      const iconBox = document.getElementById('sc-icon-box');
      const iconEl = document.getElementById('sc-icon');
      const titleEl = document.getElementById('sc-title');
      const badgeEl = document.getElementById('sc-badge');
      const msgEl = document.getElementById('sc-message');
      const subtextBox = document.getElementById('sc-subtext-box');
      const subtextEl = document.getElementById('sc-subtext');
      const btnConfirm = document.getElementById('sc-btn-confirm');
      const btnConfirmText = document.getElementById('sc-btn-confirm-text');
      const confirmIcon = document.getElementById('sc-confirm-icon');
      const btnCancelText = document.getElementById('sc-btn-cancel-text');

      const type = options.type || 'danger';
      const icon = options.icon || (type === 'danger' ? 'delete' : (type === 'warning' ? 'logout' : 'info'));

      titleEl.textContent = options.title || 'Konfirmasi Tindakan';
      msgEl.innerHTML = options.message || 'Apakah Anda yakin ingin melanjutkan tindakan ini?';
      btnConfirmText.textContent = options.confirmText || (type === 'danger' ? 'Hapus' : 'Ya, Lanjutkan');
      btnCancelText.textContent = options.cancelText || 'Batal';
      iconEl.textContent = icon;

      if (options.subtext) {
        subtextBox.style.display = 'block';
        subtextEl.textContent = options.subtext;
      } else {
        subtextBox.style.display = 'none';
      }

      // Dynamic colors by type
      if (type === 'danger') {
        topBar.style.background = 'linear-gradient(90deg, #ef4444, #b91c1c)';
        iconBox.style.background = 'rgba(239,68,68,0.14)';
        iconBox.style.borderColor = 'rgba(239,68,68,0.35)';
        iconEl.style.color = '#f87171';
        badgeEl.style.color = '#fca5a5';
        badgeEl.style.background = 'rgba(239,68,68,0.12)';
        badgeEl.style.borderColor = 'rgba(239,68,68,0.3)';
        badgeEl.textContent = 'HAPUS PERMANEN';
        btnConfirm.style.background = 'linear-gradient(135deg, #ef4444, #dc2626)';
        btnConfirm.style.borderColor = 'rgba(239,68,68,0.5)';
        btnConfirm.style.boxShadow = '0 6px 20px rgba(239,68,68,0.4)';
        confirmIcon.textContent = 'delete';
      } else if (type === 'warning') {
        topBar.style.background = 'linear-gradient(90deg, #f59e0b, #d97706)';
        iconBox.style.background = 'rgba(245,158,11,0.14)';
        iconBox.style.borderColor = 'rgba(245,158,11,0.35)';
        iconEl.style.color = '#fbbf24';
        badgeEl.style.color = '#fde68a';
        badgeEl.style.background = 'rgba(245,158,11,0.12)';
        badgeEl.style.borderColor = 'rgba(245,158,11,0.3)';
        badgeEl.textContent = 'SESI KERJA // KELUAR';
        btnConfirm.style.background = 'linear-gradient(135deg, #f59e0b, #d97706)';
        btnConfirm.style.borderColor = 'rgba(245,158,11,0.5)';
        btnConfirm.style.boxShadow = '0 6px 20px rgba(245,158,11,0.35)';
        confirmIcon.textContent = 'logout';
      } else {
        topBar.style.background = 'linear-gradient(90deg, #2563eb, #06b6d4)';
        iconBox.style.background = 'rgba(6,182,212,0.14)';
        iconBox.style.borderColor = 'rgba(6,182,212,0.35)';
        iconEl.style.color = '#38bdf8';
        badgeEl.style.color = '#bae6fd';
        badgeEl.style.background = 'rgba(37,99,235,0.12)';
        badgeEl.style.borderColor = 'rgba(6,182,212,0.3)';
        badgeEl.textContent = 'KONFIRMASI TINDAKAN';
        btnConfirm.style.background = 'linear-gradient(135deg, #2563eb, #1d4ed8)';
        btnConfirm.style.borderColor = 'rgba(37,99,235,0.5)';
        btnConfirm.style.boxShadow = '0 6px 20px rgba(37,99,235,0.35)';
        confirmIcon.textContent = 'check';
      }

      backdrop.style.display = 'flex';
      requestAnimationFrame(() => {
        backdrop.style.opacity = '1';
        card.style.transform = 'scale(1) translateY(0)';
      });

      return new Promise((resolve) => {
        this._resolvePromise = resolve;
      });
    },

    _handleClose(confirmed) {
      const backdrop = document.getElementById('sc-backdrop');
      const card = document.getElementById('sc-card');
      if (!backdrop) return;

      backdrop.style.opacity = '0';
      card.style.transform = 'scale(0.94) translateY(12px)';
      setTimeout(() => {
        backdrop.style.display = 'none';
        if (typeof this._resolvePromise === 'function') {
          this._resolvePromise(confirmed);
          this._resolvePromise = null;
        }
      }, 220);
    }
  };

  // Bootstrap when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => StudioConfirm.init());
  } else {
    StudioConfirm.init();
  }
})();
