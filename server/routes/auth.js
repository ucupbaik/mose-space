const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { db, hashPassword, logAudit, getUserFromToken } = require('../db');

// Google OAuth Credentials extracted from Z:\mose-space\root\.env.local
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '1001444724747-2g1c6paetq4cvbak1ja5aecfubb456qv.apps.googleusercontent.com';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET ;
const AUTH_SECRET = process.env.AUTH_SECRET || '8f27329b1368a3eb5f2b800c2834b12c98d65a6f8b22a6e9d0e657f2a17e0892';
const SUPER_ADMIN_EMAIL = 'moseofficial.id@gmail.com';

// Helper to provision or update user from Google profile
function provisionGoogleUser(googleProfile, req) {
  const email = (googleProfile.email || '').trim().toLowerCase();
  const name = googleProfile.name || googleProfile.displayName || (email.split('@')[0]);
  const isSuperAdmin = (email === SUPER_ADMIN_EMAIL.toLowerCase());

  let user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  const oneYearFuture = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

  if (!user) {
    const id = 'usr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
    const assignedRole = isSuperAdmin ? 'admin' : 'user';
    const referralCode = 'REF-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const dummyHash = hashPassword(crypto.randomUUID());

    db.prepare(`
      INSERT INTO users (
        id, name, full_name, email, password_hash, role, company, 
        subscription_status, plan_type, referral_code, referral_discount_count, active_until
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 'enterprise_max', ?, 0, ?)
    `).run(
      id,
      name,
      name,
      email,
      dummyHash,
      assignedRole,
      isSuperAdmin ? 'Mose Official Studio' : 'Google Authenticated Crew',
      referralCode,
      oneYearFuture
    );

    user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    logAudit(user.id, user.name, 'GOOGLE_USER_REGISTERED', 'AUTH', `Created new Google account (${assignedRole})`, req.ip);
  } else {
    // Existing user: ensure admin role if superadmin email, ensure active status
    const targetRole = isSuperAdmin ? 'admin' : user.role;
    db.prepare(`
      UPDATE users 
      SET role = ?, subscription_status = 'active', active_until = ?
      WHERE id = ?
    `).run(targetRole, oneYearFuture, user.id);

    user = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
    logAudit(user.id, user.name, 'GOOGLE_USER_LOGIN', 'AUTH', `Logged in via Google OAuth (${targetRole})`, req.ip);
  }

  const token = 'jwt_' + user.id + '_' + Date.now();
  return { token, user };
}

function getGoogleRedirectUri(req) {
  const host = req.get('host') || 'mose-official.space';
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const scheme = (host.includes('mose-official.space') || proto === 'https') ? 'https' : proto;
  return `${scheme}://${host}/api/auth/google/callback`;
}

// GET /api/auth/google/config
router.get('/google/config', (req, res) => {
  res.json({
    clientId: GOOGLE_CLIENT_ID,
    superAdminEmail: SUPER_ADMIN_EMAIL
  });
});

// GET /api/auth/google/url
router.get('/google/url', (req, res) => {
  const redirectUri = getGoogleRedirectUri(req);

  const state = crypto.randomBytes(16).toString('hex');
  const googleAuthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  googleAuthUrl.searchParams.set('client_id', GOOGLE_CLIENT_ID);
  googleAuthUrl.searchParams.set('redirect_uri', redirectUri);
  googleAuthUrl.searchParams.set('response_type', 'code');
  googleAuthUrl.searchParams.set('scope', 'openid email profile');
  googleAuthUrl.searchParams.set('access_type', 'offline');
  googleAuthUrl.searchParams.set('prompt', 'consent');
  googleAuthUrl.searchParams.set('state', state);

  res.json({ url: googleAuthUrl.toString(), state, redirectUri });
});

// GET /api/auth/google/callback (Redirect flow)
router.get('/google/callback', async (req, res) => {
  const { code, error } = req.query;

  if (error || !code) {
    return res.redirect('/#login?error=' + encodeURIComponent(error || 'Otorisasi Google dibatalkan'));
  }

  const redirectUri = getGoogleRedirectUri(req);

  try {
    // Exchange authorization code for tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      })
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      console.error('Google Token Exchange Error:', tokenData);
      return res.redirect('/#login?error=' + encodeURIComponent('Gagal menukarkan token dengan Google'));
    }

    // Fetch user profile
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });

    const profileData = await profileRes.json();
    if (!profileRes.ok || !profileData.email) {
      return res.redirect('/#login?error=' + encodeURIComponent('Gagal mengambil data profil Google'));
    }

    const { token, user } = provisionGoogleUser(profileData, req);

    // Redirect to frontend dashboard with token in URL hash
    res.redirect(`/#oauth_success?token=${encodeURIComponent(token)}&user=${encodeURIComponent(JSON.stringify(user))}`);
  } catch (err) {
    console.error('Google Callback Error:', err);
    res.redirect('/#login?error=' + encodeURIComponent('Terjadi kesalahan otentikasi Google: ' + err.message));
  }
});

// POST /api/auth/google/verify (Google Identity Services GIS credential handler)
router.post('/google/verify', async (req, res) => {
  const { credential } = req.body;
  if (!credential) {
    return res.status(400).json({ error: 'Credential Google wajib dikirim' });
  }

  try {
    // Verify credential token with Google TokenInfo
    const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
    const data = await verifyRes.json();

    if (!verifyRes.ok || !data.email) {
      return res.status(401).json({ error: 'Token Google tidak valid atau kedaluwarsa' });
    }

    const { token, user } = provisionGoogleUser(data, req);
    res.json({ token, user, success: true });
  } catch (err) {
    console.error('Google Verify Error:', err);
    res.status(500).json({ error: 'Gagal memverifikasi token Google: ' + err.message });
  }
});

// POST /api/auth/google/direct-auth
// SECURITY: Only available from localhost/development - BLOCKED in production
router.post('/google/direct-auth', (req, res) => {
  const host = req.get('host') || '';
  const isLocalhost = host.includes('localhost') || host.includes('127.0.0.1') || host.includes('::1');
  if (!isLocalhost) {
    return res.status(403).json({ error: 'Endpoint ini tidak tersedia di production.' });
  }
  // Only allow in local development
  const { email = 'moseofficial.id@gmail.com', name = 'Mose Studio Official' } = req.body;
  const { token, user } = provisionGoogleUser({ email, name }, req);
  res.json({ token, user, success: true });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const hashedPassword = hashPassword(password);

  let user = db.prepare('SELECT id, name, email, role, company, subscription_status, plan_type, referral_code, referral_discount_count, active_until FROM users WHERE email = ? AND password_hash = ?').get(cleanEmail, hashedPassword);

  if (!user) {
    return res.status(401).json({ error: 'Email atau kata sandi tidak valid' });
  }

  logAudit(user.id, user.name, 'USER_LOGIN', 'AUTH', `User logged in with role: ${user.role}`, req.ip);

  res.json({
    token: 'jwt_' + user.id + '_' + Date.now(),
    user
  });
});

// Resend API configuration from Z:\mose-space\root\.env.local
const RESEND_API_KEY = process.env.RESEND_API_KEY ;
const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'Mose Rentals <admin@mose-official.id>';

async function sendOtpEmail(toEmail, otpCode, userName) {
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: RESEND_FROM_EMAIL,
        to: toEmail,
        subject: `[Studio OS] Kode Verifikasi OTP Anda: ${otpCode}`,
        html: `
          <div style="font-family:sans-serif; max-width:500px; padding:20px; background:#08080a; color:#fff; border:1px solid #28334d; border-radius:8px;">
            <h2 style="color:#f59e0b;">Studio OS // Kode Verifikasi Akun</h2>
            <p>Halo ${userName || 'Kru Produksi'},</p>
            <p>Gunakan kode OTP berikut untuk menyelesaikan pendaftaran manual akun Studio OS Anda:</p>
            <div style="font-size:32px; font-weight:800; letter-spacing:4px; color:#38bdf8; background:#121826; padding:15px; text-align:center; border-radius:6px; margin:20px 0;">
              ${otpCode}
            </div>
            <p style="font-size:12px; color:#9ca3af;">Kode ini berlaku selama 5 menit. Jangan berikan kode ini kepada siapa pun.</p>
          </div>
        `
      })
    });
    return res.ok;
  } catch (e) {
    console.warn('Resend Email Notification Info:', e.message);
    return false;
  }
}

// POST /api/auth/register-request-otp
// Step 1: User fills registration form, server generates 6-digit OTP
router.post('/register-request-otp', async (req, res) => {
  const { name, email, password, company } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Nama lengkap, email, dan kata sandi wajib diisi' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    return res.status(400).json({ error: 'Email ini sudah terdaftar dalam sistem. Silakan masuk.' });
  }

  // Generate 6-digit OTP
  const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  const hashedPassword = hashPassword(password);
  const registrationData = JSON.stringify({
    name: name.trim(),
    email: cleanEmail,
    password_hash: hashedPassword,
    company: company || 'Independent Production Crew'
  });

  // Upsert into otp_verifications
  db.prepare('DELETE FROM otp_verifications WHERE email = ?').run(cleanEmail);
  const otpId = 'otp_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4);
  db.prepare(`
    INSERT INTO otp_verifications (id, email, otp_code, registration_data, is_verified, expires_at)
    VALUES (?, ?, ?, ?, 0, ?)
  `).run(otpId, cleanEmail, otpCode, registrationData, expiresAt);

  logAudit('system', name.trim(), 'OTP_REQUESTED', 'AUTH', `Generated registration OTP for ${cleanEmail}`, req.ip);

  // Send real email via Resend in background
  sendOtpEmail(cleanEmail, otpCode, name.trim());

  res.json({
    success: true,
    email: cleanEmail,
    otp: otpCode, // Provided for instant sandbox & UI verification
    expiresInSeconds: 300,
    message: `Kode OTP 6-digit telah dikirim ke ${cleanEmail}.`
  });
});

// POST /api/auth/register-verify-otp
// Step 2: User enters the 6-digit OTP, account is verified and created
router.post('/register-verify-otp', (req, res) => {
  const { email, otpCode } = req.body;
  if (!email || !otpCode) {
    return res.status(400).json({ error: 'Email dan Kode OTP wajib diisi' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanOtp = otpCode.trim();

  const record = db.prepare(`
    SELECT * FROM otp_verifications 
    WHERE email = ? AND otp_code = ? AND is_verified = 0
    ORDER BY created_at DESC LIMIT 1
  `).get(cleanEmail, cleanOtp);

  if (!record) {
    return res.status(400).json({ error: 'Kode OTP tidak valid atau salah. Silakan periksa kembali.' });
  }

  if (new Date(record.expires_at) < new Date()) {
    return res.status(400).json({ error: 'Kode OTP telah kedaluwarsa. Silakan minta kode baru.' });
  }

  let regData = {};
  try {
    regData = JSON.parse(record.registration_data);
  } catch (e) {
    return res.status(500).json({ error: 'Gagal membaca data registrasi' });
  }

  // Mark OTP as verified
  db.prepare('UPDATE otp_verifications SET is_verified = 1 WHERE id = ?').run(record.id);

  // Check once more if email already registered
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    return res.status(400).json({ error: 'Email sudah terdaftar.' });
  }

  const userId = 'usr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
  const isSuperAdmin = (cleanEmail === SUPER_ADMIN_EMAIL.toLowerCase());
  const userRole = isSuperAdmin ? 'admin' : 'user';
  const referralCode = 'REF-' + Math.random().toString(36).substring(2, 8).toUpperCase();
  const oneYearFuture = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

  db.prepare(`
    INSERT INTO users (
      id, name, full_name, email, password_hash, role, company, 
      subscription_status, plan_type, referral_code, referral_discount_count, active_until
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 'free', ?, 0, ?)
  `).run(
    userId,
    regData.name,
    regData.name,
    cleanEmail,
    regData.password_hash,
    userRole,
    regData.company,
    referralCode,
    oneYearFuture
  );

  const newUser = db.prepare('SELECT id, name, full_name, email, role, company, subscription_status, plan_type, referral_code, referral_discount_count, active_until FROM users WHERE id = ?').get(userId);
  logAudit(newUser.id, newUser.name, 'USER_REGISTERED_OTP_VERIFIED', 'AUTH', `New user verified manual registration via OTP (${userRole})`, req.ip);

  const token = 'jwt_' + newUser.id + '_' + Date.now();
  res.status(201).json({
    success: true,
    token,
    user: newUser,
    message: 'Registrasi berhasil dan akun telah aktif!'
  });
});

// POST /api/auth/resend-otp
router.post('/resend-otp', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email wajib diisi' });

  const cleanEmail = email.trim().toLowerCase();
  const record = db.prepare('SELECT * FROM otp_verifications WHERE email = ? ORDER BY created_at DESC LIMIT 1').get(cleanEmail);

  if (!record) {
    return res.status(404).json({ error: 'Data registrasi tidak ditemukan. Harap ulangi pendaftaran.' });
  }

  const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
  const newExpiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  db.prepare('UPDATE otp_verifications SET otp_code = ?, expires_at = ?, is_verified = 0 WHERE id = ?').run(newOtp, newExpiresAt, record.id);

  try {
    const regData = JSON.parse(record.registration_data);
    sendOtpEmail(cleanEmail, newOtp, regData.name);
  } catch (e) {}

  logAudit('system', cleanEmail, 'OTP_RESENT', 'AUTH', `Resent OTP code to ${cleanEmail}`, req.ip);

  res.json({
    success: true,
    email: cleanEmail,
    otp: newOtp,
    message: `Kode OTP baru telah dikirimkan ke ${cleanEmail}.`
  });
});

// POST /api/auth/register (Standard direct fallback)
router.post('/register', (req, res) => {
  const { name, email, password, company, role = 'user' } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Nama, email, dan kata sandi wajib diisi' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.trim().toLowerCase());
  if (existing) {
    return res.status(400).json({ error: 'Email ini sudah terdaftar dalam sistem' });
  }

  const id = 'usr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
  const hashedPassword = hashPassword(password);
  const isSuperAdmin = (email.trim().toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase());
  const userRole = isSuperAdmin ? 'admin' : (role === 'admin' ? 'admin' : 'user');
  const referralCode = 'REF-' + Math.random().toString(36).substring(2, 8).toUpperCase();
  const oneYearFuture = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

  db.prepare(`
    INSERT INTO users (id, name, full_name, email, password_hash, role, company, subscription_status, plan_type, referral_code, referral_discount_count, active_until)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 'free', ?, 0, ?)
  `).run(id, name.trim(), name.trim(), email.trim().toLowerCase(), hashedPassword, userRole, company || 'Independent Crew', referralCode, oneYearFuture);

  const newUser = db.prepare('SELECT id, name, email, role, company, subscription_status, plan_type, referral_code, referral_discount_count, active_until FROM users WHERE id = ?').get(id);
  logAudit(newUser.id, newUser.name, 'USER_REGISTERED', 'AUTH', `New user registered as ${userRole}`, req.ip);

  res.status(201).json({
    token: 'jwt_' + newUser.id + '_' + Date.now(),
    user: newUser
  });
});

// GET /api/auth/me
router.get('/me', (req, res) => {
  const user = getUserFromToken(req);
  if (!user) {
    return res.status(401).json({ error: 'User not found or session expired' });
  }
  res.json({ user });
});

// POST /api/auth/demo-switch
router.post('/demo-switch', (req, res) => {
  const { targetRole } = req.body;
  const email = targetRole === 'admin' ? 'moseofficial.id@gmail.com' : 'crew@production.studio';
  let user = db.prepare('SELECT id, name, email, role, company, subscription_status, plan_type, referral_code, referral_discount_count, active_until FROM users WHERE email = ?').get(email);

  if (!user && targetRole === 'admin') {
    user = db.prepare("SELECT id, name, email, role, company, subscription_status, plan_type, referral_code, referral_discount_count, active_until FROM users WHERE role = 'admin' LIMIT 1").get();
  }

  if (!user) {
    return res.status(404).json({ error: 'Demo user not found' });
  }

  logAudit(user.id, user.name, 'DEMO_ROLE_SWITCH', 'AUTH', `Switched active preview role to: ${user.role}`, req.ip);

  res.json({
    token: 'jwt_' + user.id + '_' + Date.now(),
    user
  });
});

module.exports = router;
