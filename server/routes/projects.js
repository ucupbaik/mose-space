const express = require('express');
const router = express.Router();
const { db, logAudit, getUserFromToken } = require('../db');

// GET /api/projects - List projects
router.get('/', (req, res) => {
  const user = getUserFromToken(req);
  let projects;

  if (user && user.role === 'admin') {
    // Admin sees all projects, ordered by important flag first
    projects = db.prepare(`
      SELECT p.*, u.name as creator_name 
      FROM projects p 
      LEFT JOIN users u ON p.created_by = u.id 
      ORDER BY p.is_important DESC, p.updated_at DESC
    `).all();
  } else {
    // User sees all active & important public projects
    projects = db.prepare(`
      SELECT p.*, u.name as creator_name 
      FROM projects p 
      LEFT JOIN users u ON p.created_by = u.id 
      ORDER BY p.is_important DESC, p.updated_at DESC
    `).all();
  }

  // Parse summary data
  const formatted = projects.map(p => {
    let parsedData = {};
    try { parsedData = JSON.parse(p.data || '{}'); } catch(e){}
    return {
      ...p,
      is_important: Boolean(p.is_important),
      camera_count: parsedData.camplot?.cameras?.length || 0,
      session_count: parsedData.rundown?.sessions?.length || 0,
      active_timer: parsedData.stagetimer?.activeSession || 'Idle'
    };
  });

  res.json({ projects: formatted });
});

// GET /api/projects/:id - Get project with full modules configuration
router.get('/:id', (req, res) => {
  const { id } = req.params;
  const project = db.prepare(`
    SELECT p.*, u.name as creator_name 
    FROM projects p 
    LEFT JOIN users u ON p.created_by = u.id 
    WHERE p.id = ?
  `).get(id);

  if (!project) {
    return res.status(404).json({ error: 'Proyek tidak ditemukan' });
  }

  let data = {};
  try {
    data = JSON.parse(project.data || '{}');
  } catch(e) {
    data = {};
  }

  res.json({
    project: {
      ...project,
      is_important: Boolean(project.is_important),
      data
    }
  });
});

// POST /api/projects - Create project
router.post('/', (req, res) => {
  let user = getUserFromToken(req);
  if (!user) {
    user = { id: 'usr_guest', name: 'Guest Producer', role: 'user' };
  }

  const { title, client_name, venue, is_important = 0, status = 'planning', data = {} } = req.body;
  if (!title) return res.status(400).json({ error: 'Judul proyek wajib diisi' });

  // Only admin can set is_important
  const finalImportant = (user.role === 'admin' && is_important) ? 1 : 0;
  const id = 'proj_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);

  db.prepare(`
    INSERT INTO projects (id, title, client_name, venue, is_important, status, data, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, title.trim(), client_name || '', venue || '', finalImportant, status, JSON.stringify(data), user.id);

  logAudit(user.id, user.name, 'CREATE_PROJECT', 'PROJECTS', `Created project: ${title}`);
  res.status(201).json({ success: true, id, message: 'Proyek berhasil dibuat' });
});

// PUT /api/projects/:id - Update project configuration or sub-module data
router.put('/:id', (req, res) => {
  const user = getUserFromToken(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { id } = req.params;
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Proyek tidak ditemukan' });

  const { title, client_name, venue, status, data, is_important } = req.body;

  let finalImportant = existing.is_important;
  if (user.role === 'admin' && typeof is_important !== 'undefined') {
    finalImportant = is_important ? 1 : 0;
  }

  db.prepare(`
    UPDATE projects 
    SET title = COALESCE(?, title),
        client_name = COALESCE(?, client_name),
        venue = COALESCE(?, venue),
        status = COALESCE(?, status),
        is_important = ?,
        data = COALESCE(?, data),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    title, 
    client_name, 
    venue, 
    status, 
    finalImportant, 
    data ? (typeof data === 'string' ? data : JSON.stringify(data)) : null, 
    id
  );

  logAudit(user.id, user.name, 'UPDATE_PROJECT', 'PROJECTS', `Updated project ${id}`);
  res.json({ success: true, message: 'Proyek berhasil diperbarui' });
});

// PUT /api/projects/:id/important - Admin toggle important
router.put('/:id/important', (req, res) => {
  const user = getUserFromToken(req);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Hanya Admin yang dapat mengubah status Proyek Penting' });
  }

  const { id } = req.params;
  const { is_important } = req.body;
  const val = is_important ? 1 : 0;

  db.prepare('UPDATE projects SET is_important = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(val, id);
  logAudit(user.id, user.name, 'TOGGLE_IMPORTANT_PROJECT', 'PROJECTS', `Set is_important=${val} on project ${id}`);

  res.json({ success: true, is_important: Boolean(val) });
});

// DELETE /api/projects/:id - Delete project
router.delete('/:id', (req, res) => {
  const user = getUserFromToken(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { id } = req.params;
  const existing = db.prepare('SELECT title, created_by FROM projects WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Proyek tidak ditemukan' });

  if (user.role !== 'admin' && existing.created_by !== user.id) {
    return res.status(403).json({ error: 'Anda tidak memiliki hak untuk menghapus proyek ini' });
  }

  db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  logAudit(user.id, user.name, 'DELETE_PROJECT', 'PROJECTS', `Deleted project: ${existing.title}`);

  res.json({ success: true, message: 'Proyek berhasil dihapus' });
});

module.exports = router;
