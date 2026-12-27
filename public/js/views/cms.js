// View: CMS — Pusat Kendali Mose
// v1.0 — Enterprise CMS Suite dengan navigasi sidebar + iframe-based screen rendering
// Admin: akses penuh ke semua 16 modul CMS
// User biasa: akses terbatas ke profil & pengaturan akun saja
window.CMSView = {
  activeSection: 'dashboard',
  isMobile: window.innerWidth < 768,

  // ── MENU DEFINITIONS ──────────────────────────────────────────────────────────
  // adminMenus: only shown to role === 'admin'
  adminMenus: [
    {
      section: 'Pusat Kendali',
      items: [
        { id: 'dashboard',    label: 'Ringkasan Eksekutif',   icon: 'space_dashboard',       color: '#d4af37', path: 'mose_ringkasan_eksekutif_layout_global' },
        { id: 'content',      label: 'Konten Situs (CMS)',    icon: 'article',               color: '#60a5fa', path: 'mose_konten_situs_cms_blok_halaman' },
        { id: 'builder',      label: 'Visual Block Builder',  icon: 'design_services',       color: '#34d399', path: 'mose_cms_studio_split_workbench_varian_1' },
        { id: 'ai',           label: 'Generator Konten AI',   icon: 'auto_awesome',          color: '#a78bfa', path: 'mose_generator_konten_ai_server_side' },
        { id: 'media',        label: 'Media & Galeri R2',     icon: 'photo_library',         color: '#38bdf8', path: 'mose_media_galeri_cloudflare_r2' },
      ]
    },
    {
      section: 'Manajemen Pengguna',
      items: [
        { id: 'users',        label: 'Akun Pengguna (RBAC)',  icon: 'manage_accounts',       color: '#f472b6', path: 'mose_akun_pengguna_rbac' },
        { id: 'crm',          label: 'CRM & Pelanggan VIP',   icon: 'diamond',               color: '#fbbf24', path: 'mose_crm_profil_pelanggan_vip' },
        { id: 'packages',     label: 'Kelola Paket & Fitur',  icon: 'inventory_2',           color: '#10b981', path: 'mose_kelola_paket_matriks_fitur' },
      ]
    },
    {
      section: 'Keamanan & Infrastruktur',
      items: [
        { id: 'api-keys',     label: 'Kunci API & Batas',     icon: 'key',                   color: '#fb923c', path: 'mose_akses_kunci_api_batasan_permintaan_5.14' },
        { id: 'gateway',      label: 'Payment Gateway',       icon: 'payments',              color: '#4ade80', path: 'mose_pembayaran_gateway' },
        { id: 'audit',        label: 'Log Audit Forensik',    icon: 'security',              color: '#ef4444', path: 'mose_log_aktivitas_jejak_audit_5.15' },
        { id: 'siem',         label: 'Telemetri SIEM',        icon: 'monitor_heart',         color: '#e879f9', path: 'mose_dashboard_utama_aliran_telemetri_notifikasi_siem_5.15' },
      ]
    },
    {
      section: 'Pengaturan & Laporan',
      items: [
        { id: 'seo',          label: 'SEO & Analisis',        icon: 'bar_chart',             color: '#22d3ee', path: 'mose_seo_analisis_lengkap_5.10' },
        { id: 'reports',      label: 'Laporan Bulanan',       icon: 'summarize',             color: '#a3e635', path: 'mose_laporan_bulanan_analitik_eksekutif_5.13' },
        { id: 'theme',        label: 'Pengaturan Tema',       icon: 'palette',               color: '#c084fc', path: 'mose_pengaturan_tampilan_tema_publik' },
        { id: 'system',       label: 'Pengaturan Sistem',     icon: 'settings',              color: '#94a3b8', path: 'mose_pengaturan_sistem_global_keamanan_infrastruktur_5.16' },
      ]
    },
  ],

  // userMenus: shown to all logged-in (non-admin) users
  userMenus: [
    {
      section: 'Akun Saya',
      items: [
        { id: 'profile',      label: 'Profil & Akun',         icon: 'account_circle',        color: '#d4af37', path: 'mose_akun_pengguna_rbac' },
        { id: 'my-security',  label: 'Keamanan & 2FA',        icon: 'lock',                  color: '#f472b6', path: 'mose_login_keamanan_2fa' },
      ]
    },
  ],

  setSection(section) {
    this.activeSection = section;
    App.renderActiveView();
  },

  _getMenus() {
    const user = AppState.currentUser;
    const isAdmin = user?.role === 'admin';
    return isAdmin ? this.adminMenus : this.userMenus;
  },

  _findActiveItem() {
    const allMenus = [...this.adminMenus, ...this.userMenus];
    for (const group of allMenus) {
      const found = group.items.find(i => i.id === this.activeSection);
      if (found) return found;
    }
    // Default to first item of current role
    const menus = this._getMenus();
    return menus[0]?.items[0] || null;
  },

  // ── RENDER ────────────────────────────────────────────────────────────────────
  render() {
    const user = AppState.currentUser;
    const isAdmin = user?.role === 'admin';
    const menus = this._getMenus();
    const activeItem = this._findActiveItem();

    if (!activeItem) {
      this.activeSection = isAdmin ? 'dashboard' : 'profile';
      return this.render();
    }

    const iframeUrl = `/cms/${activeItem.path}/code.html`;

    // ── CMS Sidebar HTML ──────────────────────────────────────────────────────
    let sidebarItems = '';
    for (const group of menus) {
      sidebarItems += `
        <div style="
          font-size:9px; font-weight:700; letter-spacing:0.1em;
          color:rgba(255,255,255,0.3); text-transform:uppercase;
          padding:12px 16px 4px; margin-top:4px;
        ">${group.section}</div>
      `;
      for (const item of group.items) {
        const isActive = this.activeSection === item.id;
        sidebarItems += `
          <button
            id="cms-nav-${item.id}"
            onclick="CMSView.setSection('${item.id}')"
            style="
              display:flex; align-items:center; gap:9px;
              width:100%; padding:8px 14px; border:none; cursor:pointer;
              text-align:left; font-size:11.5px; font-weight:${isActive ? '700' : '500'};
              border-radius:0; transition:background 0.12s;
              background:${isActive ? `rgba(${isAdmin ? '212,175,55' : '96,165,250'},0.12)` : 'transparent'};
              color:${isActive ? item.color : 'rgba(255,255,255,0.65)'};
              border-left:2px solid ${isActive ? item.color : 'transparent'};
            "
          >
            <span class="material-symbols-outlined" style="font-size:15px; color:${isActive ? item.color : 'rgba(255,255,255,0.35)'}; flex-shrink:0;">${item.icon}</span>
            <span style="flex:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item.label}</span>
          </button>
        `;
      }
    }

    // ── Control Strip (42px topbar within CMS) ────────────────────────────────
    const controlStrip = `
      <div style="
        display:flex; align-items:center; gap:8px;
        padding:0 16px; height:42px; min-height:42px; max-height:42px;
        background:#0d0f13; border-bottom:1px solid rgba(212,175,55,0.15);
        flex-shrink:0; overflow:hidden;
      ">
        <!-- Breadcrumb -->
        <span class="material-symbols-outlined" style="font-size:14px; color:rgba(255,255,255,0.3);">home</span>
        <span style="font-size:10px; color:rgba(255,255,255,0.3);">Pusat Kendali Mose</span>
        <span style="color:rgba(255,255,255,0.2); font-size:10px;">›</span>
        <span style="font-size:11px; font-weight:700; color:${activeItem.color};">
          <span class="material-symbols-outlined" style="font-size:12px; vertical-align:middle;">${activeItem.icon}</span>
          ${activeItem.label}
        </span>

        <div style="flex:1;"></div>

        <!-- Role badge -->
        <span style="
          padding:3px 8px; border-radius:4px; font-size:9px; font-weight:800;
          ${isAdmin ? 'background:#d4af37; color:#000;' : 'background:rgba(96,165,250,0.2); color:#60a5fa; border:1px solid rgba(96,165,250,0.3);'}
        ">${isAdmin ? 'SUPER ADMIN' : (user?.role?.toUpperCase() || 'USER')}</span>

        <!-- Open in new tab -->
        <a href="${iframeUrl}" target="_blank" rel="noopener"
          title="Buka tampilan penuh di tab baru"
          style="
            display:inline-flex; align-items:center; gap:3px; flex-shrink:0;
            padding:4px 9px; border-radius:5px; text-decoration:none;
            background:rgba(255,255,255,0.06); color:#dfe2eb;
            border:1px solid rgba(255,255,255,0.1); font-size:10px; font-weight:600;
          ">
          <span class="material-symbols-outlined" style="font-size:11px;">open_in_new</span>
          Tab Penuh
        </a>

        <!-- Back to Studio -->
        <button onclick="App.navigate('dashboard')" style="
          display:inline-flex; align-items:center; gap:3px; flex-shrink:0;
          padding:4px 9px; border-radius:5px; cursor:pointer;
          background:transparent; color:rgba(255,255,255,0.4);
          border:1px solid rgba(255,255,255,0.08); font-size:10px;
        ">
          <span class="material-symbols-outlined" style="font-size:11px;">arrow_back</span>
          Studio OS
        </button>
      </div>
    `;

    // ── Root wrapper (fills main-viewport via flex:1) ─────────────────────────
    return `
      <div style="
        display:flex; flex-direction:column;
        flex:1 1 0; min-height:0; height:100%;
        overflow:hidden; background:#0a0c10;
        padding:0; margin:0;
      ">
        ${controlStrip}

        <!-- CMS Body: sidebar (220px) + iframe content — uses CSS classes for full-height -->
        <div class="cms-split-layout">

          <!-- CMS Sidebar -->
          <div class="cms-sidebar-nav" style="
            width:220px; min-width:220px; max-width:220px;
            background:#0d0f13; border-right:1px solid rgba(212,175,55,0.1);
            display:flex; flex-direction:column; flex-shrink:0;
          ">
            <!-- Sidebar Header -->
            <div style="
              padding:14px 16px 10px;
              border-bottom:1px solid rgba(212,175,55,0.1);
              flex-shrink:0;
            ">
              <div style="display:flex; align-items:center; gap:8px; margin-bottom:2px;">
                <div style="
                  width:24px; height:24px; border-radius:6px; flex-shrink:0;
                  background:linear-gradient(135deg,#d4af37,#fbbf24);
                  display:flex; align-items:center; justify-content:center;
                ">
                  <span class="material-symbols-outlined" style="font-size:13px; color:#000;">dataset</span>
                </div>
                <span style="font-size:13px; font-weight:800; color:#d4af37; letter-spacing:0.02em;">MOSE CMS</span>
              </div>
              <div style="font-size:9px; color:rgba(255,255,255,0.35); padding-left:32px;">
                ${isAdmin ? 'v5.6 · Luxury Management Suite' : 'Portal Pengguna'}
              </div>
            </div>

            <!-- Nav items -->
            <div style="flex:1; padding:4px 0; overflow-y:auto; overflow-x:hidden;">
              ${sidebarItems}
            </div>

            <!-- Sidebar Footer -->
            <div style="
              padding:10px 14px; border-top:1px solid rgba(255,255,255,0.06);
              flex-shrink:0; font-size:9.5px; color:rgba(255,255,255,0.35);
            ">
              <div style="display:flex; align-items:center; gap:6px; margin-bottom:4px;">
                <span class="material-symbols-outlined" style="font-size:13px; color:#22c55e;">circle</span>
                <span>mose-official.space · Sistem Normal</span>
              </div>
              <div style="color:rgba(255,255,255,0.2);">Mose Luxury Suite · v5.6</div>
            </div>
          </div>

          <!-- CMS Content (iframe) — fills all remaining height via CSS class -->
          <div class="cms-content-area">
            <div class="cms-iframe-wrapper">
              <iframe
                id="cms-main-iframe"
                src="${iframeUrl}"
                title="${activeItem.label} — Mose CMS"
                allow="clipboard-write; fullscreen"
                loading="eager"
              ></iframe>
            </div>
          </div>

        </div>
      </div>
    `;
  }
};
