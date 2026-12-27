const express = require('express');
const router = express.Router();
const { db, logAudit, getUserFromToken } = require('../db');

// Middleware to verify admin role
function requireAdmin(req, res, next) {
  const user = getUserFromToken(req);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Akses ditolak: Hanya Administrator yang dapat mengakses menu ini' });
  }

  req.adminUser = user;
  next();
}

// GET /api/users - List all users (Admin only)
router.get('/', requireAdmin, (req, res) => {
  const users = db.prepare(`
    SELECT id, name, email, role, company, subscription_status, plan_type, created_at
    FROM users
    ORDER BY created_at DESC
  `).all();
  res.json({ users });
});

// PUT /api/users/:id/role - Update user role (Admin only)
router.put('/:id/role', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { role } = req.body;
  if (!['admin', 'user'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }

  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
  logAudit(req.adminUser.id, req.adminUser.name, 'UPDATE_USER_ROLE', 'USERS', `Changed role of user ${id} to ${role}`);
  res.json({ success: true, message: `Role berhasil diperbarui menjadi ${role}` });
});

// PUT /api/users/:id/subscription - Update subscription status (Admin only)
router.put('/:id/subscription', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { subscription_status, plan_type } = req.body;

  db.prepare(`
    UPDATE users 
    SET subscription_status = COALESCE(?, subscription_status),
        plan_type = COALESCE(?, plan_type)
    WHERE id = ?
  `).run(subscription_status, plan_type, id);

  logAudit(req.adminUser.id, req.adminUser.name, 'UPDATE_SUBSCRIPTION', 'USERS', `Updated subscription for user ${id}`);
  res.json({ success: true, message: 'Status langganan berhasil diperbarui' });
});

// POST /api/users - Create new user (Admin only)
router.post('/', requireAdmin, (req, res) => {
  const { name, email, password, role = 'user', company = '', plan_type = 'free' } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: 'Nama dan Email wajib diisi' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    return res.status(400).json({ error: 'Email sudah terdaftar dalam sistem' });
  }

  const { hashPassword } = require('../db');
  const pwd = password ? password.trim() : 'StudioPass123!';
  const password_hash = hashPassword(pwd);
  const id = 'usr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
  const oneYearFuture = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

  db.prepare(`
    INSERT INTO users (
      id, name, full_name, email, password_hash, role, company, 
      subscription_status, plan_type, active_until
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
  `).run(id, name, name, cleanEmail, password_hash, role, company, plan_type, oneYearFuture);

  logAudit(req.adminUser.id, req.adminUser.name, 'CREATE_USER', 'USERS', `Created user ${name} (${cleanEmail}) as ${role}`);
  res.json({ success: true, message: `Akun ${name} berhasil dibuat`, user: { id, name, email: cleanEmail, role, company, plan_type } });
});

// PUT /api/users/:id/password - Reset user password (Admin only)
router.put('/:id/password', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { password } = req.body;
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Password minimal 6 karakter' });
  }
  const { hashPassword } = require('../db');
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(password), id);
  logAudit(req.adminUser.id, req.adminUser.name, 'RESET_PASSWORD', 'USERS', `Reset password for user ${id}`);
  res.json({ success: true, message: 'Password pengguna berhasil diperbarui' });
});

// DELETE /api/users/:id - Delete a user (Admin only)
router.delete('/:id', requireAdmin, (req, res) => {
  const { id } = req.params;

  if (id === req.adminUser.id || id === 'usr_admin_01') {
    return res.status(400).json({ error: 'Tidak dapat menghapus akun Administrator Utama' });
  }

  const target = db.prepare('SELECT name, email FROM users WHERE id = ?').get(id);
  if (!target) {
    return res.status(404).json({ error: 'Pengguna tidak ditemukan' });
  }

  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  logAudit(req.adminUser.id, req.adminUser.name, 'DELETE_USER', 'USERS', `Deleted user ${target.name} (${target.email})`);
  res.json({ success: true, message: `Pengguna ${target.name} telah berhasil dihapus` });
});

module.exports = router;
