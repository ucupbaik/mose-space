const express = require('express');
const router = express.Router();
const { db, logAudit, getUserFromToken } = require('../db');

// Middleware to ensure user is Super Admin
function requireAdmin(req, res, next) {
  const user = getUserFromToken(req);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({
      error: 'Akses ditolak: Operasi ini membutuhkan hak akses Super Administrator.'
    });
  }
  req.adminUser = user;
  next();
}

// ─── 1. PUBLIC: GET ALL MODULES STATUS ─────────────────────────────────────────
// Accessible by all users, guests, and frontend router guards
router.get('/modules-status', (req, res) => {
  try {
    const modules = db.prepare(`
      SELECT id, name, is_active, status_type, message, updated_by, updated_at
      FROM module_status
      ORDER BY name ASC
    `).all();

    const modulesMap = {};
    modules.forEach(m => {
      modulesMap[m.id] = {
        id: m.id,
        name: m.name,
        isActive: m.is_active === 1,
        statusType: m.status_type || 'maintenance',
        message: m.message,
        updatedBy: m.updated_by,
        updatedAt: m.updated_at
      };
    });

    res.json({
      ok: true,
      modules,
      modulesMap,
      allActive: modules.every(m => m.is_active === 1),
      maintenanceCount: modules.filter(m => m.is_active === 0).length
    });
  } catch (err) {
    console.error('[SystemModules] Error fetching status:', err.message);
    res.status(500).json({ error: 'Gagal mengambil data status modul.' });
  }
});

// ─── 2. ADMIN ONLY: TOGGLE SINGLE MODULE STATUS ──────────────────────────────
router.post('/admin/modules-status/toggle', requireAdmin, (req, res) => {
  try {
    const { moduleId, isActive, statusType, message } = req.body;
    if (!moduleId) {
      return res.status(400).json({ error: 'Parameter moduleId wajib disertakan.' });
    }

    const existing = db.prepare('SELECT * FROM module_status WHERE id = ?').get(moduleId);
    if (!existing) {
      return res.status(404).json({ error: `Modul dengan ID "${moduleId}" tidak ditemukan.` });
    }

    const newActive = typeof isActive !== 'undefined' ? (isActive ? 1 : 0) : (existing.is_active === 1 ? 0 : 1);
    const newStatusType = statusType || existing.status_type || 'maintenance';
    const newMessage = (message && message.trim()) ? message.trim() : existing.message;
    const adminName = req.adminUser.name || 'Super Admin';

    db.prepare(`
      UPDATE module_status
      SET is_active = ?, status_type = ?, message = ?, updated_by = ?, updated_at = datetime('now','localtime')
      WHERE id = ?
    `).run(newActive, newStatusType, newMessage, adminName, moduleId);

    logAudit(
      req.adminUser.id,
      adminName,
      newActive === 1 ? 'MODULE_ENABLED' : 'MODULE_DISABLED',
      'SYSTEM_CONTROL',
      `Modul "${existing.name}" diubah status menjadi ${newActive === 1 ? 'AKTIF' : 'NONAKTIF / ' + newStatusType.toUpperCase()}. Pesan: "${newMessage}"`
    );

    const updatedModules = db.prepare('SELECT * FROM module_status ORDER BY name ASC').all();
    res.json({
      ok: true,
      message: `Status modul "${existing.name}" berhasil diubah menjadi ${newActive === 1 ? 'AKTIF' : 'NONAKTIF'}.`,
      moduleId,
      isActive: newActive === 1,
      statusType: newStatusType,
      notificationMessage: newMessage,
      modules: updatedModules
    });
  } catch (err) {
    console.error('[SystemModules] Error toggling status:', err.message);
    res.status(500).json({ error: 'Gagal mengubah status modul.' });
  }
});

// ─── 3. ADMIN ONLY: TOGGLE ALL MODULES (EMERGENCY / MAINTENANCE MODE) ─────────
router.post('/admin/modules-status/toggle-all', requireAdmin, (req, res) => {
  try {
    const { isActive, statusType, message } = req.body;
    const newActive = isActive ? 1 : 0;
    const newStatusType = statusType || 'maintenance';
    const newMessage = (message && message.trim()) 
      ? message.trim() 
      : 'Sistem sedang dalam proses pemeliharaan menyeluruh oleh Administrator.';
    const adminName = req.adminUser.name || 'Super Admin';

    db.prepare(`
      UPDATE module_status
      SET is_active = ?, status_type = ?, message = ?, updated_by = ?, updated_at = datetime('now','localtime')
    `).run(newActive, newStatusType, newMessage, adminName);

    logAudit(
      req.adminUser.id,
      adminName,
      newActive === 1 ? 'ALL_MODULES_ENABLED' : 'ALL_MODULES_DISABLED',
      'SYSTEM_CONTROL',
      `Seluruh modul diubah status menjadi ${newActive === 1 ? 'AKTIF' : 'NONAKTIF / ' + newStatusType.toUpperCase()}`
    );

    const updatedModules = db.prepare('SELECT * FROM module_status ORDER BY name ASC').all();
    res.json({
      ok: true,
      message: `Seluruh modul berhasil diubah status menjadi ${newActive === 1 ? 'AKTIF' : 'NONAKTIF'}.`,
      allActive: newActive === 1,
      modules: updatedModules
    });
  } catch (err) {
    console.error('[SystemModules] Error toggling all:', err.message);
    res.status(500).json({ error: 'Gagal mengubah status seluruh modul.' });
  }
});

module.exports = router;
