// Payment Gateway Modal Component
// Incorporating authentic Pakasir QRIS Gateway, Token Redeem & Promo Engine from Z:\mose-space

window.PaymentModal = {
  activeTab: 'qris', // 'qris', 'token', 'international'
  
  // Pakasir QRIS State
  pricing: {
    "1": 5000,
    "3": 12000,
    "7": 20000,
    "14": 30000,
    "30": 50000,
    "40": 60000,
    "90": 75000,
    "183": 250000,
    "265": 350000
  },
  duration: "30",
  promoCode: "",
  referralCode: "",
  qrString: "",
  orderId: "",
  finalAmount: 50000,
  originalAmount: 50000,
  discountPercent: 0,
  
  // Redeem Token State
  redeemCode: "",

  // International Tier State
  activePlan: '10-Day Event Pass',
  activeAmount: 49.00,
  activeChannel: 'Credit Card',

  async show(defaultMode = 'qris') {
    this.activeTab = defaultMode;
    this.qrString = "";
    this.orderId = "";
    this.promoCode = "";
    this.referralCode = "";
    this.redeemCode = "";

    // Fetch dynamic pricing if available
    try {
      const res = await window.API.get('/api/payment/pricing');
      if (res?.pricing) {
        this.pricing = res.pricing;
      }
    } catch (e) {}

    const existing = document.getElementById('payment-modal-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'payment-modal-overlay';
    overlay.innerHTML = `
      <div class="modal-content" style="max-width: 680px; border: 1px solid var(--surface-border); border-radius: 16px;">
        <div class="modal-header" style="border-bottom: 1px solid var(--surface-border); padding: 20px 28px;">
          <div style="display:flex; align-items:center; gap:14px;">
            <div style="width:38px; height:38px; border-radius:10px; background:var(--primary-amber); color:#000; display:flex; align-items:center; justify-content:center; font-weight:900; font-size:17px; box-shadow:0 0 12px rgba(245, 158, 11, 0.3);">
              QR
            </div>
            <div>
              <div class="modal-title" style="font-family:var(--font-display); font-size:17px; font-weight:700;">
                Payment Gateway & Subscription Center
              </div>
              <div style="font-family:var(--font-mono); font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
                PAKASIR QRIS INTEGRATION &bull; TOKEN REDEEM &bull; ENTERPRISE TIERS
              </div>
            </div>
          </div>
          <button class="modal-close" onclick="PaymentModal.close()">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>

        <!-- Mode Navigation Tabs -->
        <div style="display:flex; background:var(--surface-ground); border-bottom:1px solid var(--surface-border); padding:6px 24px; gap:8px; overflow-x:auto;">
          <button type="button" class="btn btn-sm btn-ghost" id="tab-btn-qris" onclick="PaymentModal.switchTab('qris')" style="border-bottom:2px solid var(--primary-amber); color:var(--primary-amber); font-weight:700; border-radius:0; padding:12px 16px; font-size:13px;">
            <span class="material-symbols-outlined" style="font-size:17px;">qr_code_scanner</span>
            Pakasir QRIS (Indonesia)
          </button>
          <button type="button" class="btn btn-sm btn-ghost" id="tab-btn-token" onclick="PaymentModal.switchTab('token')" style="border-bottom:2px solid transparent; color:var(--text-secondary); font-weight:700; border-radius:0; padding:12px 16px; font-size:13px;">
            <span class="material-symbols-outlined" style="font-size:17px;">vpn_key</span>
            Tukar Token Admin
          </button>
          <button type="button" class="btn btn-sm btn-ghost" id="tab-btn-intl" onclick="PaymentModal.switchTab('international')" style="border-bottom:2px solid transparent; color:var(--text-secondary); font-weight:700; border-radius:0; padding:12px 16px; font-size:13px;">
            <span class="material-symbols-outlined" style="font-size:17px;">credit_card</span>
            International Pass (USD)
          </button>
        </div>

        <div class="modal-body" id="payment-modal-body-content" style="padding:28px; max-height:calc(85vh - 140px); overflow-y:auto;">
          ${this.renderBodyContent()}
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
  },

  switchTab(tab) {
    this.activeTab = tab;
    ['qris', 'token', 'intl'].forEach(t => {
      const btn = document.getElementById('tab-btn-' + t);
      if (btn) {
        const isMatch = (t === 'intl' && tab === 'international') || (t === tab);
        btn.style.borderBottom = isMatch ? '2px solid var(--primary-amber)' : '2px solid transparent';
        btn.style.color = isMatch ? 'var(--primary-amber)' : 'var(--text-secondary)';
      }
    });

    const body = document.getElementById('payment-modal-body-content');
    if (body) {
      body.innerHTML = this.renderBodyContent();
    }
  },

  renderBodyContent() {
    if (this.activeTab === 'qris') {
      return this.renderQrisTab();
    } else if (this.activeTab === 'token') {
      return this.renderTokenTab();
    } else {
      return this.renderInternationalTab();
    }
  },

  // 1. Authentic Pakasir QRIS Tab from Z:\mose-space
  renderQrisTab() {
    const user = window.AppState?.currentUser;
    const currentPrice = this.pricing[this.duration] || 50000;

    if (this.qrString) {
      return `
        <div style="display:flex; flex-direction:column; align-items:center; text-align:center; padding:10px 0;">
          <div class="badge badge-amber" style="margin-bottom:8px; font-family:var(--font-mono); font-size:11px;">
            ORDER ID: ${this.orderId}
          </div>
          <h3 style="font-family:var(--font-display); font-size:18px; font-weight:700; color:var(--text-primary); margin-bottom:4px;">
            Scan QRIS Pembayaran
          </h3>
          <p style="font-size:12px; color:var(--text-secondary); margin-bottom:14px;">
            Total Pembayaran: <b style="color:var(--primary-amber); font-family:var(--font-mono); font-size:15px;">Rp ${this.finalAmount.toLocaleString('id-ID')}</b>
            ${this.discountPercent > 0 ? `<span class="badge badge-emerald" style="margin-left:6px; font-size:10px;">HEMAT ${this.discountPercent}%</span>` : ''}
          </p>

          <!-- QR Code Rendered dynamically via qrserver -->
          <div style="background:#ffffff; padding:16px; border-radius:12px; box-shadow:var(--shadow-md); margin-bottom:14px; display:inline-block;">
            <img src="https://api.qrserver.com/v1/create-qr-code/?size=260x260&ecc=Q&data=${encodeURIComponent(this.qrString)}" 
                 alt="QRIS Pakasir Code" 
                 style="width:220px; height:220px; display:block;" />
          </div>

          <p style="font-size:11px; color:var(--text-muted); max-width:400px; line-height:1.5; margin-bottom:18px;">
            Buka aplikasi BCA Mobile, Livin by Mandiri, GoPay, OVO, DANA, ShopeePay, atau aplikasi bank apa pun, lalu scan kode QR di atas.
          </p>

          <div style="display:flex; gap:10px; width:100%; max-width:420px;">
            <button type="button" class="btn btn-secondary" style="flex:1;" onclick="PaymentModal.resetQris()">
              <span class="material-symbols-outlined" style="font-size:16px;">arrow_back</span>
              Ubah Paket
            </button>
            <button type="button" class="btn btn-primary" style="flex:2; font-weight:700;" id="btn-check-qris" onclick="PaymentModal.checkQrisPayment()">
              <span class="material-symbols-outlined" style="font-size:16px;">verified</span>
              Saya Sudah Membayar
            </button>
          </div>

          <div style="margin-top:14px;">
            <a href="javascript:void(0)" onclick="PaymentModal.simulateInstantPay()" style="font-size:11px; color:var(--accent-cyan); text-decoration:none; font-family:var(--font-mono);">
              ⚡ [Demo/Dev Bypass]: Klik untuk simulasi sukses instan
            </a>
          </div>
        </div>
      `;
    }

    return `
      <div style="display:flex; flex-direction:column; gap:20px;">
        <div style="background:rgba(245, 158, 11, 0.08); border:1px solid rgba(245, 158, 11, 0.25); border-radius:10px; padding:16px 18px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-size:13px; font-weight:700; color:var(--primary-amber);">Pakasir Direct QRIS Gateway</div>
            <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">Proses pembayaran QRIS otomatis terverifikasi secara real-time.</div>
          </div>
          <span class="badge badge-amber" style="font-family:var(--font-mono); padding:4px 10px;">ACTIVE GATEWAY</span>
        </div>

        <!-- Pilih Durasi -->
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Pilih Durasi Akses Studio</label>
          <select class="form-control" id="qris-duration-select" onchange="PaymentModal.onDurationChange(this.value)" style="padding:12px 16px;">
            ${Object.entries(this.pricing).map(([days, price]) => `
              <option value="${days}" ${this.duration === String(days) ? 'selected' : ''}>
                ${days} Hari &bull; Rp ${price.toLocaleString('id-ID')} ${days === '30' ? '(Pilihan Populer)' : ''}
              </option>
            `).join('')}
          </select>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px;">
          <!-- Kode Promo -->
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Kode Promo (Opsional)</label>
            <input type="text" class="form-control" id="qris-promo-input" placeholder="Misal: AXEK atau ASIK" value="${this.promoCode}" style="text-transform:uppercase; font-family:var(--font-mono); padding:11px 16px;">
          </div>

          <!-- Kode Referral Teman -->
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Kode Referral Teman</label>
            <input type="text" class="form-control" id="qris-referral-input" placeholder="Misal: REF-12345" value="${this.referralCode}" style="text-transform:uppercase; font-family:var(--font-mono); padding:11px 16px;">
          </div>
        </div>

        <!-- Referral Reward Card -->
        <div style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:10px; padding:16px 18px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:11.5px; font-weight:700; color:var(--text-primary);">Kode Referral Anda:</div>
              <div style="font-family:var(--font-mono); font-size:14px; font-weight:800; color:var(--accent-cyan); letter-spacing:1px; margin-top:4px;">
                ${user?.referral_code || 'REF-CREW77'}
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:10.5px; color:var(--text-muted);">Diskon Referral Tersedia:</div>
              <span class="badge badge-cyan" style="font-weight:700; font-family:var(--font-mono); margin-top:4px; padding:4px 10px;">
                ${user?.referral_discount_count || 0}x Diskon 10%
              </span>
            </div>
          </div>
          <div style="font-size:11px; color:var(--text-secondary); margin-top:8px; line-height:1.5;">
            *Bagikan kode ini ke kru Anda! Setiap kali digunakan, Anda akan mendapatkan bonus 2x kuota diskon 10%.
          </div>
        </div>

        <!-- Price Summary Box -->
        <div style="background:var(--surface-card); border:1px solid var(--surface-border); border-radius:10px; padding:18px 22px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-size:12.5px; color:var(--text-secondary);">Total Tagihan:</div>
            <div style="font-size:11.5px; color:var(--sync-emerald); margin-top:2px;">✓ Akses 7 Seluruh Menu Studio OS</div>
          </div>
          <div style="text-align:right;">
            <div id="qris-display-price" style="font-family:var(--font-mono); font-size:24px; font-weight:800; color:var(--primary-amber);">
              Rp ${currentPrice.toLocaleString('id-ID')}
            </div>
          </div>
        </div>

        <button type="button" class="btn btn-primary btn-lg" id="btn-create-qris" onclick="PaymentModal.createQrisTransaction()" style="width:100%; font-weight:700; padding:14px 24px; font-size:15px; margin-top:4px;">
          <span class="material-symbols-outlined">qr_code</span>
          Lanjutkan & Dapatkan QRIS (Rp ${currentPrice.toLocaleString('id-ID')})
        </button>
      </div>
    `;
  },

  // 2. Authentic Admin Token Redeem from Z:\mose-space
  renderTokenTab() {
    return `
      <div style="display:flex; flex-direction:column; gap:16px;">
        <div style="background:rgba(56, 189, 248, 0.08); border:1px solid rgba(56, 189, 248, 0.2); border-radius:8px; padding:14px;">
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
            <span class="material-symbols-outlined" style="color:var(--accent-cyan);">vpn_key</span>
            <span style="font-weight:700; color:var(--text-primary); font-size:13px;">Aktivasi Token Voucher Lisensi</span>
          </div>
          <div style="font-size:11px; color:var(--text-secondary); line-height:1.5;">
            Jika Anda menerima token akses khusus dari Administrator Mose Space atau vendor partner, masukkan kode token di bawah ini untuk aktivasi instan tanpa biaya.
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Masukkan Kode Token Voucher</label>
          <input type="text" class="form-control" id="token-code-input" placeholder="Contoh: MOSE-RRSNDGGH atau MOSE-CA8UZWYQ" 
                 value="${this.redeemCode}"
                 style="font-family:var(--font-mono); font-size:15px; font-weight:700; text-align:center; letter-spacing:1.5px; text-transform:uppercase; padding:12px;" required>
        </div>

        <div style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:8px; padding:12px;">
          <div style="font-size:11px; font-weight:700; color:var(--text-secondary); margin-bottom:6px;">Sample Voucher Tersedia:</div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <span class="badge badge-amber" style="cursor:pointer;" onclick="document.getElementById('token-code-input').value='MOSE-RRSNDGGH'">MOSE-RRSNDGGH (+30 Hari)</span>
            <span class="badge badge-cyan" style="cursor:pointer;" onclick="document.getElementById('token-code-input').value='MOSE-CA8UZWYQ'">MOSE-CA8UZWYQ (+7 Hari)</span>
            <span class="badge badge-emerald" style="cursor:pointer;" onclick="document.getElementById('token-code-input').value='MOSE-VIP-2026'">MOSE-VIP-2026 (+90 Hari)</span>
          </div>
        </div>

        <button type="button" class="btn btn-primary btn-lg" id="btn-redeem-token" onclick="PaymentModal.redeemAdminToken()" style="width:100%; font-weight:700; background:var(--accent-cyan); color:#000;">
          <span class="material-symbols-outlined">lock_open</span>
          Tukarkan Token Sekarang
        </button>
      </div>
    `;
  },

  // 3. International Pass (USD)
  renderInternationalTab() {
    return `
      <div style="display:flex; flex-direction:column; gap:16px;">
        <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:10px;">
          <div class="plan-card ${this.activePlan.includes('10-Day') ? 'selected' : ''}" onclick="PaymentModal.selectPlan('10-Day Event Pass', 49.00, this)" style="border:1px solid ${this.activePlan.includes('10-Day') ? 'var(--primary-amber)' : 'var(--surface-border)'}; background:var(--surface-ground); border-radius:8px; padding:12px; cursor:pointer;">
            <div style="font-family:var(--font-mono); font-size:10px; color:var(--primary-amber); font-weight:700;">SINGLE EVENT</div>
            <div style="font-family:var(--font-display); font-size:14px; font-weight:700; color:var(--text-primary); margin:4px 0;">10-Day Pass</div>
            <div style="font-family:var(--font-mono); font-size:17px; font-weight:800; color:var(--text-primary);">$49<span style="font-size:10px; color:var(--text-muted);">/event</span></div>
          </div>

          <div class="plan-card ${this.activePlan.includes('Plus') ? 'selected' : ''}" onclick="PaymentModal.selectPlan('Annual Plus Broadcast', 299.00, this)" style="border:1px solid ${this.activePlan.includes('Plus') ? 'var(--primary-amber)' : 'var(--surface-border)'}; background:var(--surface-ground); border-radius:8px; padding:12px; cursor:pointer;">
            <div style="font-family:var(--font-mono); font-size:10px; color:var(--sync-emerald); font-weight:700;">PRO CREW</div>
            <div style="font-family:var(--font-display); font-size:14px; font-weight:700; color:var(--text-primary); margin:4px 0;">Annual Plus</div>
            <div style="font-family:var(--font-mono); font-size:17px; font-weight:800; color:var(--text-primary);">$299<span style="font-size:10px; color:var(--text-muted);">/year</span></div>
          </div>

          <div class="plan-card ${this.activePlan.includes('Max') || this.activePlan.includes('Enterprise') ? 'selected' : ''}" onclick="PaymentModal.selectPlan('Enterprise Studio Max', 499.00, this)" style="border:1px solid ${this.activePlan.includes('Max') ? 'var(--primary-amber)' : 'var(--surface-border)'}; background:var(--surface-ground); border-radius:8px; padding:12px; cursor:pointer;">
            <div style="font-family:var(--font-mono); font-size:10px; color:var(--accent-cyan); font-weight:700;">BROADCAST CORP</div>
            <div style="font-family:var(--font-display); font-size:14px; font-weight:700; color:var(--text-primary); margin:4px 0;">Studio Max</div>
            <div style="font-family:var(--font-mono); font-size:17px; font-weight:800; color:var(--text-primary);">$499<span style="font-size:10px; color:var(--text-muted);">/year</span></div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Cardholder Name</label>
          <input type="text" class="form-control" value="${window.AppState?.currentUser?.name || 'Production Director'}" placeholder="Full Name on Card">
        </div>

        <div class="form-group">
          <label class="form-label">Card Number</label>
          <input type="text" class="form-control" value="4532 •••• •••• 8821" placeholder="4532 0000 0000 0000">
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
          <div class="form-group">
            <label class="form-label">Expiry Date</label>
            <input type="text" class="form-control" value="08/28" placeholder="MM/YY">
          </div>
          <div class="form-group">
            <label class="form-label">CVC / CVV</label>
            <input type="password" class="form-control" value="842" placeholder="CVC">
          </div>
        </div>

        <button type="button" class="btn btn-primary btn-lg" onclick="PaymentModal.processInternationalCheckout()" style="width:100%; font-weight:700;">
          <span class="material-symbols-outlined">lock</span>
          Bayar & Aktifkan Lisensi ($${this.activeAmount.toFixed(2)})
        </button>
      </div>
    `;
  },

  onDurationChange(days) {
    this.duration = days;
    const price = this.pricing[days] || 50000;
    const el = document.getElementById('qris-display-price');
    if (el) el.innerText = `Rp ${price.toLocaleString('id-ID')}`;
    const btn = document.getElementById('btn-create-qris');
    if (btn) btn.innerHTML = `<span class="material-symbols-outlined">qr_code</span> Lanjutkan & Dapatkan QRIS (Rp ${price.toLocaleString('id-ID')})`;
  },

  selectPlan(plan, amount, element) {
    this.activePlan = plan;
    this.activeAmount = amount;
    this.switchTab('international');
  },

  // Process Pakasir QRIS creation
  async createQrisTransaction() {
    const btn = document.getElementById('btn-create-qris');
    const promoInput = document.getElementById('qris-promo-input');
    const refInput = document.getElementById('qris-referral-input');

    this.promoCode = promoInput ? promoInput.value.trim().toUpperCase() : '';
    this.referralCode = refInput ? refInput.value.trim().toUpperCase() : '';

    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<span class="material-symbols-outlined" style="animation:spin 1s infinite linear;">refresh</span> Menghubungkan ke Pakasir Gateway...`;
    }

    try {
      const res = await window.API.post('/api/payment/create', {
        durationDays: this.duration,
        promoCode: this.promoCode || undefined,
        referralCode: this.referralCode || undefined
      });

      if (res.paymentNumber) {
        this.qrString = res.paymentNumber;
        this.orderId = res.orderId;
        this.finalAmount = res.amount;
        this.originalAmount = res.originalAmount;
        this.discountPercent = res.discountPercent || 0;
        
        window.Toast.show(`QRIS berhasil dibuat untuk Order ${res.orderId}!`, 'success');
        this.switchTab('qris');
      } else {
        throw new Error(res.error || 'Gagal memproses QRIS');
      }
    } catch (err) {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `<span class="material-symbols-outlined">qr_code</span> Coba Lagi`;
      }
      window.Toast.show(err.message || 'Gagal membuat QRIS', 'danger');
    }
  },

  resetQris() {
    this.qrString = "";
    this.orderId = "";
    this.switchTab('qris');
  },

  // Check payment status with Pakasir
  async checkQrisPayment() {
    const btn = document.getElementById('btn-check-qris');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<span class="material-symbols-outlined" style="animation:spin 1s infinite linear;">refresh</span> Mengecek Bank/e-Wallet...`;
    }

    try {
      const res = await window.API.post('/api/payment/check', { orderId: this.orderId });
      
      if (res.status === 'completed') {
        this.close();
        if (window.AppState?.currentUser) {
          window.AppState.currentUser.subscription_status = 'active';
          window.AppState.currentUser.plan_type = 'premium';
          if (res.newActiveUntil) window.AppState.currentUser.active_until = res.newActiveUntil;
          window.App.renderTopMasthead();
        }
        this.showSuccessModal({
          plan_type: `${this.duration} Hari Akses Premium`,
          orderId: this.orderId,
          amount: this.finalAmount,
          currency: 'IDR',
          channel: 'Pakasir QRIS'
        });
        window.Toast.show('Pembayaran QRIS sukses terverifikasi!', 'success');
      } else {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = `<span class="material-symbols-outlined" style="font-size:16px;">verified</span> Saya Sudah Membayar`;
        }
        window.Toast.show(res.message || 'Pembayaran masih berstatus pending. Harap selesaikan pembayaran.', 'amber');
      }
    } catch (err) {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `<span class="material-symbols-outlined" style="font-size:16px;">verified</span> Saya Sudah Membayar`;
      }
      window.Toast.show(err.message || 'Gagal mengecek status transaksi', 'danger');
    }
  },

  // Simulate instant payment for testing
  async simulateInstantPay() {
    try {
      const res = await window.API.post('/api/payment/check', { 
        orderId: this.orderId,
        simulateSuccess: true 
      });
      if (res.status === 'completed') {
        this.close();
        if (window.AppState?.currentUser) {
          window.AppState.currentUser.subscription_status = 'active';
          window.AppState.currentUser.plan_type = 'premium';
          if (res.newActiveUntil) window.AppState.currentUser.active_until = res.newActiveUntil;
          window.App.renderTopMasthead();
        }
        this.showSuccessModal({
          plan_type: `${this.duration} Hari Akses Premium`,
          orderId: this.orderId,
          amount: this.finalAmount,
          currency: 'IDR',
          channel: 'Pakasir QRIS (Simulated)'
        });
        window.Toast.show('Simulasi pembayaran QRIS berhasil!', 'success');
      }
    } catch (e) {
      window.Toast.show('Error: ' + e.message, 'danger');
    }
  },

  // Redeem Admin Token
  async redeemAdminToken() {
    const input = document.getElementById('token-code-input');
    const code = input ? input.value.trim().toUpperCase() : '';
    if (!code) {
      window.Toast.show('Harap masukkan kode token', 'danger');
      return;
    }

    const btn = document.getElementById('btn-redeem-token');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<span class="material-symbols-outlined" style="animation:spin 1s infinite linear;">refresh</span> Memvalidasi Token...`;
    }

    try {
      const res = await window.API.post('/api/user/redeem', { code });
      this.close();
      if (window.AppState?.currentUser) {
        window.AppState.currentUser.subscription_status = 'active';
        window.AppState.currentUser.plan_type = 'premium';
        if (res.newActiveUntil) window.AppState.currentUser.active_until = res.newActiveUntil;
        window.App.renderTopMasthead();
      }
      window.Toast.show(res.message || 'Token berhasil diaktifkan!', 'success');
    } catch (err) {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `<span class="material-symbols-outlined">lock_open</span> Tukarkan Token Sekarang`;
      }
      window.Toast.show(err.message || 'Gagal menukarkan token', 'danger');
    }
  },

  // International checkout
  async processInternationalCheckout() {
    try {
      const res = await window.API.post('/api/payments/checkout', {
        plan_type: this.activePlan,
        amount: this.activeAmount,
        channel: 'Credit Card'
      });

      this.close();
      if (window.AppState?.currentUser) {
        window.AppState.currentUser.plan_type = res.plan_type;
        window.AppState.currentUser.subscription_status = 'active';
        window.App.renderTopMasthead();
      }
      this.showSuccessModal({
        plan_type: this.activePlan,
        orderId: res.orderId,
        amount: this.activeAmount,
        currency: 'USD',
        channel: 'Credit Card'
      });
      window.Toast.show(`Pembayaran sukses! Akses ${this.activePlan} telah aktif.`, 'success');
    } catch (err) {
      window.Toast.show(err.message || 'Gagal memproses pembayaran', 'danger');
    }
  },

  showSuccessModal(data) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'payment-success-overlay';
    overlay.innerHTML = `
      <div class="modal-content" style="max-width: 500px; text-align:center; padding:30px 24px;">
        <div style="width:64px; height:64px; border-radius:50%; background:rgba(78, 222, 163, 0.2); border:2px solid var(--sync-emerald); color:var(--sync-emerald); display:flex; align-items:center; justify-content:center; margin:0 auto 16px;">
          <span class="material-symbols-outlined" style="font-size:36px;">check_circle</span>
        </div>
        <h2 style="font-family:var(--font-display); font-size:20px; font-weight:700; color:var(--text-primary); margin-bottom:6px;">
          Akses Studio Anda Telah Aktif!
        </h2>
        <p style="color:var(--text-secondary); font-size:12px; margin-bottom:20px;">
          Order ID: <b style="font-family:var(--font-mono); color:var(--primary-amber);">${data.orderId}</b> &bull; Total: <b>${data.currency === 'IDR' ? 'Rp ' + Number(data.amount).toLocaleString('id-ID') : '$' + data.amount + ' USD'}</b> via ${data.channel}
        </p>
        
        <div style="background:var(--surface-ground); border:1px solid var(--surface-border); border-radius:8px; padding:16px; text-align:left; margin-bottom:20px; display:flex; flex-direction:column; gap:8px;">
          <div style="display:flex; justify-content:space-between; font-size:11px;">
            <span style="color:var(--text-muted);">Paket Aktif:</span>
            <span style="color:var(--sync-emerald); font-weight:700;">${data.plan_type}</span>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:11px;">
            <span style="color:var(--text-muted);">Cakupan Modul:</span>
            <span style="color:var(--accent-cyan); font-weight:700;">7 MENU UTAMA (FULL UNLOCKED)</span>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:11px;">
            <span style="color:var(--text-muted);">Inventory Gear:</span>
            <span style="color:var(--text-primary); font-family:var(--font-mono);">5,906 Master Database Items</span>
          </div>
        </div>

        <button class="btn btn-primary btn-lg" style="width:100%; font-weight:700;" onclick="document.getElementById('payment-success-overlay').remove()">
          Buka Ruang Kontrol Panggung Sekarang
        </button>
      </div>
    `;
    document.body.appendChild(overlay);
  },

  close() {
    const el = document.getElementById('payment-modal-overlay');
    if (el) el.remove();
  }
};
