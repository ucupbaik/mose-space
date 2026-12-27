// Studio OS Document & File Uploader Component
// Supports SPK, Invoices, Contracts, Rundown Run-Sheets, and Production Specs
(function() {
  if (window.DocumentUploader) return;

  window.DocumentUploader = {
    _activeModalEl: null,
    _currentCallback: null,

    init() {
      if (this._activeModalEl) return;
      const el = document.createElement('div');
      el.id = 'studio-uploader-modal-root';
      el.innerHTML = `
        <div id="doc-upload-backdrop" style="position:fixed; inset:0; z-index:9999990; background:rgba(4,7,14,0.85); backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px); display:none; align-items:center; justify-content:center; padding:16px; opacity:0; transition:opacity 0.25s cubic-bezier(0.16,1,0.3,1); font-family:'Plus Jakarta Sans',sans-serif;">
          <div id="doc-upload-card" style="background:#0c101d; border:1px solid rgba(255,255,255,0.12); box-shadow:0 24px 64px rgba(0,0,0,0.9), 0 0 0 1px rgba(56,189,248,0.15); border-radius:24px; width:100%; max-width:540px; overflow:hidden; transform:scale(0.95) translateY(12px); transition:transform 0.25s cubic-bezier(0.16,1,0.3,1);">
            
            <!-- Top Accent Line -->
            <div style="height:4px; width:100%; background:linear-gradient(90deg, #2563eb, #06b6d4, #10b981);"></div>

            <!-- Header -->
            <div style="padding:22px 26px 16px 26px; display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid rgba(255,255,255,0.07);">
              <div style="display:flex; align-items:center; gap:12px;">
                <div style="width:40px; height:40px; border-radius:12px; background:rgba(6,182,212,0.12); border:1px solid rgba(6,182,212,0.3); display:flex; align-items:center; justify-content:center;">
                  <span class="material-symbols-outlined" style="font-size:22px; color:#38bdf8;">upload_file</span>
                </div>
                <div>
                  <h3 id="doc-upload-title" style="margin:0; font-size:16px; font-weight:800; color:#ffffff; letter-spacing:0.01em;">
                    Upload Dokumen / SPK / Invoice
                  </h3>
                  <p id="doc-upload-subtitle" style="margin:2px 0 0 0; font-size:11.5px; color:#94a3b8; font-family:'JetBrains Mono',monospace;">
                    Pilih file pendukung untuk dilampirkan ke sistem
                  </p>
                </div>
              </div>
              <button onclick="DocumentUploader.close()" style="background:transparent; border:none; color:#94a3b8; cursor:pointer; padding:6px; border-radius:8px; display:flex; align-items:center; justify-content:center;">
                <span class="material-symbols-outlined" style="font-size:20px;">close</span>
              </button>
            </div>

            <!-- Dropzone Area -->
            <div style="padding:24px 26px;">
              <div id="doc-dropzone" style="border:2px dashed rgba(56,189,248,0.35); background:rgba(15,23,42,0.6); border-radius:18px; padding:32px 20px; text-align:center; cursor:pointer; transition:all 0.2s ease;">
                <input type="file" id="doc-file-input" style="display:none;" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.json">
                <div style="width:52px; height:52px; border-radius:16px; background:rgba(37,99,235,0.15); border:1px solid rgba(37,99,235,0.3); display:inline-flex; align-items:center; justify-content:center; margin-bottom:12px;">
                  <span class="material-symbols-outlined" style="font-size:28px; color:#60a5fa;">cloud_upload</span>
                </div>
                <h4 style="margin:0 0 6px 0; font-size:14.5px; font-weight:700; color:#ffffff;">
                  Klik untuk pilih file atau seret file ke sini
                </h4>
                <p style="margin:0 0 14px 0; font-size:12px; color:#94a3b8; line-height:1.5;">
                  Format didukung: <b>PDF, Word (DOCX), Excel (XLSX), Gambar (PNG/JPG)</b>
                </p>
                <div style="display:inline-flex; align-items:center; gap:6px; background:rgba(255,255,255,0.06); padding:4px 12px; border-radius:20px; font-family:'JetBrains Mono',monospace; font-size:10.5px; color:#38bdf8;">
                  <span class="material-symbols-outlined" style="font-size:13px;">verified</span>
                  <span>Maksimal ukuran file: 25 MB</span>
                </div>
              </div>

              <!-- Upload Progress Bar (Hidden by default) -->
              <div id="doc-upload-progress-wrap" style="display:none; margin-top:16px; background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.08); border-radius:14px; padding:14px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; font-size:12px; font-family:'JetBrains Mono',monospace;">
                  <span id="doc-upload-filename" style="color:#ffffff; font-weight:700; truncate;">document.pdf</span>
                  <span id="doc-upload-pct" style="color:#10b981; font-weight:800;">0%</span>
                </div>
                <div style="height:6px; width:100%; background:rgba(255,255,255,0.08); border-radius:99px; overflow:hidden;">
                  <div id="doc-upload-bar" style="height:100%; width:0%; background:linear-gradient(90deg, #2563eb, #10b981); transition:width 0.15s ease;"></div>
                </div>
              </div>

              <!-- Attached Files Preview List -->
              <div id="doc-attached-list" style="margin-top:16px; display:none; flex-direction:column; gap:8px;">
                <!-- Dynamically populated -->
              </div>
            </div>

            <!-- Footer Buttons -->
            <div style="padding:16px 26px; background:rgba(10,14,26,0.9); border-top:1px solid rgba(255,255,255,0.07); display:flex; align-items:center; justify-content:space-between;">
              <span style="font-size:11px; color:#64748b; font-family:'JetBrains Mono',monospace;">
                Tersimpan di Cloud Storage Studio OS
              </span>
              <div style="display:flex; gap:10px;">
                <button onclick="DocumentUploader.close()" style="padding:9px 18px; border-radius:12px; background:rgba(30,41,59,0.7); border:1px solid rgba(255,255,255,0.1); color:#f8fafc; font-size:12.5px; font-weight:700; cursor:pointer;">
                  Batal
                </button>
                <button id="doc-btn-submit" onclick="DocumentUploader.confirmAttachment()" style="padding:9px 20px; border-radius:12px; background:linear-gradient(135deg, #2563eb, #1d4ed8); border:1px solid rgba(37,99,235,0.5); color:#ffffff; font-size:12.5px; font-weight:800; cursor:pointer; box-shadow:0 4px 16px rgba(37,99,235,0.35);">
                  Lampirkan Dokumen
                </button>
              </div>
            </div>

          </div>
        </div>
      `;
      document.body.appendChild(el);
      this._activeModalEl = el;

      this._bindEvents();
    },

    _bindEvents() {
      const dropzone = document.getElementById('doc-dropzone');
      const fileInput = document.getElementById('doc-file-input');

      dropzone.addEventListener('click', () => fileInput.click());

      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = '#38bdf8';
        dropzone.style.background = 'rgba(6,182,212,0.12)';
      });

      dropzone.addEventListener('dragleave', () => {
        dropzone.style.borderColor = 'rgba(56,189,248,0.35)';
        dropzone.style.background = 'rgba(15,23,42,0.6)';
      });

      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = 'rgba(56,189,248,0.35)';
        dropzone.style.background = 'rgba(15,23,42,0.6)';
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          this._handleFile(e.dataTransfer.files[0]);
        }
      });

      fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
          this._handleFile(e.target.files[0]);
        }
      });
    },

    _selectedFile: null,

    _handleFile(file) {
      if (!file) return;
      this._selectedFile = file;

      const progressWrap = document.getElementById('doc-upload-progress-wrap');
      const fnEl = document.getElementById('doc-upload-filename');
      const pctEl = document.getElementById('doc-upload-pct');
      const barEl = document.getElementById('doc-upload-bar');
      const listEl = document.getElementById('doc-attached-list');

      fnEl.textContent = file.name;
      progressWrap.style.display = 'block';
      barEl.style.width = '0%';
      pctEl.textContent = '0%';

      // Simulate smooth upload progress
      let p = 0;
      const interval = setInterval(() => {
        p += Math.floor(Math.random() * 25) + 15;
        if (p >= 100) {
          p = 100;
          clearInterval(interval);
          barEl.style.width = '100%';
          pctEl.textContent = '100% (Selesai)';
          setTimeout(() => {
            progressWrap.style.display = 'none';
            this._renderAttachedCard(file);
          }, 350);
        } else {
          barEl.style.width = p + '%';
          pctEl.textContent = p + '%';
        }
      }, 70);
    },

    _renderAttachedCard(file) {
      const listEl = document.getElementById('doc-attached-list');
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      listEl.style.display = 'flex';
      listEl.innerHTML = `
        <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(56,189,248,0.3); border-radius:14px; padding:12px 16px; display:flex; align-items:center; justify-content:space-between; gap:12px;">
          <div style="display:flex; align-items:center; gap:10px; overflow:hidden;">
            <div style="width:34px; height:34px; border-radius:10px; background:rgba(16,185,129,0.15); border:1px solid rgba(16,185,129,0.3); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
              <span class="material-symbols-outlined" style="font-size:18px; color:#34d399;">description</span>
            </div>
            <div style="overflow:hidden;">
              <div style="font-size:13px; font-weight:700; color:#ffffff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                ${file.name}
              </div>
              <div style="font-size:11px; color:#94a3b8; font-family:'JetBrains Mono',monospace;">
                ${sizeMb} MB &bull; Siap dilampirkan
              </div>
            </div>
          </div>
          <button onclick="DocumentUploader.removeFile()" style="background:rgba(239,68,68,0.12); border:1px solid rgba(239,68,68,0.3); border-radius:8px; padding:6px; color:#f87171; cursor:pointer; display:flex; align-items:center; justify-content:center;">
            <span class="material-symbols-outlined" style="font-size:16px;">delete</span>
          </button>
        </div>
      `;
    },

    removeFile() {
      if (window.StudioConfirm) {
        StudioConfirm.show({
          title: 'Hapus Dokumen?',
          message: `Apakah Anda yakin ingin membatalkan lampiran dokumen ini?`,
          confirmText: 'Hapus File',
          type: 'danger'
        }).then(yes => {
          if (yes) {
            this._selectedFile = null;
            document.getElementById('doc-attached-list').style.display = 'none';
            document.getElementById('doc-file-input').value = '';
          }
        });
      } else {
        this._selectedFile = null;
        document.getElementById('doc-attached-list').style.display = 'none';
        document.getElementById('doc-file-input').value = '';
      }
    },

    open({ title, subtitle, callback }) {
      this.init();
      this._currentCallback = callback;
      this._selectedFile = null;
      document.getElementById('doc-attached-list').style.display = 'none';
      document.getElementById('doc-upload-progress-wrap').style.display = 'none';
      document.getElementById('doc-file-input').value = '';

      if (title) document.getElementById('doc-upload-title').textContent = title;
      if (subtitle) document.getElementById('doc-upload-subtitle').textContent = subtitle;

      const backdrop = document.getElementById('doc-upload-backdrop');
      const card = document.getElementById('doc-upload-card');
      backdrop.style.display = 'flex';
      requestAnimationFrame(() => {
        backdrop.style.opacity = '1';
        card.style.transform = 'scale(1) translateY(0)';
      });
    },

    close() {
      const backdrop = document.getElementById('doc-upload-backdrop');
      const card = document.getElementById('doc-upload-card');
      if (!backdrop) return;
      backdrop.style.opacity = '0';
      card.style.transform = 'scale(0.95) translateY(12px)';
      setTimeout(() => {
        backdrop.style.display = 'none';
      }, 200);
    },

    confirmAttachment() {
      if (!this._selectedFile) {
        if (window.Toast) Toast.show('Silakan pilih atau unggah file terlebih dahulu.', 'warning');
        else alert('Silakan pilih file terlebih dahulu.');
        return;
      }
      const filename = this._selectedFile.name;
      if (typeof this._currentCallback === 'function') {
        this._currentCallback(filename, this._selectedFile);
      }
      this.close();
      if (window.Toast) Toast.show(`Dokumen '${filename}' berhasil dilampirkan!`, 'success');
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => DocumentUploader.init());
  } else {
    DocumentUploader.init();
  }
})();
