// View: Projects Manager
window.ProjectsView = {
  projects: [],

  async render() {
    const user = AppState.currentUser;
    if (!user) {
      return `
        <div class="container" style="text-align:center; padding:80px 20px;">
          <span class="material-symbols-outlined" style="font-size:64px; color:var(--primary-amber);">lock</span>
          <h1 style="font-family:var(--font-display); font-size:24px; color:var(--text-primary); margin-top:12px;">Sesi Belum Masuk</h1>
          <p style="color:var(--text-secondary); font-size:13px; margin:8px 0 20px;">Silakan masuk ke akun Anda terlebih dahulu untuk mengelola proyek produksi siaran.</p>
          <button class="btn btn-primary" onclick="App.navigate('auth')">
            <span class="material-symbols-outlined">login</span> Masuk ke Akun
          </button>
        </div>
      `;
    }

    try {
      const res = await API.get('/api/projects');
      this.projects = res.projects || [];
    } catch(err) {
      this.projects = [];
    }

    return `
      <div class="container">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:32px; flex-wrap:wrap; gap:16px;">
          <div>
            <h1 style="font-family:var(--font-display); font-size:24px; font-weight:700; color:var(--text-primary); letter-spacing:0.02em;">
              Daftar Proyek Produksi Siaran
            </h1>
            <p style="color:var(--text-secondary); font-size:13px; margin-top:4px; line-height:1.6;">
              Pilih proyek aktif untuk menghubungkan seluruh instrumen kerja (CamPlot, Live Setup, Rundown, Timer, DMX, CAD).
            </p>
          </div>

          <button class="btn btn-primary" onclick="ProjectsView.openCreateModal()" style="padding:10px 20px;">
            <span class="material-symbols-outlined">add_box</span> Tambah Proyek Baru
          </button>
        </div>

        <!-- Project Cards Grid -->
        <div class="projects-grid">
          ${this.projects.map(p => `
            <div class="panel panel-grid-item" style="display:flex; flex-direction:column; justify-content:space-between; margin-bottom:0; ${p.is_important ? 'border-color:var(--primary-amber); box-shadow:var(--shadow-glow-amber);' : ''}">
              <div class="panel-header">
                <div style="display:flex; align-items:center; gap:10px;">
                  ${p.is_important ? `<span class="material-symbols-outlined" style="color:var(--primary-amber);" title="Proyek Penting (Pinned oleh Admin)">star</span>` : ''}
                  <span class="panel-title">${p.title}</span>
                </div>
                <span class="badge badge-${p.status}">${p.status.toUpperCase()}</span>
              </div>

              <div class="panel-body" style="flex:1; padding:24px;">
                <div style="margin-bottom:16px; font-size:13px; line-height:1.65;">
                  <div style="color:var(--text-secondary);">Venue: <b style="color:var(--text-primary);">${p.venue || 'TBA'}</b></div>
                  <div style="color:var(--text-secondary);">Klien: <b style="color:var(--text-primary);">${p.client_name || 'Standard Client'}</b></div>
                  <div style="color:var(--text-muted); font-size:11.5px; margin-top:6px;">Dibuat oleh: ${p.creator_name || 'System Admin'}</div>
                </div>

                <div style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:8px; padding:12px 14px; display:grid; grid-template-columns: 1fr 1fr 1fr; gap:10px; text-align:center; font-family:var(--font-mono); font-size:11.5px;">
                  <div>
                    <div style="color:var(--text-muted); font-size:9.5px;">KAMERA</div>
                    <div style="color:var(--primary-amber); font-weight:700; margin-top:2px;">${p.camera_count !== undefined && p.camera_count !== null ? p.camera_count : 0} Feeds</div>
                  </div>
                  <div>
                    <div style="color:var(--text-muted); font-size:9.5px;">RUNDOWN</div>
                    <div style="color:var(--sync-emerald); font-weight:700; margin-top:2px;">${p.session_count !== undefined && p.session_count !== null ? p.session_count : 0} Sesi</div>
                  </div>
                  <div>
                    <div style="color:var(--text-muted); font-size:9.5px;">AUDIO</div>
                    <div style="color:var(--accent-cyan); font-weight:700; margin-top:2px;">${p.audio_channels ? p.audio_channels + ' CH' : 'STANDBY'}</div>
                  </div>
                </div>
              </div>

              <div class="modal-footer" style="padding:14px 20px;">
                ${user.role === 'admin' ? `
                  <button class="btn btn-secondary btn-sm" onclick="ProjectsView.toggleImportant('${p.id}', ${p.is_important ? 0 : 1})">
                    <span class="material-symbols-outlined" style="color:${p.is_important ? 'var(--primary-amber)' : 'var(--text-muted)'}; font-size:16px;">star</span>
                    ${p.is_important ? 'Unpin' : 'Jadikan Penting'}
                  </button>
                  <button class="btn btn-secondary btn-sm" onclick="ProjectsView.deleteProject('${p.id}')" style="color:var(--alert-red);">
                    <span class="material-symbols-outlined" style="font-size:16px;">delete</span>
                  </button>
                ` : ''}

                <button class="btn btn-primary btn-sm" style="margin-left:auto;" onclick="ProjectsView.selectProject('${p.id}')">
                  Buka Proyek <span class="material-symbols-outlined" style="font-size:14px;">arrow_forward</span>
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  async selectProject(id) {
    try {
      const res = await API.get(`/api/projects/${id}`);
      AppState.currentProject = res.project;
      Toast.show(`Proyek aktif dialihkan ke: ${res.project.title}`, 'success');
      App.navigate('dashboard');
    } catch(err) {
      Toast.show(err.message, 'danger');
    }
  },

  async toggleImportant(id, newVal) {
    try {
      await API.put(`/api/projects/${id}/important`, { is_important: newVal });
      Toast.show(newVal ? 'Proyek ditandai sebagai Prioritas Utama (Pinned)' : 'Status prioritas proyek dilepas', 'cyan');
      App.render();
    } catch(err) {
      Toast.show(err.message, 'danger');
    }
  },

  async deleteProject(id) {
    if (!confirm('Apakah Anda yakin ingin menghapus proyek ini secara permanen?')) return;
    try {
      await API.delete(`/api/projects/${id}`);
      Toast.show('Proyek berhasil dihapus', 'success');
      App.render();
    } catch(err) {
      Toast.show(err.message, 'danger');
    }
  },

  openCreateModal() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'create-project-modal';
    overlay.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <div class="modal-title">Tambah Proyek Produksi Baru</div>
          <button class="modal-close" onclick="document.getElementById('create-project-modal').remove()">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
        <form onsubmit="ProjectsView.handleCreateSubmit(event)">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Nama / Judul Acara Siaran</label>
              <input type="text" class="form-control" id="new-proj-title" placeholder="misal: Jakarta Esports Championship 2026" required>
            </div>
            <div class="form-group">
              <label class="form-label">Nama Klien / Penyelenggara</label>
              <input type="text" class="form-control" id="new-proj-client" placeholder="misal: PT Telkom Indonesia Tbk" required>
            </div>
            <div class="form-group">
              <label class="form-label">Lokasi / Nama Venue Panggung</label>
              <input type="text" class="form-control" id="new-proj-venue" placeholder="misal: ICE BSD Hall 3" required>
            </div>
            <div class="form-group">
              <label class="form-label">Status Awal</label>
              <select class="form-control" id="new-proj-status">
                <option value="planning">PLANNING (Perencanaan Awal)</option>
                <option value="rehearsal">REHEARSAL (Gladi Resik)</option>
                <option value="live">LIVE (Sedang Berlangsung)</option>
              </select>
            </div>
            ${AppState.currentUser?.role === 'admin' ? `
              <div class="form-group">
                <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
                  <input type="checkbox" id="new-proj-important">
                  <span style="font-size:12px; color:var(--primary-amber); font-weight:600;">Jadikan Proyek Prioritas Penting (Admin Featured)</span>
                </label>
              </div>
            ` : ''}
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="document.getElementById('create-project-modal').remove()">Batal</button>
            <button type="submit" class="btn btn-primary">Simpan Proyek</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(overlay);
  },

  async handleCreateSubmit(e) {
    e.preventDefault();
    const title = document.getElementById('new-proj-title').value.trim();
    const client_name = document.getElementById('new-proj-client').value.trim();
    const venue = document.getElementById('new-proj-venue').value.trim();
    const status = document.getElementById('new-proj-status').value;
    const is_important = document.getElementById('new-proj-important') ? document.getElementById('new-proj-important').checked : false;

    if (!title) {
      Toast.show('Judul proyek wajib diisi!', 'warning');
      return;
    }

    const newProj = {
      id: 'proj_' + Date.now(),
      title,
      client_name: client_name || 'Standard Client',
      venue: venue || 'Main Stage',
      status: status || 'planning',
      is_important: is_important ? 1 : 0,
      creator_name: AppState.currentUser ? AppState.currentUser.name : 'Guest Producer',
      camera_count: 3,
      session_count: 4
    };

    try {
      const res = await API.post('/api/projects', {
        title, client_name, venue, status, is_important
      });
      if (res && res.id) newProj.id = res.id;
    } catch(err) {
      console.warn('API post failed, using local session state:', err);
    }

    // Save project state
    AppState.currentProject = newProj;
    if (!this.projects) this.projects = [];
    this.projects.unshift(newProj);

    const modal = document.getElementById('create-project-modal');
    if (modal) modal.remove();

    Toast.show(`✅ Proyek Baru "${title}" Berhasil Dibuat dan Diaktifkan!`, 'success');
    App.navigate('dashboard');
  }
};
