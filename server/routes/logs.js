const express = require('express');
const router = express.Router();
const { db, logAudit, getUserFromToken } = require('../db');

function requireAdmin(req, res, next) {
  const user = getUserFromToken(req);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Akses ditolak: Hanya Administrator yang dapat melihat Audit Log' });
  }

  req.adminUser = user;
  next();
}

// GET /api/logs - Get recent audit logs
router.get('/', requireAdmin, (req, res) => {
  const { limit = 100 } = req.query;
  const logs = db.prepare(`
    SELECT * FROM audit_logs 
    ORDER BY created_at DESC 
    LIMIT ?
  `).all(Number(limit));

  res.json({ logs });
});

// POST /api/logs - Log a telemetry/system action
router.post('/', (req, res) => {
  const user = getUserFromToken(req);
  if (user) {
    userId = user.id;
    userName = user.full_name || user.name;
  }

  const { action, module: mod, details } = req.body;
  if (!action || !mod) {
    return res.status(400).json({ error: 'Action and module are required' });
  }

  logAudit(userId, userName, action, mod, details, req.ip);
  res.json({ success: true });
});

module.exports = router;
