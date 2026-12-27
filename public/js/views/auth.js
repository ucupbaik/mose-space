// View: Authentication (Sign In & Manual Registration with OTP Verification)
// Google OAuth integrated. No dummy credentials or exposed admin accounts.

window.AuthView = {
  viewMode: 'login', // 'login', 'register', 'otp'
  pendingRegistration: {
    name: '',
    email: '',
    password: '',
    company: ''
  },
  lastOtpSent: '',
  resendCountdown: 0,
  countdownInterval: null,

  render() {
    return `
      <div style="min-height:calc(100vh - 94px); display:flex; align-items:center; justify-content:center; padding:40px 24px; background:radial-gradient(circle at 50% 30%, rgba(245, 158, 11, 0.08) 0%, rgba(8, 8, 10, 1) 60%);">
        <div class="panel" style="width:100%; max-width:490px; box-shadow:var(--shadow-lg); border:1px solid var(--surface-border); border-radius:16px;">
          
          <!-- Header -->
          <div class="panel-header" style="justify-content:center; text-align:center; padding:28px 28px 18px;">
            <div style="display:flex; flex-direction:column; align-items:center; gap:10px;">
              <div class="brand-badge-logo" style="width:46px; height:46px; font-size:19px; border-radius:10px;">CP</div>
              <h2 style="font-family:var(--font-display); font-size:21px; font-weight:700; color:var(--text-primary); letter-spacing:0.02em;">
                ${this.getHeaderTitle()}
              </h2>
              <div style="font-family:var(--font-mono); font-size:11.5px; color:var(--text-secondary); letter-spacing:0.6px;">
                ${this.getHeaderSubtitle()}
              </div>
            </div>
          </div>

          <div class="panel-body" style="padding:28px 34px 36px;">
            ${this.renderBodyContent()}
          </div>
        </div>
      </div>
    `;
  },

  getHeaderTitle() {
    if (this.viewMode === 'otp') return 'Verifikasi Kode OTP';
    if (this.viewMode === 'register') return 'Daftar Akun Kru Baru';
    return 'Masuk ke Studio Console';
  },

  getHeaderSubtitle() {
    if (this.viewMode === 'otp') return 'SECURE 6-DIGIT EMAIL VERIFICATION';
    if (this.viewMode === 'register') return 'MANUAL PRODUCTION CREW REGISTRATION';
    return 'AUTHENTICATED BROADCAST GATEWAY';
  },

  renderBodyContent() {
    if (this.viewMode === 'otp') {
      return this.renderOtpView();
    } else if (this.viewMode === 'register') {
      return this.renderRegisterView();
    } else {
      return this.renderLoginView();
    }
  },

  // 1. LOGIN VIEW
  renderLoginView() {
    return `
      <!-- Google OAuth Official Sign-In Button -->
      <div style="margin-bottom:20px;">
        <button type="button" class="btn" onclick="AuthView.handleGoogleSignIn()" 
          style="width:100%; height:48px; display:flex; align-items:center; justify-content:center; gap:12px; background:#ffffff; color:#1f2937; font-weight:600; font-size:14.5px; border:1px solid rgba(255,255,255,0.2); border-radius:9px; box-shadow:0 2px 8px rgba(0,0,0,0.4); cursor:pointer; transition:all 0.2s;"
          onmouseover="this.style.background='#f3f4f6'"
          onmouseout="this.style.background='#ffffff'"
          id="btn-google-auth">
          <svg viewBox="0 0 24 24" width="22" height="22" xmlns="http://www.w3.org/2000/svg">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          <span>Masuk dengan Google</span>
        </button>
      </div>

      <div style="display:flex; align-items:center; gap:12px; margin-bottom:20px;">
        <div style="flex:1; height:1px; background:var(--surface-border);"></div>
        <span style="font-family:var(--font-mono); font-size:10.5px; color:var(--text-muted); letter-spacing:0.5px;">ATAU DENGAN EMAIL & PASSWORD</span>
        <div style="flex:1; height:1px; background:var(--surface-border);"></div>
      </div>

      <form id="login-form" onsubmit="AuthView.handleLogin(event)">
        <div class="form-group">
          <label class="form-label">Alamat Email</label>
          <input type="email" class="form-control" id="login-email" placeholder="nama@production.studio" required style="padding:12px 16px;" autocomplete="email">
        </div>

        <div class="form-group">
          <label class="form-label">Kata Sandi</label>
          <div style="position:relative;">
            <input type="password" class="form-control" id="login-password" placeholder="••••••••" style="padding:12px 42px 12px 16px;" required autocomplete="current-password">
            <span class="material-symbols-outlined" onclick="AuthView.togglePasswordVisibility('login-password', this)" style="position:absolute; right:12px; top:50%; transform:translateY(-50%); font-size:19px; color:var(--text-muted); cursor:pointer;">
              visibility
            </span>
          </div>
        </div>

        <button type="submit" class="btn btn-primary btn-lg" style="width:100%; padding:13px; margin-top:10px; font-weight:700; border-radius:9px;" id="btn-login-submit">
          Masuk ke Dashboard
        </button>
      </form>

      <div style="text-align:center; margin-top:22px; font-size:12.5px; color:var(--text-secondary);">
        Belum terdaftar? <a href="javascript:void(0)" onclick="AuthView.setMode('register')" style="color:var(--primary-amber); font-weight:600; text-decoration:none;">Daftar Manual (Verifikasi OTP)</a>
      </div>
    `;
  },

  // 2. MANUAL REGISTRATION VIEW (Step 1)
  renderRegisterView() {
    return `
      <div style="background:rgba(56, 189, 248, 0.08); border:1px solid rgba(56, 189, 248, 0.25); border-radius:10px; padding:16px 18px; margin-bottom:22px;">
        <div style="display:flex; align-items:center; gap:10px;">
          <span class="material-symbols-outlined" style="color:var(--accent-cyan); font-size:20px;">mark_email_unread</span>
          <span style="font-size:13px; font-weight:700; color:var(--text-primary);">Pendaftaran Manual dengan Kode OTP</span>
        </div>
        <div style="font-size:11.5px; color:var(--text-secondary); margin-top:6px; line-height:1.5;">
          Setelah mengisi formulir di bawah, sistem akan mengirimkan 6-digit kode OTP ke email Anda untuk verifikasi.
        </div>
      </div>

      <form id="register-form" onsubmit="AuthView.handleRequestOtp(event)">
        <div class="form-group">
          <label class="form-label">Nama Lengkap</label>
          <input type="text" class="form-control" id="reg-name" placeholder="misal: Hendra Pratama" value="${this.pendingRegistration.name}" required style="padding:12px 16px;">
        </div>

        <div class="form-group">
          <label class="form-label">Nama Tim / Perusahaan Produksi</label>
          <input type="text" class="form-control" id="reg-company" placeholder="misal: Skylight Live Broadcast" value="${this.pendingRegistration.company}" style="padding:12px 16px;">
        </div>

        <div class="form-group">
          <label class="form-label">Alamat Email Aktif</label>
          <input type="email" class="form-control" id="reg-email" placeholder="nama@email.com" value="${this.pendingRegistration.email}" required style="padding:12px 16px;">
        </div>

        <div class="form-group">
          <label class="form-label">Kata Sandi Baru</label>
          <div style="position:relative;">
            <input type="password" class="form-control" id="reg-password" placeholder="Minimal 6 karakter" style="padding:12px 42px 12px 16px;" required>
            <span class="material-symbols-outlined" onclick="AuthView.togglePasswordVisibility('reg-password', this)" style="position:absolute; right:12px; top:50%; transform:translateY(-50%); font-size:19px; color:var(--text-muted); cursor:pointer;">
              visibility
            </span>
          </div>
        </div>

        <button type="submit" class="btn btn-primary btn-lg" style="width:100%; padding:13px; margin-top:10px; font-weight:700; border-radius:9px;" id="btn-reg-submit">
          <span class="material-symbols-outlined" style="font-size:17px;">outgoing_mail</span>
          Kirim Kode OTP Pendaftaran
        </button>
      </form>

      <div style="text-align:center; margin-top:22px; font-size:12.5px; color:var(--text-secondary);">
        Sudah memiliki akun? <a href="javascript:void(0)" onclick="AuthView.setMode('login')" style="color:var(--primary-amber); font-weight:600; text-decoration:none;">Masuk di sini</a>
      </div>
    `;
  },

  // 3. OTP VERIFICATION VIEW (Step 2)
  renderOtpView() {
    return `
      <div style="display:flex; flex-direction:column; align-items:center; text-align:center;">
        <div style="width:58px; height:58px; border-radius:50%; background:rgba(245, 158, 11, 0.15); border:1px solid var(--primary-amber); color:var(--primary-amber); display:flex; align-items:center; justify-content:center; margin-bottom:16px;">
          <span class="material-symbols-outlined" style="font-size:30px;">pin</span>
        </div>

        <h3 style="font-family:var(--font-display); font-size:19px; font-weight:700; color:var(--text-primary); margin-bottom:6px;">
          Masukkan 6-Digit Kode OTP
        </h3>
        <p style="font-size:12.5px; color:var(--text-secondary); margin-bottom:20px; line-height:1.6;">
          Kode verifikasi telah dikirim ke: <br><b style="color:var(--accent-cyan); font-family:var(--font-mono); font-size:13.5px;">${this.pendingRegistration.email}</b>
        </p>

        <form id="otp-form" onsubmit="AuthView.handleVerifyOtp(event)" style="width:100%;">
          <div class="form-group" style="margin-bottom:20px;">
            <input type="text" class="form-control" id="otp-input" 
                   maxlength="6" 
                   placeholder="••••••" 
                   style="font-family:var(--font-mono); font-size:28px; font-weight:800; text-align:center; letter-spacing:10px; padding:14px; border-color:var(--primary-amber); border-radius:10px;" 
                   required autofocus autocomplete="one-time-code">
          </div>

          <button type="submit" class="btn btn-primary btn-lg" style="width:100%; padding:13px; font-weight:700; margin-bottom:16px; border-radius:9px;" id="btn-otp-verify">
            <span class="material-symbols-outlined" style="font-size:17px;">verified_user</span>
            Verifikasi & Masuk Sekarang
          </button>
        </form>

        <div style="display:flex; justify-content:space-between; align-items:center; width:100%; margin-top:12px; font-size:12.5px;">
          <a href="javascript:void(0)" onclick="AuthView.setMode('register')" style="color:var(--text-muted); text-decoration:none;">
            &larr; Ganti Email
          </a>
          <div>
            ${this.resendCountdown > 0 ? `
              <span style="color:var(--text-muted); font-size:11.5px; font-family:var(--font-mono);">
                Kirim ulang (${this.resendCountdown}s)
              </span>
            ` : `
              <a href="javascript:void(0)" onclick="AuthView.handleResendOtp()" style="color:var(--accent-cyan); font-weight:600; text-decoration:none;">
                Kirim Ulang OTP
              </a>
            `}
          </div>
        </div>
      </div>
    `;
  },

  setMode(mode) {
    this.viewMode = mode;
    App.render();
  },

  togglePasswordVisibility(inputId, iconEl) {
    const input = document.getElementById(inputId);
    if (!input) return;
    if (input.type === 'password') {
      input.type = 'text';
      iconEl.innerText = 'visibility_off';
    } else {
      input.type = 'password';
      iconEl.innerText = 'visibility';
    }
  },

  // Step 1 Handler: Request OTP
  async handleRequestOtp(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-reg-submit');
    const name = document.getElementById('reg-name').value.trim();
    const company = document.getElementById('reg-company').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;

    if (!name || !email || !password) {
      Toast.show('Harap isi semua kolom wajib', 'danger');
      return;
    }

    this.pendingRegistration = { name, company, email, password };
    btn.disabled = true;
    btn.innerHTML = `<span class="material-symbols-outlined" style="animation:spin 1s infinite linear;">refresh</span> Mengirim Kode OTP...`;

    try {
      const res = await API.post('/api/auth/register-request-otp', {
        name,
        company,
        email,
        password
      });

      this.lastOtpSent = res.otp || '';
      Toast.show(`Kode OTP telah dikirim ke ${email}!`, 'success');
      
      // Start 60-second resend countdown
      this.startCountdown(60);

      this.setMode('otp');
    } catch (err) {
      btn.disabled = false;
      btn.innerHTML = `<span class="material-symbols-outlined">outgoing_mail</span> Kirim Kode OTP Pendaftaran`;
      Toast.show(err.message || 'Gagal mengirim kode OTP', 'danger');
    }
  },

  // Step 2 Handler: Verify OTP & Activate User
  async handleVerifyOtp(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-otp-verify');
    const otpInput = document.getElementById('otp-input');
    const otpCode = otpInput ? otpInput.value.trim() : '';

    if (!otpCode || otpCode.length !== 6) {
      Toast.show('Harap masukkan 6 digit kode OTP yang valid', 'danger');
      return;
    }

    btn.disabled = true;
    btn.innerHTML = `<span class="material-symbols-outlined" style="animation:spin 1s infinite linear;">refresh</span> Memvalidasi...`;

    try {
      const res = await API.post('/api/auth/register-verify-otp', {
        email: this.pendingRegistration.email,
        otpCode
      });

      if (res.token) {
        API.setToken(res.token);
        AppState.currentUser = res.user;
        Toast.show(`Selamat datang, ${res.user.name}! Akun kru Anda telah berhasil diverifikasi dan aktif.`, 'success');
        this.clearCountdown();
        App.navigate('dashboard');
      } else {
        throw new Error(res.error || 'Verifikasi gagal');
      }
    } catch (err) {
      btn.disabled = false;
      btn.innerHTML = `<span class="material-symbols-outlined">verified_user</span> Verifikasi & Masuk Sekarang`;
      Toast.show(err.message || 'Kode OTP salah atau kedaluwarsa', 'danger');
    }
  },

  // Resend OTP Handler
  async handleResendOtp() {
    try {
      const res = await API.post('/api/auth/resend-otp', {
        email: this.pendingRegistration.email
      });

      this.lastOtpSent = res.otp || '';
      this.startCountdown(60);
      Toast.show(`Kode OTP baru telah dikirimkan ke ${this.pendingRegistration.email}`, 'success');
      App.render();
    } catch (err) {
      Toast.show(err.message || 'Gagal mengirim ulang OTP', 'danger');
    }
  },

  startCountdown(seconds) {
    this.clearCountdown();
    this.resendCountdown = seconds;
    this.countdownInterval = setInterval(() => {
      this.resendCountdown--;
      if (this.resendCountdown <= 0) {
        this.clearCountdown();
      }
      // Re-render only if in OTP mode
      if (this.viewMode === 'otp') {
        App.render();
      }
    }, 1000);
  },

  clearCountdown() {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = null;
    }
    this.resendCountdown = 0;
  },

  // Login Handler
  async handleLogin(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-login-submit');
    btn.disabled = true;
    btn.innerHTML = `<span class="material-symbols-outlined" style="animation:spin 1s infinite linear;">refresh</span> Memverifikasi...`;

    try {
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;

      const res = await API.post('/api/auth/login', { email, password });
      API.setToken(res.token);
      AppState.currentUser = res.user;
      Toast.show(`Berhasil masuk sebagai ${res.user.name} (${res.user.role.toUpperCase()})`, 'success');
      App.navigate('dashboard');
    } catch (err) {
      btn.disabled = false;
      btn.innerHTML = 'Masuk ke Dashboard';
      Toast.show(err.message || 'Gagal melakukan otentikasi', 'danger');
    }
  },

  async handleGoogleSignIn() {
    const btn = document.getElementById('btn-google-auth');
    if (btn) {
      btn.innerHTML = `<span class="material-symbols-outlined" style="animation:spin 1s infinite linear; font-size:18px;">refresh</span> <span>Menghubungkan ke Google...</span>`;
      btn.style.opacity = '0.8';
      btn.disabled = true;
    }

    try {
      const res = await API.get('/api/auth/google/url');
      if (res && res.url) {
        // Always use proper OAuth redirect flow
        window.location.href = res.url;
        return;
      }
      throw new Error('Gagal mendapatkan URL Google OAuth dari server');
    } catch (err) {
      if (btn) {
        btn.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" xmlns="http://www.w3.org/2000/svg"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg><span>Masuk dengan Google</span>`;
        btn.style.opacity = '1';
        btn.disabled = false;
      }
      Toast.show('Google OAuth: ' + (err.message || 'Gagal terhubung'), 'danger');
    }
  }

};
