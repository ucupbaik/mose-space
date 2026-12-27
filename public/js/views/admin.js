// View: Admin Management Console (Conforming to PROJECT_MASTER_SPEC_V3 & V2)
window.AdminView = {
  activeTab: 'users',
  modules: [], // 'users', 'customers', 'review', 'batches', 'logs', 'payments', 'equipment'
  users: [],
  customers: [],
  reviewQueue: [],
  batches: [],
  logs: [],
  payments: [],
  paymentStats: null,
  tokens: [],
  promos: [],
  equipment: [],

  async render() {
    const user = AppState.currentUser;
    if (!user || user.role !== 'admin') {
      return `
        <div class="container" style="text-align:center; padding:80px 20px;">
          <span class="material-symbols-outlined" style="font-size:64px; color:var(--alert-red);">lock</span>
          <h1 style="font-family:var(--font-display); font-size:24px; color:var(--text-primary); margin-top:12px;">Akses Terbatas: Hanya untuk Administrator</h1>
          <p style="color:var(--text-secondary); font-size:13px; margin:8px 0 20px;">Halaman ini memerlukan hak akses penuh Super Administrator (Role: Admin).</p>
          <button class="btn btn-primary" onclick="App.navigate('auth')">
            <span class="material-symbols-outlined">login</span> Masuk dengan Akun Administrator
          </button>
        </div>
      `;
    }

    let hashParams = new URLSearchParams();
    if (window.location.hash && window.location.hash.includes('?')) {
      hashParams = new URLSearchParams(window.location.hash.split('?')[1]);
    }
    const urlParams = new URLSearchParams(window.location.search);
    const reqTab = urlParams.get('tab') || hashParams.get('tab');
    if (reqTab && ['users', 'customers', 'review', 'batches', 'equipment', 'payments', 'logs', 'modules'].includes(reqTab)) {
      this.activeTab = reqTab;
    }

    try {
      if (this.activeTab === 'users') {
        const res = await API.get('/api/users').catch(() => null);
        this.users = (res && Array.isArray(res.users)) ? res.users : [];
      } else if (this.activeTab === 'customers') {
        const res = await API.get('/api/customers');
        this.customers = res.customers || [];
      } else if (this.activeTab === 'review') {
        const res = await API.get('/api/equipment?needs_review=1&limit=50');
        this.reviewQueue = res.items || [];
      } else if (this.activeTab === 'batches') {
        const res = await API.get('/api/equipment/import-batches');
        this.batches = res.batches || [];
      } else if (this.activeTab === 'logs') {
        const res = await API.get('/api/logs?limit=50');
        this.logs = res.logs || [];
      } else if (this.activeTab === 'modules') {
        const res = await API.get('/api/system/modules-status').catch(() => null);
        this.modules = (res && Array.isArray(res.modules)) ? res.modules : [];
      } else if (this.activeTab === 'payments') {
        const [pRes, sRes, tRes, prRes] = await Promise.all([
          API.get('/api/payments').catch(() => ({ payments: [] })),
          API.get('/api/admin/payments/stats').catch(() => null),
          API.get('/api/admin/tokens').catch(() => ({ tokens: [] })),
          API.get('/api/admin/promos').catch(() => ({ promos: [] }))
        ]);
        this.payments = pRes.payments || [];
        this.paymentStats = sRes;
        this.tokens = tRes.tokens || [];
        this.promos = prRes.promos || [];
      } else if (this.activeTab === 'equipment') {
        const res = await API.get('/api/equipment?limit=50');
        this.equipment = res.items || [];
      }
    } catch(err) {
      console.error(err);
    }

    return `
      <div class="container">
        <!-- Admin Console Masthead -->
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:28px; flex-wrap:wrap; gap:16px;">
          <div>
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:6px;">
              <span class="badge" style="background:rgba(168, 85, 247, 0.2); color:var(--purple-accent); border:1px solid var(--purple-accent); padding:4px 10px;">
                SUPER ADMIN OPERATIONS &bull; SPEC V3
              </span>
              <span style="font-family:var(--font-mono); font-size:11.5px; color:var(--text-muted);">POSTGRESQL-COMPATIBLE RUNTIME</span>
            </div>
            <h1 style="font-family:var(--font-display); font-size:26px; font-weight:700; color:var(--text-primary); letter-spacing:0.02em;">
              Pusat Kendali Administrator & Tata Kelola Sistem
            </h1>
          </div>

          <!-- Master Data Stats -->
          <div style="display:flex; gap:14px;">
            <div class="telemetry-pill" style="padding:8px 16px;">
              <span style="color:var(--text-muted);">Master Records:</span>
              <b style="color:var(--sync-emerald);">5,906</b>
            </div>
            <div class="telemetry-pill" style="padding:8px 16px;">
              <span style="color:var(--text-muted);">Needs Review:</span>
              <b style="color:var(--warning-yellow);">4,641</b>
            </div>
          </div>
        </div>

        <!-- Admin Navigation Ribbon Tabs -->
        <div style="display:flex; gap:8px; border-bottom:1px solid var(--surface-border); padding-bottom:14px; margin-bottom:24px; flex-wrap:wrap;">
          <button class="btn ${this.activeTab === 'modules' ? 'btn-primary' : 'btn-secondary'}" onclick="AdminView.switchTab('modules')" style="padding:9px 18px; border-color:var(--primary-amber); background:${this.activeTab === 'modules' ? '' : 'rgba(245,158,11,0.1)'};">
            <span class="material-symbols-outlined" style="color:var(--primary-amber); font-size:18px;">toggle_on</span>
            <span>Kontrol Status Modul</span>
            <span class="badge badge-amber" style="font-size:9px; padding:1px 5px; margin-left:4px;">BARU</span>
          </button>
          <button class="btn ${this.activeTab === 'users' ? 'btn-primary' : 'btn-secondary'}" onclick="AdminView.switchTab('users')" style="padding:9px 18px;">
            <span class="material-symbols-outlined">group</span> Pengguna (${this.users.length})
          </button>
          <button class="btn ${this.activeTab === 'customers' ? 'btn-primary' : 'btn-secondary'}" onclick="AdminView.switchTab('customers')" style="padding:9px 18px;">
            <span class="material-symbols-outlined">business</span> Pelanggan / Klien
          </button>
          <button class="btn ${this.activeTab === 'review' ? 'btn-primary' : 'btn-secondary'}" onclick="AdminView.switchTab('review')" style="padding:9px 18px;">
            <span class="material-symbols-outlined" style="color:var(--warning-yellow);">rule</span> Review Queue (BELUM DIPROSES)
          </button>
          <button class="btn ${this.activeTab === 'batches' ? 'btn-primary' : 'btn-secondary'}" onclick="AdminView.switchTab('batches')" style="padding:9px 18px;">
            <span class="material-symbols-outlined">history</span> Riwayat Batch Import
          </button>
          <button class="btn ${this.activeTab === 'equipment' ? 'btn-primary' : 'btn-secondary'}" onclick="AdminView.switchTab('equipment')" style="padding:9px 18px;">
            <span class="material-symbols-outlined">inventory_2</span> Master Catalog (5,906)
          </button>
          <button class="btn ${this.activeTab === 'payments' ? 'btn-primary' : 'btn-secondary'}" onclick="AdminView.switchTab('payments')" style="padding:9px 18px;">
            <span class="material-symbols-outlined">payments</span> Pembayaran
          </button>
          <button class="btn ${this.activeTab === 'logs' ? 'btn-primary' : 'btn-secondary'}" onclick="AdminView.switchTab('logs')" style="padding:9px 18px;">
            <span class="material-symbols-outlined">terminal</span> Audit Logs
          </button>
        </div>

        <!-- Tab Content -->
        ${this.renderTabContent()}
      </div>
    `;
  },

  async switchTab(tab) {
    this.activeTab = tab;
    try {
      window.history.replaceState(null, '', '/#/admin?tab=' + tab);
    } catch(e) {}
    try {
      if (tab === 'users') {
        const res = await API.get('/api/users').catch(() => null);
        this.users = (res && Array.isArray(res.users)) ? res.users : [];
      } else if (tab === 'customers') {
        const res = await API.get('/api/customers').catch(() => null);
        this.customers = (res && Array.isArray(res.customers)) ? res.customers : [];
      } else if (tab === 'review') {
        const res = await API.get('/api/equipment?needs_review=1&limit=50').catch(() => null);
        this.reviewQueue = (res && Array.isArray(res.items)) ? res.items : [];
      } else if (tab === 'batches') {
        const res = await API.get('/api/equipment/import-batches').catch(() => null);
        this.batches = (res && Array.isArray(res.batches)) ? res.batches : [];
      } else if (tab === 'equipment') {
        const res = await API.get('/api/equipment?limit=50').catch(() => null);
        this.equipment = (res && Array.isArray(res.items)) ? res.items : [];
      } else if (tab === 'payments') {
        const [pRes, sRes, tRes, prRes] = await Promise.all([
          API.get('/api/payments').catch(() => ({ payments: [] })),
          API.get('/api/admin/payments/stats').catch(() => null),
          API.get('/api/admin/tokens').catch(() => ({ tokens: [] })),
          API.get('/api/admin/promos').catch(() => ({ promos: [] }))
        ]);
        this.payments = pRes.payments || [];
        this.paymentStats = sRes;
        this.tokens = tRes.tokens || [];
        this.promos = prRes.promos || [];
      } else if (tab === 'logs') {
        const res = await API.get('/api/logs?limit=50').catch(() => null);
        this.logs = (res && Array.isArray(res.logs)) ? res.logs : [];
      } else if (tab === 'modules') {
        const res = await API.get('/api/system/modules-status').catch(() => null);
        this.modules = (res && Array.isArray(res.modules)) ? res.modules : [];
      }
    } catch(e) {}
    App.render();
  },

  renderTabContent() {
    if (this.activeTab === 'users') return this.renderUsersTab();
    if (this.activeTab === 'customers') return this.renderCustomersTab();
    if (this.activeTab === 'review') return this.renderReviewTab();
    if (this.activeTab === 'batches') return this.renderBatchesTab();
    if (this.activeTab === 'equipment') return this.renderEquipmentTab();
    if (this.activeTab === 'payments') return this.renderPaymentsTab();
    if (this.activeTab === 'logs') return this.renderLogsTab();
    if (this.activeTab === 'modules') return this.renderModulesControl();
  },

  // 1. Users Tab
  renderUsersTab() {
    const totalUsers = this.users.length;
    const adminCount = this.users.filter(u => u.role === 'admin').length;
    const crewCount = this.users.filter(u => u.role === 'user').length;
    const activeCount = this.users.filter(u => u.subscription_status === 'active' || (u.plan_type && u.plan_type !== 'free')).length;

    // Filter users based on search & filter state
    const query = (this.userSearchQuery || '').toLowerCase().trim();
    const roleFilter = this.userRoleFilter || 'all';
    const planFilter = this.userPlanFilter || 'all';

    const filteredUsers = this.users.filter(u => {
      const nameMatch = (u.name || u.full_name || '').toLowerCase().includes(query);
      const emailMatch = (u.email || '').toLowerCase().includes(query);
      const idMatch = (u.id || '').toLowerCase().includes(query);
      const companyMatch = (u.company || '').toLowerCase().includes(query);
      const matchesSearch = !query || nameMatch || emailMatch || idMatch || companyMatch;

      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      const matchesPlan = planFilter === 'all' || 
        (planFilter === 'active' && (u.subscription_status === 'active' || u.plan_type !== 'free')) ||
        (planFilter === 'free' && (!u.plan_type || u.plan_type === 'free'));

      return matchesSearch && matchesRole && matchesPlan;
    });

    const getInitials = (name) => {
      if (!name) return 'U';
      const parts = name.trim().split(' ');
      return parts.length > 1 ? (parts[0][0] + parts[1][0]).toUpperCase() : parts[0].substring(0, 2).toUpperCase();
    };

    const avatarGradients = [
      'linear-gradient(135deg, #2563eb, #38bdf8)',
      'linear-gradient(135deg, #7c3aed, #c084fc)',
      'linear-gradient(135deg, #059669, #34d399)',
      'linear-gradient(135deg, #d97706, #fbbf24)',
      'linear-gradient(135deg, #dc2626, #f87171)',
      'linear-gradient(135deg, #0284c7, #38bdf8)'
    ];

    return `
      <!-- 4-Card Dashboard Metrics (Modern UI Spec) -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:14px; margin-bottom:24px;">
        <div style="background:rgba(16,20,31,0.85); border:1px solid rgba(255,255,255,0.08); border-radius:14px; padding:18px; position:relative; overflow:hidden; box-shadow:0 4px 20px rgba(0,0,0,0.35);">
          <div style="position:absolute; top:0; left:0; right:0; height:2px; background:linear-gradient(90deg, #38bdf8, transparent);"></div>
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div>
              <div style="font-size:11px; font-weight:700; letter-spacing:0.08em; color:#94a3b8; text-transform:uppercase;">TOTAL PENGGUNA</div>
              <div style="font-family:var(--font-display); font-size:28px; font-weight:800; color:#ffffff; margin-top:6px;">${totalUsers}</div>
              <div style="font-size:11px; color:#38bdf8; margin-top:4px;">Semua Akun Terdaftar</div>
            </div>
            <div style="width:42px; height:42px; border-radius:10px; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.25); display:flex; align-items:center; justify-content:center; color:#38bdf8;">
              <span class="material-symbols-outlined">group</span>
            </div>
          </div>
        </div>

        <div style="background:rgba(16,20,31,0.85); border:1px solid rgba(255,255,255,0.08); border-radius:14px; padding:18px; position:relative; overflow:hidden; box-shadow:0 4px 20px rgba(0,0,0,0.35);">
          <div style="position:absolute; top:0; left:0; right:0; height:2px; background:linear-gradient(90deg, #a855f7, transparent);"></div>
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div>
              <div style="font-size:11px; font-weight:700; letter-spacing:0.08em; color:#94a3b8; text-transform:uppercase;">SUPER ADMIN</div>
              <div style="font-family:var(--font-display); font-size:28px; font-weight:800; color:#ffffff; margin-top:6px;">${adminCount}</div>
              <div style="font-size:11px; color:#c084fc; margin-top:4px;">Full System Control</div>
            </div>
            <div style="width:42px; height:42px; border-radius:10px; background:rgba(168,85,247,0.12); border:1px solid rgba(168,85,247,0.25); display:flex; align-items:center; justify-content:center; color:#c084fc;">
              <span class="material-symbols-outlined">shield_person</span>
            </div>
          </div>
        </div>

        <div style="background:rgba(16,20,31,0.85); border:1px solid rgba(255,255,255,0.08); border-radius:14px; padding:18px; position:relative; overflow:hidden; box-shadow:0 4px 20px rgba(0,0,0,0.35);">
          <div style="position:absolute; top:0; left:0; right:0; height:2px; background:linear-gradient(90deg, #06b6d4, transparent);"></div>
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div>
              <div style="font-size:11px; font-weight:700; letter-spacing:0.08em; color:#94a3b8; text-transform:uppercase;">STUDIO CREW</div>
              <div style="font-family:var(--font-display); font-size:28px; font-weight:800; color:#ffffff; margin-top:6px;">${crewCount}</div>
              <div style="font-size:11px; color:#22d3ee; margin-top:4px;">Operator & Klien</div>
            </div>
            <div style="width:42px; height:42px; border-radius:10px; background:rgba(6,182,212,0.12); border:1px solid rgba(6,182,212,0.25); display:flex; align-items:center; justify-content:center; color:#22d3ee;">
              <span class="material-symbols-outlined">badge</span>
            </div>
          </div>
        </div>

        <div style="background:rgba(16,20,31,0.85); border:1px solid rgba(255,255,255,0.08); border-radius:14px; padding:18px; position:relative; overflow:hidden; box-shadow:0 4px 20px rgba(0,0,0,0.35);">
          <div style="position:absolute; top:0; left:0; right:0; height:2px; background:linear-gradient(90deg, #10b981, transparent);"></div>
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div>
              <div style="font-size:11px; font-weight:700; letter-spacing:0.08em; color:#94a3b8; text-transform:uppercase;">LISENSI AKTIF</div>
              <div style="font-family:var(--font-display); font-size:28px; font-weight:800; color:#ffffff; margin-top:6px;">${activeCount}</div>
              <div style="font-size:11px; color:#34d399; margin-top:4px;">Pro / Enterprise Active</div>
            </div>
            <div style="width:42px; height:42px; border-radius:10px; background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.25); display:flex; align-items:center; justify-content:center; color:#34d399;">
              <span class="material-symbols-outlined">verified</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Main Panel & High-End Table Container -->
      <div style="background:rgba(16,20,31,0.92); border:1px solid rgba(255,255,255,0.08); border-radius:16px; box-shadow:0 12px 36px rgba(0,0,0,0.45); overflow:hidden;">
        
        <!-- Toolbar: Title, Search & Filters -->
        <div style="padding:18px 22px; border-bottom:1px solid rgba(255,255,255,0.08); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; background:rgba(255,255,255,0.015);">
          <div>
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="material-symbols-outlined" style="color:#38bdf8; font-size:22px;">manage_accounts</span>
              <h2 style="font-family:var(--font-display); font-size:17px; font-weight:700; color:#ffffff; margin:0;">
                Tabel Pengguna & Manajemen Hak Akses
              </h2>
              <span style="background:rgba(56,189,248,0.15); color:#38bdf8; font-size:11px; font-weight:700; padding:2px 8px; border-radius:20px; border:1px solid rgba(56,189,248,0.3);">
                ${filteredUsers.length} Ditampilkan
              </span>
            </div>
            <p style="font-size:12px; color:#94a3b8; margin:4px 0 0 0;">
              Kelola role, lisensi langganan, dan keamanan akun kru produksi siaran Studio OS.
            </p>
          </div>

          <!-- Controls: Search, Filters, Add Button -->
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <!-- Search Input -->
            <div style="position:relative; width:220px;">
              <span class="material-symbols-outlined" style="position:absolute; left:10px; top:50%; transform:translateY(-50%); font-size:16px; color:#64748b;">search</span>
              <input 
                type="text" 
                placeholder="Cari nama, email, ID..." 
                value="${this.userSearchQuery || ''}"
                oninput="AdminView.handleUserSearch(this.value)"
                style="width:100%; padding:8px 12px 8px 32px; background:#080a0f; border:1px solid rgba(255,255,255,0.12); border-radius:8px; color:#ffffff; font-size:12px; outline:none;"
              >
            </div>

            <!-- Role Filter -->
            <select 
              onchange="AdminView.handleUserFilter('role', this.value)"
              style="padding:8px 12px; background:#080a0f; border:1px solid rgba(255,255,255,0.12); border-radius:8px; color:#ffffff; font-size:12px; outline:none;"
            >
              <option value="all" ${roleFilter === 'all' ? 'selected' : ''}>Semua Role</option>
              <option value="admin" ${roleFilter === 'admin' ? 'selected' : ''}>Super Admin</option>
              <option value="user" ${roleFilter === 'user' ? 'selected' : ''}>Studio Crew</option>
            </select>

            <!-- Plan Filter -->
            <select 
              onchange="AdminView.handleUserFilter('plan', this.value)"
              style="padding:8px 12px; background:#080a0f; border:1px solid rgba(255,255,255,0.12); border-radius:8px; color:#ffffff; font-size:12px; outline:none;"
            >
              <option value="all" ${planFilter === 'all' ? 'selected' : ''}>Semua Lisensi</option>
              <option value="active" ${planFilter === 'active' ? 'selected' : ''}>Aktif / Pro</option>
              <option value="free" ${planFilter === 'free' ? 'selected' : ''}>Free Tier</option>
            </select>

            <!-- Button Add User -->
            <button 
              class="btn btn-primary"
              onclick="AdminView.openAddUserModal()"
              style="padding:8px 14px; font-size:12px; font-weight:700; display:flex; align-items:center; gap:6px; background:linear-gradient(135deg, #2563eb, #1d4ed8); border:none; border-radius:8px; box-shadow:0 0 15px rgba(37,99,235,0.35);"
            >
              <span class="material-symbols-outlined" style="font-size:16px;">person_add</span> Tambah Pengguna
            </button>
          </div>
        </div>

        <!-- Table Responsive Container -->
        <div style="overflow-x:auto; width:100%;">
          <table style="width:100%; border-collapse:collapse; text-align:left; font-size:13px;">
            <thead>
              <tr style="border-bottom:1px solid rgba(255,255,255,0.08); background:rgba(8,10,15,0.6);">
                <th style="padding:14px 18px; font-size:11px; font-weight:700; color:#94a3b8; letter-spacing:0.06em; text-transform:uppercase;">PENGGUNA & ID</th>
                <th style="padding:14px 18px; font-size:11px; font-weight:700; color:#94a3b8; letter-spacing:0.06em; text-transform:uppercase;">EMAIL & KONTAK</th>
                <th style="padding:14px 18px; font-size:11px; font-weight:700; color:#94a3b8; letter-spacing:0.06em; text-transform:uppercase;">PERUSAHAAN / AFILIASI</th>
                <th style="padding:14px 18px; font-size:11px; font-weight:700; color:#94a3b8; letter-spacing:0.06em; text-transform:uppercase;">ROLE AKSES</th>
                <th style="padding:14px 18px; font-size:11px; font-weight:700; color:#94a3b8; letter-spacing:0.06em; text-transform:uppercase;">STATUS LISENSI</th>
                <th style="padding:14px 18px; font-size:11px; font-weight:700; color:#94a3b8; letter-spacing:0.06em; text-transform:uppercase;">TERDAFTAR</th>
                <th style="padding:14px 18px; font-size:11px; font-weight:700; color:#94a3b8; letter-spacing:0.06em; text-transform:uppercase; text-align:right;">AKSI SISTEM</th>
              </tr>
            </thead>
            <tbody>
              ${filteredUsers.length === 0 ? `
                <tr>
                  <td colspan="7" style="padding:48px 20px; text-align:center; color:#64748b;">
                    <span class="material-symbols-outlined" style="font-size:36px; opacity:0.4;">search_off</span>
                    <div style="font-size:14px; font-weight:600; color:#94a3b8; margin-top:8px;">Tidak Ada Pengguna yang Sesuai</div>
                    <div style="font-size:12px; margin-top:4px;">Coba sesuaikan kata kunci pencarian atau filter role di atas.</div>
                  </td>
                </tr>
              ` : filteredUsers.map((u, idx) => {
                const isMasterRoot = u.id === 'usr_admin_01' || u.email === 'moseofficial.id@gmail.com';
                const avatarGrad = avatarGradients[idx % avatarGradients.length];
                const initials = getInitials(u.name || u.full_name);
                const roleIsAdmin = u.role === 'admin';
                const planIsActive = u.subscription_status === 'active' || (u.plan_type && u.plan_type !== 'free');

                return `
                  <tr style="border-bottom:1px solid rgba(255,255,255,0.05); transition:background 0.15s ease;" onmouseenter="this.style.background='rgba(255,255,255,0.025)'" onmouseleave="this.style.background='transparent'">
                    <!-- 1. Profile & ID -->
                    <td style="padding:14px 18px;">
                      <div style="display:flex; align-items:center; gap:12px;">
                        <div style="width:38px; height:38px; border-radius:10px; background:${avatarGrad}; display:flex; align-items:center; justify-content:center; color:#ffffff; font-weight:800; font-size:13px; letter-spacing:0.02em; box-shadow:0 2px 8px rgba(0,0,0,0.3); flex-shrink:0;">
                          ${initials}
                        </div>
                        <div>
                          <div style="font-weight:700; color:#ffffff; font-size:13.5px; display:flex; align-items:center; gap:6px;">
                            ${u.full_name || u.name}
                            ${isMasterRoot ? `<span class="material-symbols-outlined" style="font-size:14px; color:#f59e0b;" title="Master Root Administrator">workspace_premium</span>` : ''}
                          </div>
                          <div style="font-family:var(--font-mono); font-size:10px; color:#64748b; margin-top:2px;">
                            #${u.id}
                          </div>
                        </div>
                      </div>
                    </td>

                    <!-- 2. Email & Kontak -->
                    <td style="padding:14px 18px;">
                      <div style="font-family:var(--font-mono); font-size:12px; color:#e2e8f0; display:flex; align-items:center; gap:5px;">
                        <span class="material-symbols-outlined" style="font-size:14px; color:#38bdf8;">mail</span>
                        ${u.email}
                      </div>
                      <div style="font-size:10.5px; color:#10b981; margin-top:2px; display:flex; align-items:center; gap:3px;">
                        <span class="material-symbols-outlined" style="font-size:12px;">check_circle</span> Terverifikasi
                      </div>
                    </td>

                    <!-- 3. Perusahaan -->
                    <td style="padding:14px 18px;">
                      <div style="color:#cbd5e1; font-weight:500;">
                        ${u.company || '<span style="color:#64748b;">(Independen / Freelance)</span>'}
                      </div>
                    </td>

                    <!-- 4. Role Akses -->
                    <td style="padding:14px 18px;">
                      <div style="display:flex; align-items:center; gap:8px;">
                        <span style="display:inline-flex; align-items:center; gap:4px; padding:3px 8px; border-radius:6px; font-size:10.5px; font-weight:700; ${roleIsAdmin ? 'background:rgba(168,85,247,0.18); color:#c084fc; border:1px solid rgba(168,85,247,0.35);' : 'background:rgba(56,189,248,0.14); color:#38bdf8; border:1px solid rgba(56,189,248,0.3);'}">
                          <span class="material-symbols-outlined" style="font-size:12px;">${roleIsAdmin ? 'shield' : 'person'}</span>
                          ${roleIsAdmin ? 'SUPER ADMIN' : 'STUDIO CREW'}
                        </span>
                        ${isMasterRoot ? '' : `
                          <select 
                            onchange="AdminView.updateUserRole('${u.id}', this.value)"
                            style="padding:3px 6px; background:#080a0f; border:1px solid rgba(255,255,255,0.15); border-radius:6px; color:#94a3b8; font-size:11px; outline:none; cursor:pointer;"
                            title="Ganti Hak Akses Akun"
                          >
                            <option value="user" ${u.role === 'user' ? 'selected' : ''}>Ubah ke Crew</option>
                            <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Ubah ke Admin</option>
                          </select>
                        `}
                      </div>
                    </td>

                    <!-- 5. Status Lisensi -->
                    <td style="padding:14px 18px;">
                      <span style="display:inline-flex; align-items:center; gap:5px; padding:3px 9px; border-radius:20px; font-size:11px; font-weight:700; ${planIsActive ? 'background:rgba(16,185,129,0.14); color:#34d399; border:1px solid rgba(16,185,129,0.3);' : 'background:rgba(100,116,139,0.15); color:#94a3b8; border:1px solid rgba(100,116,139,0.25);'}">
                        <span style="width:6px; height:6px; border-radius:50%; background:${planIsActive ? '#10b981' : '#64748b'}; ${planIsActive ? 'box-shadow:0 0 6px #10b981;' : ''}"></span>
                        ${(u.plan_type || 'FREE TIER').toUpperCase().replace('_', ' ')}
                      </span>
                    </td>

                    <!-- 6. Terdaftar -->
                    <td style="padding:14px 18px;">
                      <div style="font-family:var(--font-mono); font-size:11px; color:#cbd5e1;">
                        ${new Date(u.created_at || Date.now()).toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric' })}
                      </div>
                      <div style="font-size:10px; color:#64748b; margin-top:2px;">
                        Status Akun: Aktif
                      </div>
                    </td>

                    <!-- 7. Aksi Sistem -->
                    <td style="padding:14px 18px; text-align:right;">
                      <div style="display:inline-flex; align-items:center; gap:6px;">
                        <button 
                          class="btn btn-secondary btn-sm"
                          onclick="AdminView.openResetPasswordModal('${u.id}', '${(u.full_name || u.name || '').replace(/'/g, "\\'")}')"
                          style="padding:5px 9px; font-size:11px; display:inline-flex; align-items:center; gap:4px; border:1px solid rgba(255,255,255,0.12);"
                          title="Reset Password Akun"
                        >
                          <span class="material-symbols-outlined" style="font-size:13px; color:#f59e0b;">key</span> Sandi
                        </button>

                        ${isMasterRoot ? `
                          <span style="font-size:10px; font-weight:700; color:#64748b; padding:4px 8px; border:1px solid rgba(255,255,255,0.05); border-radius:6px;">
                            ROOT PROTECTED
                          </span>
                        ` : `
                          <button 
                            class="btn btn-danger btn-sm"
                            onclick="AdminView.deleteUser('${u.id}', '${(u.full_name || u.name || '').replace(/'/g, "\\'")}')"
                            style="padding:5px 9px; font-size:11px; display:inline-flex; align-items:center; gap:4px; background:rgba(239,68,68,0.15); border:1px solid rgba(239,68,68,0.3); color:#fca5a5;"
                            title="Hapus Akun Pengguna"
                          >
                            <span class="material-symbols-outlined" style="font-size:13px;">person_remove</span> Hapus
                          </button>
                        `}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        <!-- Footer Info Ribbon -->
        <div style="padding:12px 22px; border-top:1px solid rgba(255,255,255,0.06); background:rgba(8,10,15,0.4); display:flex; justify-content:space-between; align-items:center; font-size:11.5px; color:#64748b;">
          <div>Menampilkan ${filteredUsers.length} dari total ${totalUsers} pengguna terdaftar</div>
          <div style="display:flex; align-items:center; gap:6px;">
            <span style="width:6px; height:6px; border-radius:50%; background:#10b981;"></span>
            <span>Sinkronisasi database runtime PostgreSQL terhubung</span>
          </div>
        </div>
      </div>
    `;
  },

  // 2. Customers Tab
  renderCustomersTab() {
    return `
      <div class="panel">
        <div class="panel-header">
          <span class="panel-title"><span class="material-symbols-outlined">corporate_fare</span> Manajemen Pelanggan / Klien Acara</span>
          <button class="btn btn-primary btn-sm" onclick="AdminView.openAddCustomerModal()">
            <span class="material-symbols-outlined" style="font-size:14px;">add_business</span> Tambah Klien Baru
          </button>
        </div>
        <div class="data-table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Kode Klien</th>
                <th>Nama Perusahaan</th>
                <th>Kontak Utama</th>
                <th>Email Kontak</th>
                <th>Telepon</th>
                <th>Email Billing</th>
                <th style="text-align:right;">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${this.customers.map(c => `
                <tr>
                  <td style="font-family:var(--font-mono); font-weight:700; color:var(--primary-amber);">${c.customer_code}</td>
                  <td style="font-weight:600; color:var(--text-primary);">${c.company_name}</td>
                  <td>${c.contact_name}</td>
                  <td style="font-family:var(--font-mono); font-size:11px;">${c.email || '-'}</td>
                  <td>${c.phone || '-'}</td>
                  <td style="font-family:var(--font-mono); font-size:11px; color:var(--accent-cyan);">${c.billing_email || '-'}</td>
                  <td style="text-align:right;">
                    <button class="btn btn-danger btn-sm" onclick="AdminView.deleteCustomer('${c.id}')">
                      <span class="material-symbols-outlined" style="font-size:13px;">delete</span>
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  // 3. Equipment Needs Review Queue Tab (BELUM DIPROSES)
  renderReviewTab() {
    return `
      <div class="panel">
        <div class="panel-header">
          <div>
            <span class="panel-title"><span class="material-symbols-outlined" style="color:var(--warning-yellow);">rule</span> Equipment Review Queue (4,641 Records with BELUM DIPROSES)</span>
            <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
              Sesuai Spec V3: Nilai BELUM DIPROSES dipertahankan tanpa tebakan sembarangan, ditandai dengan needs_review=true.
            </div>
          </div>
        </div>
        <div class="data-table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Source ID</th>
                <th>Sheet Asal</th>
                <th>Subtype</th>
                <th>Merk & Model</th>
                <th>Data Mentah (JSON Raw)</th>
                <th>Status Audit</th>
                <th style="text-align:right;">Validasi Admin</th>
              </tr>
            </thead>
            <tbody>
              ${this.reviewQueue.map(item => `
                <tr>
                  <td style="font-family:var(--font-mono); font-weight:700; color:var(--primary-amber);">${item.source_id}</td>
                  <td style="font-size:11px; font-family:var(--font-mono);">${item.source_sheet}</td>
                  <td><span class="badge badge-planning">${item.source_subtype || item.sub_category}</span></td>
                  <td style="font-weight:600; color:var(--text-primary);">${item.brand_name} ${item.model_name}</td>
                  <td style="font-family:var(--font-mono); font-size:10px; color:var(--text-muted); max-width:280px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                    ${item.raw_source}
                  </td>
                  <td>
                    <span class="badge badge-rehearsal" style="font-size:9px;">NEEDS REVIEW</span>
                  </td>
                  <td style="text-align:right;">
                    <button class="btn btn-emerald btn-sm" onclick="AdminView.resolveReview('${item.id}')">
                      <span class="material-symbols-outlined" style="font-size:14px;">check</span> Setujui
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  // 4. Batches Tab
  renderBatchesTab() {
    return `
      <div class="panel">
        <div class="panel-header">
          <span class="panel-title"><span class="material-symbols-outlined">folder_zip</span> Riwayat Batch Import Master Data</span>
          <span class="badge badge-success">DETERMINISTIC IMPORTER ACTIVE</span>
        </div>
        <div class="data-table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Batch ID</th>
                <th>Nama File Sumber</th>
                <th>Record Terisi</th>
                <th>Berhasil Disimpan</th>
                <th>Peringatan (Needs Review)</th>
                <th>Status Validasi</th>
                <th>Waktu Import</th>
              </tr>
            </thead>
            <tbody>
              ${this.batches.map(b => `
                <tr>
                  <td style="font-family:var(--font-mono); font-weight:700; color:var(--primary-amber);">${b.id}</td>
                  <td style="font-weight:600;">${b.file_name}</td>
                  <td style="font-family:var(--font-mono); font-weight:700;">${b.source_record_count} Records</td>
                  <td style="font-family:var(--font-mono); color:var(--sync-emerald); font-weight:700;">${b.inserted_count} Items</td>
                  <td style="font-family:var(--font-mono); color:var(--warning-yellow); font-weight:700;">${b.warning_count} Warnings</td>
                  <td><span class="badge badge-rehearsal">${b.status.toUpperCase()}</span></td>
                  <td style="font-family:var(--font-mono); font-size:10px; color:var(--text-muted);">${new Date(b.created_at).toLocaleString('id-ID')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  // 5. Equipment Catalog Tab
  renderEquipmentTab() {
    return `
      <div class="panel">
        <div class="panel-header">
          <div style="display:flex; align-items:center; gap:10px;">
            <span class="panel-title"><span class="material-symbols-outlined">dataset</span> Master Equipment Catalog (5,906 Audited Records)</span>
          </div>
          <div style="display:flex; gap:8px;">
            <input type="text" class="form-control" id="equip-search-input" placeholder="Cari merk, model, ID..." style="padding:4px 10px; font-size:11px; width:220px;" onkeyup="AdminView.searchEquipment(event)">
            <button class="btn btn-secondary btn-sm" onclick="AdminView.executeSearch()">
              <span class="material-symbols-outlined" style="font-size:14px;">search</span>
            </button>
          </div>
        </div>
        <div class="data-table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Source ID</th>
                <th>Kategori Master</th>
                <th>Sub-Kategori</th>
                <th>Merk</th>
                <th>Model / Seri</th>
                <th>Spesifikasi Mentah</th>
                <th>Harga Sewa / Hari</th>
                <th>Review Flag</th>
              </tr>
            </thead>
            <tbody id="equip-table-body">
              ${this.equipment.map(e => `
                <tr>
                  <td style="font-family:var(--font-mono); font-size:11px; font-weight:700; color:var(--primary-amber);">${e.source_id}</td>
                  <td><span class="badge badge-planning">${e.category}</span></td>
                  <td style="font-size:11px; color:var(--text-secondary);">${e.sub_category || '-'}</td>
                  <td style="font-weight:600; color:var(--text-primary);">${e.brand_name}</td>
                  <td>${e.model_name}</td>
                  <td style="font-family:var(--font-mono); font-size:10px; color:var(--text-muted); max-width:240px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                    ${e.raw_source}
                  </td>
                  <td style="font-family:var(--font-mono); font-weight:700; color:var(--sync-emerald);">$${e.unit_rental_price}</td>
                  <td>
                    ${e.needs_review ? `<span class="badge badge-rehearsal" style="font-size:9px;">BELUM DIPROSES</span>` : `<span class="badge badge-success" style="font-size:9px;">OK</span>`}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  // 6. Payments Tab (Incorporating Pakasir Stats & Token Management from Z:\mose-space)
  renderPaymentsTab() {
    const s = this.paymentStats || {
      totalBuyers: 0,
      totalRevenueBeforeDiscount: 0,
      totalRevenueAfterDiscount: 0,
      totalDiscountGiven: 0,
      pendingCount: 0,
      pendingAmount: 0
    };

    return `
      <div style="display:flex; flex-direction:column; gap:20px;">
        <!-- Pakasir Analytical Ribbon (from Z:\mose-space\root\src\app\api\admin\payments\stats) -->
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:12px;">
          <div class="panel" style="padding:16px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <span style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Total Pembeli</span>
              <span class="material-symbols-outlined" style="color:var(--sync-emerald); font-size:18px;">people</span>
            </div>
            <div style="font-family:var(--font-mono); font-size:24px; font-weight:800; color:var(--text-primary);">${s.totalBuyers}</div>
            <div style="font-size:10px; color:var(--sync-emerald); margin-top:2px;">User Terverifikasi Premium</div>
          </div>

          <div class="panel" style="padding:16px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <span style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Pendapatan Bersih</span>
              <span class="material-symbols-outlined" style="color:var(--primary-amber); font-size:18px;">payments</span>
            </div>
            <div style="font-family:var(--font-mono); font-size:22px; font-weight:800; color:var(--primary-amber);">
              Rp ${Number(s.totalRevenueAfterDiscount).toLocaleString('id-ID')}
            </div>
            <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">
              Sebelum diskon: Rp ${Number(s.totalRevenueBeforeDiscount).toLocaleString('id-ID')}
            </div>
          </div>

          <div class="panel" style="padding:16px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <span style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Diskon Diberikan</span>
              <span class="material-symbols-outlined" style="color:var(--accent-cyan); font-size:18px;">sell</span>
            </div>
            <div style="font-family:var(--font-mono); font-size:22px; font-weight:800; color:var(--accent-cyan);">
              Rp ${Number(s.totalDiscountGiven).toLocaleString('id-ID')}
            </div>
            <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">Promo & Referral Rewards</div>
          </div>

          <div class="panel" style="padding:16px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <span style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Pending Transaksi</span>
              <span class="material-symbols-outlined" style="color:var(--warning-yellow); font-size:18px;">hourglass_top</span>
            </div>
            <div style="font-family:var(--font-mono); font-size:22px; font-weight:800; color:var(--warning-yellow);">
              ${s.pendingCount} <span style="font-size:12px; color:var(--text-muted);">Trx</span>
            </div>
            <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">Rp ${Number(s.pendingAmount).toLocaleString('id-ID')}</div>
          </div>

          <div class="panel" style="padding:16px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <span style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; font-weight:700;">Token Diterbitkan</span>
              <span class="material-symbols-outlined" style="color:var(--purple-accent); font-size:18px;">vpn_key</span>
            </div>
            <div style="font-family:var(--font-mono); font-size:24px; font-weight:800; color:var(--purple-accent);">
              ${this.tokens.length}
            </div>
            <div style="font-size:10px; color:var(--text-muted); margin-top:2px;">Voucher Akses Khusus</div>
          </div>
        </div>

        <!-- Action Bar: Generate Token & Promo -->
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div style="display:flex; gap:8px;">
            <button class="btn btn-primary btn-sm" onclick="AdminView.showGenerateTokenModal()" style="background:var(--accent-cyan); color:#000; font-weight:700;">
              <span class="material-symbols-outlined" style="font-size:15px;">add_circle</span>
              Buat Token Akses Baru
            </button>
            <button class="btn btn-secondary btn-sm" onclick="AdminView.showCreatePromoModal()">
              <span class="material-symbols-outlined" style="font-size:15px;">loyalty</span>
              Tambah Kode Promo
            </button>
          </div>
          <button class="btn btn-primary btn-sm" onclick="PaymentModal.show()">
            <span class="material-symbols-outlined" style="font-size:15px;">qr_code_scanner</span>
            Buka Modal Checkout & QRIS
          </button>
        </div>

        <!-- Transactions Table -->
        <div class="panel">
          <div class="panel-header">
            <span class="panel-title"><span class="material-symbols-outlined">receipt_long</span> Log Transaksi QRIS & Gateway</span>
            <span style="font-size:11px; color:var(--text-secondary);">${this.payments.length} Transaksi Terdata</span>
          </div>
          <div class="data-table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>User ID</th>
                  <th>Durasi</th>
                  <th>Nominal</th>
                  <th>Kode Promo / Ref</th>
                  <th>Metode</th>
                  <th>Status</th>
                  <th>Tanggal</th>
                </tr>
              </thead>
              <tbody>
                ${this.payments.length === 0 ? `
                  <tr><td colspan="8" style="text-align:center; color:var(--text-muted); padding:20px;">Belum ada transaksi</td></tr>
                ` : this.payments.map(p => `
                  <tr>
                    <td style="font-family:var(--font-mono); font-weight:700; color:var(--primary-amber);">${p.order_id}</td>
                    <td style="font-family:var(--font-mono); font-size:11px;">${p.user_id || p.user_name || '-'}</td>
                    <td style="font-weight:600;">${p.duration_days ? p.duration_days + ' Hari' : (p.plan_type || '-')}</td>
                    <td style="font-family:var(--font-mono); font-weight:800; color:var(--sync-emerald);">
                      ${p.amount >= 1000 ? 'Rp ' + Number(p.amount).toLocaleString('id-ID') : '$' + Number(p.amount).toFixed(2)}
                    </td>
                    <td>
                      ${p.promo_code_used ? `<span class="badge badge-amber" style="font-family:var(--font-mono);">${p.promo_code_used}</span>` : ''}
                      ${p.referral_code_used ? `<span class="badge badge-cyan" style="font-family:var(--font-mono);">${p.referral_code_used}</span>` : ''}
                      ${!p.promo_code_used && !p.referral_code_used ? '-' : ''}
                    </td>
                    <td><span class="badge badge-planning">${(p.payment_method || p.channel || 'QRIS').toUpperCase()}</span></td>
                    <td>
                      <span class="badge ${p.status === 'completed' ? 'badge-success' : (p.status === 'pending' ? 'badge-amber' : 'badge-live')}">
                        ${p.status.toUpperCase()}
                      </span>
                    </td>
                    <td style="font-family:var(--font-mono); font-size:10px; color:var(--text-muted);">${new Date(p.created_at).toLocaleString('id-ID')}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Token Management Table -->
        <div class="panel">
          <div class="panel-header">
            <span class="panel-title"><span class="material-symbols-outlined">vpn_key</span> Daftar Token Akses Voucher (Admin Tokens)</span>
            <span style="font-size:11px; color:var(--text-secondary);">${this.tokens.length} Token Tersedia</span>
          </div>
          <div class="data-table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Kode Token</th>
                  <th>Durasi Masa Aktif</th>
                  <th>Status Token</th>
                  <th>Digunakan Oleh</th>
                  <th>Tanggal Dibuat</th>
                </tr>
              </thead>
              <tbody>
                ${this.tokens.map(t => `
                  <tr>
                    <td style="font-family:var(--font-mono); font-weight:800; color:var(--accent-cyan); letter-spacing:1px;">
                      ${t.code}
                    </td>
                    <td style="font-weight:600;">${t.duration_days} Hari</td>
                    <td>
                      <span class="badge ${t.is_used ? 'badge-live' : 'badge-success'}">
                        ${t.is_used ? 'SUDAH DIGUNAKAN' : 'AKTIF & SIAP PAKAI'}
                      </span>
                    </td>
                    <td style="font-family:var(--font-mono); font-size:11px; color:var(--text-secondary);">
                      ${t.used_by || '-'}
                    </td>
                    <td style="font-family:var(--font-mono); font-size:10px; color:var(--text-muted);">
                      ${new Date(t.created_at).toLocaleString('id-ID')}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Promo Codes Table -->
        <div class="panel">
          <div class="panel-header">
            <span class="panel-title"><span class="material-symbols-outlined">loyalty</span> Kode Promo Diskon</span>
            <span style="font-size:11px; color:var(--text-secondary);">${this.promos.length} Kode Promo</span>
          </div>
          <div class="data-table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Kode Promo</th>
                  <th>Besaran Diskon</th>
                  <th>Pemakaian</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${this.promos.map(pr => `
                  <tr>
                    <td style="font-family:var(--font-mono); font-weight:800; color:var(--primary-amber);">${pr.code}</td>
                    <td style="font-family:var(--font-mono); font-weight:700; color:var(--sync-emerald);">${pr.discount_percent}% OFF</td>
                    <td style="font-family:var(--font-mono); font-size:11px;">${pr.used_count} / ${pr.max_uses || '∞'} kali</td>
                    <td><span class="badge ${pr.is_active ? 'badge-success' : 'badge-live'}">${pr.is_active ? 'AKTIF' : 'NON-AKTIF'}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  // 7. Logs Tab
  renderLogsTab() {
    return `
      <div class="panel">
        <div class="panel-header">
          <span class="panel-title"><span class="material-symbols-outlined">receipt_long</span> System Audit Logs & Live Event Telemetry</span>
          <button class="btn btn-secondary btn-sm" onclick="App.render()">
            <span class="material-symbols-outlined" style="font-size:14px;">refresh</span> Refresh
          </button>
        </div>
        <div class="data-table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>User / Operator</th>
                <th>Modul</th>
                <th>Aksi</th>
                <th>Rincian Operasional</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              ${this.logs.map(l => `
                <tr>
                  <td style="font-family:var(--font-mono); font-size:10px; color:var(--text-muted); white-space:nowrap;">
                    ${new Date(l.created_at).toLocaleString('id-ID')}
                  </td>
                  <td style="font-weight:600; color:var(--text-primary); font-size:11px;">${l.user_name}</td>
                  <td><span class="badge badge-planning">${l.module}</span></td>
                  <td style="font-family:var(--font-mono); font-size:11px; color:var(--primary-amber); font-weight:600;">${l.action}</td>
                  <td style="font-size:11px; color:var(--text-secondary);">${l.details || '-'}</td>
                  <td style="font-family:var(--font-mono); font-size:10px; color:var(--text-muted);">${l.ip_address}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  async updateUserRole(userId, newRole) {
    try {
      await API.put(`/api/users/${userId}/role`, { role: newRole });
      Toast.show(`Role pengguna berhasil diubah ke: ${newRole.toUpperCase()}`, 'success');
    } catch(err) {
      Toast.show(err.message, 'danger');
      App.render();
    }
  },

  async deleteUser(userId, userName) {
    if (!confirm(`Hapus pengguna ${userName} secara permanen? Akun tidak akan dapat login kembali.`)) return;
    try {
      await API.delete(`/api/users/${userId}`);
      Toast.show(`Pengguna ${userName} telah dihapus`, 'success');
      App.render();
    } catch(err) {
      Toast.show(err.message, 'danger');
    }
  },

  async resolveReview(equipId) {
    try {
      await API.put(`/api/equipment/${equipId}/review`, { notes: 'Reviewed and validated by Admin' });
      Toast.show(`Item ${equipId} berhasil disetujui dan ditandai valid`, 'success');
      App.render();
    } catch(err) {
      Toast.show(err.message, 'danger');
    }
  },

  async updatePaymentStatus(paymentId, status) {
    try {
      await API.put(`/api/payments/${paymentId}/status`, { status });
      Toast.show(`Status pembayaran diubah ke: ${status.toUpperCase()}`, 'success');
    } catch(err) {
      Toast.show(err.message, 'danger');
    }
  },

  openAddCustomerModal() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'add-customer-modal';
    overlay.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <div class="modal-title">Tambah Pelanggan / Klien Global</div>
          <button class="modal-close" onclick="document.getElementById('add-customer-modal').remove()">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
        <form onsubmit="AdminView.handleSaveCustomer(event)">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Nama Perusahaan / Organisasi</label>
              <input type="text" class="form-control" id="cust-company" placeholder="misal: PT Nusantara Broadcast TV" required>
            </div>
            <div class="form-group">
              <label class="form-label">Nama Kontak Penanggung Jawab</label>
              <input type="text" class="form-control" id="cust-contact" placeholder="misal: Budi Santoso" required>
            </div>
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
              <div class="form-group">
                <label class="form-label">Email Kontak</label>
                <input type="email" class="form-control" id="cust-email" placeholder="budi@nusantara.tv">
              </div>
              <div class="form-group">
                <label class="form-label">Nomor Telepon</label>
                <input type="text" class="form-control" id="cust-phone" placeholder="+62 812-9988-7766">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Email Billing / Invoice</label>
              <input type="email" class="form-control" id="cust-billing-email" placeholder="finance@nusantara.tv">
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="document.getElementById('add-customer-modal').remove()">Batal</button>
            <button type="submit" class="btn btn-primary">Simpan Data Pelanggan</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(overlay);
  },

  async handleSaveCustomer(e) {
    e.preventDefault();
    const company_name = document.getElementById('cust-company').value;
    const contact_name = document.getElementById('cust-contact').value;
    const email = document.getElementById('cust-email').value;
    const phone = document.getElementById('cust-phone').value;
    const billing_email = document.getElementById('cust-billing-email').value;

    try {
      await API.post('/api/customers', { company_name, contact_name, email, phone, billing_email });
      document.getElementById('add-customer-modal').remove();
      Toast.show('Data klien baru berhasil didaftarkan!', 'success');
      App.render();
    } catch(err) {
      Toast.show(err.message, 'danger');
    }
  },

  async deleteCustomer(id) {
    if (!confirm('Nonaktifkan pelanggan ini?')) return;
    try {
      await API.delete(`/api/customers/${id}`);
      Toast.show('Pelanggan berhasil dinonaktifkan', 'success');
      App.render();
    } catch(err) {
      Toast.show(err.message, 'danger');
    }
  },

  async searchEquipment(e) {
    if (e.key === 'Enter') this.executeSearch();
  },

  async executeSearch() {
    const term = document.getElementById('equip-search-input').value;
    try {
      const res = await API.get(`/api/equipment?search=${encodeURIComponent(term)}&limit=50`);
      this.equipment = res.items || [];
      const tbody = document.getElementById('equip-table-body');
      if (tbody) {
        tbody.innerHTML = this.equipment.map(e => `
          <tr>
            <td style="font-family:var(--font-mono); font-size:11px; font-weight:700; color:var(--primary-amber);">${e.source_id}</td>
            <td><span class="badge badge-planning">${e.category}</span></td>
            <td style="font-size:11px; color:var(--text-secondary);">${e.sub_category || '-'}</td>
            <td style="font-weight:600; color:var(--text-primary);">${e.brand_name}</td>
            <td>${e.model_name}</td>
            <td style="font-family:var(--font-mono); font-size:10px; color:var(--text-muted); max-width:240px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
              ${e.raw_source}
            </td>
            <td style="font-family:var(--font-mono); font-weight:700; color:var(--sync-emerald);">$${e.unit_rental_price}</td>
            <td>
              ${e.needs_review ? `<span class="badge badge-rehearsal" style="font-size:9px;">BELUM DIPROSES</span>` : `<span class="badge badge-success" style="font-size:9px;">OK</span>`}
            </td>
          </tr>
        `).join('');
      }
    } catch(err) {
      Toast.show(err.message, 'danger');
    }
  },

  showGenerateTokenModal() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'generate-token-modal';
    overlay.innerHTML = `
      <div class="modal-content" style="max-width: 480px;">
        <div class="modal-header">
          <div class="modal-title">Terbitkan Token Akses Baru (Mose Voucher)</div>
          <button class="modal-close" onclick="document.getElementById('generate-token-modal').remove()">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
        <form onsubmit="AdminView.handleCreateToken(event)">
          <div class="modal-body" style="display:flex; flex-direction:column; gap:14px;">
            <div class="form-group">
              <label class="form-label">Durasi Masa Aktif</label>
              <select class="form-control" id="token-duration">
                <option value="7">7 Hari (Event Singkat)</option>
                <option value="14">14 Hari (Dua Pekan)</option>
                <option value="30" selected>30 Hari (1 Bulan Penuh)</option>
                <option value="90">90 Hari (3 Bulan)</option>
                <option value="183">183 Hari (Setengah Tahun)</option>
                <option value="365">365 Hari (Tahunan VIP)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Custom Kode (Opsional)</label>
              <input type="text" class="form-control" id="token-custom-code" placeholder="Kosongkan untuk auto-generate (misal: MOSE-XXXX)" style="text-transform:uppercase; font-family:var(--font-mono);">
            </div>
            <div style="font-size:11px; color:var(--text-muted);">
              *Token yang diterbitkan dapat langsung ditukarkan oleh kru/klien pada modal checkout atau halaman subscription.
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="document.getElementById('generate-token-modal').remove()">Batal</button>
            <button type="submit" class="btn btn-primary" style="background:var(--accent-cyan); color:#000; font-weight:700;">
              Terbitkan Token
            </button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(overlay);
  },

  async handleCreateToken(e) {
    e.preventDefault();
    const durationDays = document.getElementById('token-duration').value;
    const customCode = document.getElementById('token-custom-code').value.trim();

    try {
      const res = await API.post('/api/admin/tokens', { durationDays, customCode: customCode || undefined });
      document.getElementById('generate-token-modal').remove();
      Toast.show(`Token ${res.token.code} (+${res.token.duration_days} hari) berhasil diterbitkan!`, 'success');
      App.render();
    } catch(err) {
      Toast.show(err.message, 'danger');
    }
  },

  showCreatePromoModal() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'create-promo-modal';
    overlay.innerHTML = `
      <div class="modal-content" style="max-width: 480px;">
        <div class="modal-header">
          <div class="modal-title">Tambah Kode Promo Baru</div>
          <button class="modal-close" onclick="document.getElementById('create-promo-modal').remove()">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
        <form onsubmit="AdminView.handleCreatePromo(event)">
          <div class="modal-body" style="display:flex; flex-direction:column; gap:14px;">
            <div class="form-group">
              <label class="form-label">Kode Promo (Huruf Kapital)</label>
              <input type="text" class="form-control" id="promo-code" placeholder="Misal: DISKON50 atau SPECIALCREW" style="text-transform:uppercase; font-family:var(--font-mono);" required>
            </div>
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
              <div class="form-group">
                <label class="form-label">Besaran Diskon (%)</label>
                <input type="number" class="form-control" id="promo-percent" min="1" max="100" value="20" required>
              </div>
              <div class="form-group">
                <label class="form-label">Maksimal Pemakaian</label>
                <input type="number" class="form-control" id="promo-max-uses" min="1" value="50" required>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="document.getElementById('create-promo-modal').remove()">Batal</button>
            <button type="submit" class="btn btn-primary">Simpan Kode Promo</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(overlay);
  },

  async handleCreatePromo(e) {
    e.preventDefault();
    const code = document.getElementById('promo-code').value.trim();
    const discountPercent = document.getElementById('promo-percent').value;
    const maxUses = document.getElementById('promo-max-uses').value;

    try {
      await API.post('/api/admin/promos', { code, discountPercent, maxUses });
      document.getElementById('create-promo-modal').remove();
      Toast.show(`Kode promo ${code} (${discountPercent}%) berhasil dibuat!`, 'success');
      App.render();
    } catch(err) {
      Toast.show(err.message, 'danger');
    }
  },

  // --- USER MANAGEMENT HANDLERS ---
  handleUserSearch(val) {
    this.userSearchQuery = val;
    App.render();
  },

  handleUserFilter(type, val) {
    if (type === 'role') this.userRoleFilter = val;
    if (type === 'plan') this.userPlanFilter = val;
    App.render();
  },

  async updateUserRole(userId, newRole) {
    try {
      await API.put(`/api/users/${userId}/role`, { role: newRole });
      Toast.show(`Role akun berhasil diperbarui menjadi ${newRole.toUpperCase()}!`, 'success');
      const res = await API.get('/api/users');
      this.users = res.users || [];
      App.render();
    } catch(err) {
      Toast.show(err.message || 'Gagal memperbarui role', 'danger');
    }
  },

  deleteUser(userId, userName) {
    if (window.StudioConfirm) {
      window.StudioConfirm.show({
        title: `Hapus Akun ${userName || 'Pengguna'}?`,
        message: `Apakah Anda yakin ingin menghapus akun pengguna "${userName}"? Tindakan ini bersifat permanen dan tidak dapat dipulihkan.`,
        subtext: 'Seluruh akses kru ini ke sistem Studio OS, modul EventFlow, dan proyek terkait akan dicabut seketika.',
        confirmText: 'Ya, Hapus Akun',
        type: 'danger',
        icon: 'person_remove',
        callback: async () => {
          try {
            await API.delete(`/api/users/${userId}`);
            Toast.show(`Akun ${userName} berhasil dihapus dari sistem`, 'success');
            const res = await API.get('/api/users');
            this.users = res.users || [];
            App.render();
          } catch(err) {
            Toast.show(err.message || 'Gagal menghapus akun pengguna', 'danger');
          }
        }
      });
    } else {
      if (confirm(`Hapus akun pengguna ${userName}?`)) {
        API.delete(`/api/users/${userId}`).then(() => {
          Toast.show('Akun berhasil dihapus', 'success');
          App.render();
        });
      }
    }
  },

  openAddUserModal() {
    const existing = document.getElementById('add-user-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'add-user-modal';
    overlay.innerHTML = `
      <div class="modal-content" style="max-width: 520px; background:#0d111d; border:1px solid rgba(255,255,255,0.12); border-radius:16px; box-shadow:0 20px 50px rgba(0,0,0,0.7);">
        <div class="modal-header" style="border-bottom:1px solid rgba(255,255,255,0.08); padding:18px 22px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="material-symbols-outlined" style="color:#38bdf8; font-size:22px;">person_add</span>
            <div class="modal-title" style="font-family:var(--font-display); font-size:16px; font-weight:700; color:#ffffff;">
              Tambah Akun Pengguna Baru
            </div>
          </div>
          <button class="modal-close" onclick="document.getElementById('add-user-modal').remove()">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
        <form onsubmit="AdminView.handleAddUser(event)">
          <div class="modal-body" style="padding:22px; display:flex; flex-direction:column; gap:14px;">
            <div class="form-group">
              <label class="form-label" style="font-size:11px; font-weight:700; text-transform:uppercase; color:#94a3b8; letter-spacing:0.05em;">Nama Lengkap</label>
              <input type="text" class="form-control" id="new-user-name" placeholder="Misal: Dimas Pratama" required style="background:#080a0f; border:1px solid rgba(255,255,255,0.12); color:#ffffff; font-size:13px; padding:10px 14px; border-radius:8px;">
            </div>
            <div class="form-group">
              <label class="form-label" style="font-size:11px; font-weight:700; text-transform:uppercase; color:#94a3b8; letter-spacing:0.05em;">Alamat Email</label>
              <input type="email" class="form-control" id="new-user-email" placeholder="nama@perusahaan.com" required style="background:#080a0f; border:1px solid rgba(255,255,255,0.12); color:#ffffff; font-size:13px; padding:10px 14px; border-radius:8px;">
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
              <div class="form-group">
                <label class="form-label" style="font-size:11px; font-weight:700; text-transform:uppercase; color:#94a3b8; letter-spacing:0.05em;">Role Akses</label>
                <select class="form-control" id="new-user-role" style="background:#080a0f; border:1px solid rgba(255,255,255,0.12); color:#ffffff; font-size:13px; padding:10px 14px; border-radius:8px;">
                  <option value="user" selected>Studio Crew (Kru & Klien)</option>
                  <option value="admin">Super Admin (Full Akses)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" style="font-size:11px; font-weight:700; text-transform:uppercase; color:#94a3b8; letter-spacing:0.05em;">Paket Lisensi</label>
                <select class="form-control" id="new-user-plan" style="background:#080a0f; border:1px solid rgba(255,255,255,0.12); color:#ffffff; font-size:13px; padding:10px 14px; border-radius:8px;">
                  <option value="enterprise_max" selected>Enterprise Max</option>
                  <option value="pro">Pro Suite</option>
                  <option value="free">Free Tier</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" style="font-size:11px; font-weight:700; text-transform:uppercase; color:#94a3b8; letter-spacing:0.05em;">Perusahaan / Organisasi (Opsional)</label>
              <input type="text" class="form-control" id="new-user-company" placeholder="Misal: Studio Pro Live atau Event EO" style="background:#080a0f; border:1px solid rgba(255,255,255,0.12); color:#ffffff; font-size:13px; padding:10px 14px; border-radius:8px;">
            </div>
            <div class="form-group">
              <label class="form-label" style="font-size:11px; font-weight:700; text-transform:uppercase; color:#94a3b8; letter-spacing:0.05em;">Password Awal</label>
              <input type="password" class="form-control" id="new-user-password" placeholder="Minimal 6 karakter (default: StudioPass123!)" style="background:#080a0f; border:1px solid rgba(255,255,255,0.12); color:#ffffff; font-size:13px; padding:10px 14px; border-radius:8px;">
            </div>
          </div>
          <div class="modal-footer" style="padding:16px 22px; border-top:1px solid rgba(255,255,255,0.08); display:flex; justify-content:flex-end; gap:10px;">
            <button type="button" class="btn btn-secondary" onclick="document.getElementById('add-user-modal').remove()" style="padding:9px 16px; font-size:12px;">Batal</button>
            <button type="submit" class="btn btn-primary" style="padding:9px 18px; font-size:12px; font-weight:700; background:linear-gradient(135deg, #2563eb, #1d4ed8); border:none; border-radius:8px; box-shadow:0 0 15px rgba(37,99,235,0.35);">
              Simpan & Daftarkan Pengguna
            </button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(overlay);
  },

  async handleAddUser(e) {
    e.preventDefault();
    const name = document.getElementById('new-user-name').value.trim();
    const email = document.getElementById('new-user-email').value.trim();
    const role = document.getElementById('new-user-role').value;
    const plan_type = document.getElementById('new-user-plan').value;
    const company = document.getElementById('new-user-company').value.trim();
    const password = document.getElementById('new-user-password').value;

    try {
      await API.post('/api/users', { name, email, role, plan_type, company, password: password || undefined });
      document.getElementById('add-user-modal').remove();
      Toast.show(`Akun ${name} berhasil didaftarkan!`, 'success');
      const res = await API.get('/api/users');
      this.users = res.users || [];
      App.render();
    } catch(err) {
      Toast.show(err.message || 'Gagal mendaftarkan akun', 'danger');
    }
  },

  openResetPasswordModal(userId, userName) {
    const existing = document.getElementById('reset-pwd-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'reset-pwd-modal';
    overlay.innerHTML = `
      <div class="modal-content" style="max-width: 440px; background:#0d111d; border:1px solid rgba(255,255,255,0.12); border-radius:16px; box-shadow:0 20px 50px rgba(0,0,0,0.7);">
        <div class="modal-header" style="border-bottom:1px solid rgba(255,255,255,0.08); padding:18px 22px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="material-symbols-outlined" style="color:#f59e0b; font-size:22px;">key</span>
            <div class="modal-title" style="font-family:var(--font-display); font-size:16px; font-weight:700; color:#ffffff;">
              Reset Password Pengguna
            </div>
          </div>
          <button class="modal-close" onclick="document.getElementById('reset-pwd-modal').remove()">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
        <form onsubmit="AdminView.handleResetPassword(event, '${userId}')">
          <div class="modal-body" style="padding:22px; display:flex; flex-direction:column; gap:14px;">
            <div style="font-size:13px; color:#cbd5e1;">
              Masukkan kata sandi baru untuk akun <strong style="color:#ffffff;">${userName}</strong>:
            </div>
            <div class="form-group">
              <label class="form-label" style="font-size:11px; font-weight:700; text-transform:uppercase; color:#94a3b8; letter-spacing:0.05em;">Password Baru</label>
              <input type="password" class="form-control" id="reset-pwd-input" placeholder="Minimal 6 karakter" required minlength="6" style="background:#080a0f; border:1px solid rgba(255,255,255,0.12); color:#ffffff; font-size:13px; padding:10px 14px; border-radius:8px;">
            </div>
          </div>
          <div class="modal-footer" style="padding:16px 22px; border-top:1px solid rgba(255,255,255,0.08); display:flex; justify-content:flex-end; gap:10px;">
            <button type="button" class="btn btn-secondary" onclick="document.getElementById('reset-pwd-modal').remove()" style="padding:9px 16px; font-size:12px;">Batal</button>
            <button type="submit" class="btn btn-primary" style="padding:9px 18px; font-size:12px; font-weight:700; background:linear-gradient(135deg, #f59e0b, #d97706); border:none; border-radius:8px; color:#000;">
              Perbarui Password
            </button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(overlay);
  },

  async handleResetPassword(e, userId) {
    e.preventDefault();
    const pwd = document.getElementById('reset-pwd-input').value;
    try {
      await API.put(`/api/users/${userId}/password`, { password: pwd });
      document.getElementById('reset-pwd-modal').remove();
      Toast.show('Kata sandi berhasil direset!', 'success');
    } catch(err) {
      Toast.show(err.message || 'Gagal mereset kata sandi', 'danger');
    }
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 8. MODULE STATUS & ACCESS CONTROL TAB
  // ─────────────────────────────────────────────────────────────────────────────
  renderModulesControl() {
    const modules = this.modules || [];
    const totalCount = modules.length;
    const activeCount = modules.filter(m => m.is_active === 1).length;
    const maintenanceCount = modules.filter(m => m.is_active === 0).length;

    const moduleIcons = {
      camplot: 'videocam',
      livesetup: 'settings_ethernet',
      pcbuild: 'memory',
      rundown: 'view_timeline',
      budget: 'payments',
      stagetimer: 'timer',
      studioplanner: 'wb_iridescent',
      venueplanner: 'architecture',
      scoreboard: 'leaderboard'
    };

    return `
      <div style="display:flex; flex-direction:column; gap:20px;">
        <!-- Global Emergency Master Card -->
        <div class="panel" style="padding:22px; background:linear-gradient(135deg, rgba(15,23,42,0.9), rgba(30,41,59,0.5)); border:1px solid rgba(245,158,11,0.25); border-radius:14px; box-shadow:0 8px 30px rgba(0,0,0,0.5);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
            <div>
              <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
                <span class="badge" style="background:rgba(245,158,11,0.15); color:var(--primary-amber); border:1px solid rgba(245,158,11,0.3); font-size:10px; font-weight:800;">
                  SYSTEM ACCESS & MAINTENANCE CONTROLLER
                </span>
                <span style="font-family:var(--font-mono); font-size:11px; color:var(--text-muted);">&bull; REAL-TIME ACCESS GUARD</span>
              </div>
              <h2 style="font-size:20px; font-weight:800; color:var(--text-primary); margin:0 0 6px 0;">
                Kontrol Status Operasional & Akses Publik Modul
              </h2>
              <p style="font-size:12.5px; color:var(--text-secondary); margin:0; max-width:700px; line-height:1.5;">
                Aktifkan atau nonaktifkan modul siaran dengan 1 tombol klik. Ketika modul dinonaktifkan, <b>seluruh akses</b> (klik menu, direct URL / hash, serta tautan publik yang dibagikan seperti room Stagetimer / output) akan otomatis tertutup dan memunculkan pop-up notifikasi perbaikan yang seragam.
              </p>
            </div>

            <!-- Stats & Quick Actions -->
            <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
              <div style="display:flex; gap:8px;">
                <div class="telemetry-pill" style="padding:8px 14px; font-size:12px; background:rgba(74,222,128,0.1); border-color:rgba(74,222,128,0.3);">
                  <span style="color:var(--text-muted);">Aktif (Online):</span>
                  <b style="color:#4ade80; margin-left:4px;">${activeCount} / ${totalCount}</b>
                </div>
                <div class="telemetry-pill" style="padding:8px 14px; font-size:12px; background:rgba(239,68,68,0.1); border-color:rgba(239,68,68,0.3);">
                  <span style="color:var(--text-muted);">Nonaktif (Off):</span>
                  <b style="color:#f87171; margin-left:4px;">${maintenanceCount}</b>
                </div>
              </div>

              <div style="display:flex; gap:8px;">
                <button class="btn btn-secondary btn-sm" onclick="AdminView.toggleAllModules(true)" style="color:#4ade80; border-color:rgba(74,222,128,0.3);" title="Nyalakan seluruh modul untuk publik">
                  <span class="material-symbols-outlined" style="font-size:15px;">check_circle</span> Aktifkan Semua
                </button>
                <button class="btn btn-secondary btn-sm" onclick="AdminView.toggleAllModules(false)" style="color:#f87171; border-color:rgba(239,68,68,0.3);" title="Kondisi Darurat: Matikan seluruh modul">
                  <span class="material-symbols-outlined" style="font-size:15px;">power_settings_new</span> Matikan Semua (Darurat)
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Modules List Grid -->
        <div style="display:grid; grid-template-columns:1fr; gap:14px;">
          ${modules.map(m => {
            const isOnline = m.is_active === 1;
            const icon = moduleIcons[m.id] || 'apps';
            const statusType = m.status_type || 'maintenance';

            return `
              <div class="panel" style="padding:18px 22px; background:var(--surface-ground); border:1px solid ${isOnline ? 'var(--surface-border)' : 'rgba(239,68,68,0.35)'}; border-radius:12px; transition:all 0.2s;">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:14px;">
                  
                  <!-- Left: Module Info & Icon -->
                  <div style="display:flex; align-items:flex-start; gap:14px; flex:1; min-width:280px;">
                    <div style="width:46px; height:46px; border-radius:12px; background:${isOnline ? 'rgba(56,189,248,0.12)' : 'rgba(239,68,68,0.15)'}; border:1px solid ${isOnline ? 'rgba(56,189,248,0.3)' : 'rgba(239,68,68,0.4)'}; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                      <span class="material-symbols-outlined" style="font-size:24px; color:${isOnline ? 'var(--accent-cyan)' : '#f87171'};">${icon}</span>
                    </div>

                    <div style="flex:1;">
                      <div style="display:flex; align-items:center; gap:10px; margin-bottom:4px; flex-wrap:wrap;">
                        <span style="font-weight:800; font-size:15px; color:var(--text-primary);">${m.name}</span>
                        <span style="font-family:var(--font-mono); font-size:10.5px; color:var(--text-muted); background:rgba(255,255,255,0.05); padding:2px 6px; border-radius:4px;">ID: ${m.id}</span>
                        <span class="badge ${isOnline ? 'badge-success' : 'badge-danger'}" style="font-size:10px; font-weight:800; letter-spacing:0.04em;">
                          ${isOnline ? '● AKTIF (ONLINE)' : '● NONAKTIF / ' + statusType.toUpperCase()}
                        </span>
                      </div>

                      <div style="font-size:12px; color:var(--text-muted); margin-bottom:12px;">
                        Terakhir diperbarui oleh: <b style="color:var(--text-secondary);">${m.updated_by || 'Admin'}</b> (${m.updated_at || 'Baru-baru ini'})
                      </div>

                      <!-- Configuration Inputs -->
                      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:10px; background:rgba(0,0,0,0.25); border:1px solid rgba(255,255,255,0.06); padding:12px; border-radius:8px;">
                        <div>
                          <label style="display:block; font-size:11px; font-weight:700; color:var(--text-secondary); margin-bottom:4px; text-transform:uppercase;">
                            Jenis Status Notifikasi
                          </label>
                          <select id="mod-type-${m.id}" class="form-control" style="font-size:12px; padding:6px 10px; background:#0f172a; border:1px solid rgba(255,255,255,0.12); color:#ffffff; border-radius:6px; width:100%;">
                            <option value="maintenance" ${statusType === 'maintenance' ? 'selected' : ''}>🛠️ Sedang Diperbaiki / Pemeliharaan</option>
                            <option value="error" ${statusType === 'error' ? 'selected' : ''}>⚠️ Terjadi Kesalahan / Gangguan Teknis</option>
                            <option value="disabled" ${statusType === 'disabled' ? 'selected' : ''}>🔒 Akses Dinonaktifkan Sementara</option>
                          </select>
                        </div>

                        <div>
                          <label style="display:block; font-size:11px; font-weight:700; color:var(--text-secondary); margin-bottom:4px; text-transform:uppercase;">
                            Pesan Notifikasi Popup Pengguna
                          </label>
                          <input type="text" id="mod-msg-${m.id}" value="${(m.message || '').replace(/"/g, '&quot;')}" 
                                 placeholder="Tulis pesan alasan perbaikan atau kesalahan..."
                                 class="form-control" style="font-size:12px; padding:6px 10px; background:#0f172a; border:1px solid rgba(255,255,255,0.12); color:#ffffff; border-radius:6px; width:100%;">
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Right: Action Buttons & Toggle -->
                  <div style="display:flex; flex-direction:column; gap:8px; align-items:flex-end; min-width:200px;">
                    <!-- Big 1-Click Toggle Button -->
                    <button class="btn ${isOnline ? 'btn-danger' : 'btn-emerald'}" 
                            onclick="AdminView.toggleModule('${m.id}', ${!isOnline})"
                            style="width:100%; padding:10px 16px; font-size:13px; font-weight:800; display:flex; align-items:center; justify-content:center; gap:8px; box-shadow:${isOnline ? '0 4px 14px rgba(239,68,68,0.25)' : '0 4px 14px rgba(74,222,128,0.25)'};">
                      <span class="material-symbols-outlined" style="font-size:18px;">${isOnline ? 'power_settings_new' : 'toggle_on'}</span>
                      <span>${isOnline ? 'Matikan Modul Ini' : 'Hidupkan Modul Ini'}</span>
                    </button>

                    <div style="display:flex; gap:6px; width:100%;">
                      <button class="btn btn-secondary btn-sm" onclick="AdminView.saveModuleConfig('${m.id}')" style="flex:1; font-size:11.5px;" title="Simpan perubahan jenis status & pesan popup">
                        <span class="material-symbols-outlined" style="font-size:14px;">save</span> Simpan
                      </button>
                      <button class="btn btn-secondary btn-sm" onclick="AdminView.previewMaintenancePopup('${m.id}')" style="color:var(--primary-amber); font-size:11.5px;" title="Lihat pratinjau popup notifikasi">
                        <span class="material-symbols-outlined" style="font-size:14px;">visibility</span> Preview
                      </button>
                    </div>
                  </div>

                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  },

  async toggleModule(moduleId, targetState) {
    const typeEl = document.getElementById(`mod-type-${moduleId}`);
    const msgEl = document.getElementById(`mod-msg-${moduleId}`);
    const statusType = typeEl ? typeEl.value : 'maintenance';
    const message = msgEl ? msgEl.value : '';

    try {
      const res = await API.post('/api/system/admin/modules-status/toggle', {
        moduleId,
        isActive: targetState,
        statusType,
        message
      });

      if (res && res.ok) {
        this.modules = res.modules || [];
        Toast.show(res.message, targetState ? 'success' : 'amber');
        if (window.App && typeof window.App.loadSystemModules === 'function') {
          await window.App.loadSystemModules();
        }
        App.render();
      } else {
        Toast.show(res?.error || 'Gagal mengubah status modul', 'danger');
      }
    } catch(err) {
      Toast.show(err.message, 'danger');
    }
  },

  async saveModuleConfig(moduleId) {
    const typeEl = document.getElementById(`mod-type-${moduleId}`);
    const msgEl = document.getElementById(`mod-msg-${moduleId}`);
    const statusType = typeEl ? typeEl.value : 'maintenance';
    const message = msgEl ? msgEl.value : '';
    const currentMod = (this.modules || []).find(m => m.id === moduleId);
    const isActive = currentMod ? currentMod.is_active === 1 : true;

    try {
      const res = await API.post('/api/system/admin/modules-status/toggle', {
        moduleId,
        isActive,
        statusType,
        message
      });

      if (res && res.ok) {
        this.modules = res.modules || [];
        Toast.show(`Konfigurasi modul "${currentMod?.name || moduleId}" berhasil disimpan!`, 'success');
        if (window.App && typeof window.App.loadSystemModules === 'function') {
          await window.App.loadSystemModules();
        }
        App.render();
      }
    } catch(err) {
      Toast.show(err.message, 'danger');
    }
  },

  async toggleAllModules(isActive) {
    const actionText = isActive ? 'mengaktifkan seluruh modul' : 'mematikan SELURUH MODUL sistem (Emergency Mode)';
    if (!confirm(`Konfirmasi: Apakah Anda yakin ingin ${actionText}?`)) return;

    try {
      const res = await API.post('/api/system/admin/modules-status/toggle-all', {
        isActive,
        statusType: isActive ? 'online' : 'maintenance',
        message: isActive ? '' : 'Seluruh sistem dan modul sedang dalam pemeliharaan berkala oleh Administrator.'
      });

      if (res && res.ok) {
        this.modules = res.modules || [];
        Toast.show(res.message, isActive ? 'success' : 'amber');
        if (window.App && typeof window.App.loadSystemModules === 'function') {
          await window.App.loadSystemModules();
        }
        App.render();
      }
    } catch(err) {
      Toast.show(err.message, 'danger');
    }
  },

  previewMaintenancePopup(moduleId) {
    const typeEl = document.getElementById(`mod-type-${moduleId}`);
    const msgEl = document.getElementById(`mod-msg-${moduleId}`);
    const currentMod = (this.modules || []).find(m => m.id === moduleId);
    const statusType = typeEl ? typeEl.value : (currentMod?.status_type || 'maintenance');
    const message = msgEl ? msgEl.value : (currentMod?.message || 'Sedang dalam perbaikan.');

    if (window.MaintenanceModal) {
      window.MaintenanceModal.show({
        name: currentMod?.name || 'Modul Sistem',
        statusType,
        message
      });
    } else {
      alert(`[PREVIEW ${statusType.toUpperCase()}]
${currentMod?.name || 'Modul'}

${message}`);
    }
  }
};
