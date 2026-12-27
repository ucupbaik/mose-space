const express = require('express');
const router = express.Router();
const { db, logAudit, getUserFromToken } = require('../db');

function genId(prefix) {
  return prefix + '_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
}
function nowStr() {
  return new Date().toISOString().replace('T', ' ').substr(0, 19);
}
function getUser(req) {
  return getUserFromToken(req) || { id: 'guest', name: 'Studio Crew', role: 'user' };
}
function formatCueTime(totalSec) {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return h + ':' + String(m).padStart(2,'0') + ':' + String(s).padStart(2,'0');
  return m + ':' + String(s).padStart(2,'0');
}
function rowToProject(r) {
  if (!r) return null;
  return {
    id: r.id, title: r.title, client: r.client||'', venue: r.venue||'',
    date: r.date||'', startTime: r.start_time||'09:00', category: r.category||'',
    status: r.status||'planning', description: r.description||'',
    totalBudgetCap: Number(r.total_budget_cap) || 200000000,
    shareToken: r.share_token||'', accessMode: r.access_mode||'public',
    accessPassword: r.access_password||'', linkedRoomId: r.linked_room_id||'',
    templateVersion: r.template_version||1, createdBy: r.created_by||'guest',
    createdAt: r.created_at, updatedAt: r.updated_at
  };
}
function rowToItem(r) {
  if (!r) return null;
  return {
    id: r.id, rundownId: r.rundown_id, seq: r.seq, type: r.type||'session',
    title: r.title||'', pic: r.pic||'', durationMin: r.duration_min||0,
    startTimeOverride: r.start_time_override||'', screenContent: r.screen_content||'',
    preparation: r.preparation||'', notes: r.notes||'', status: r.status||'UPCOMING',
    stageCueRef: r.stage_cue_ref||'', createdAt: r.created_at
  };
}
function rowToBudget(r) {
  if (!r) return null;
  return {
    id: r.id, rundown_id: r.rundown_id,
    category: r.category || 'Lainnya',
    item_name: r.item_name || '',
    vendor: r.vendor || '',
    qty: Number(r.qty) || 1,
    unit: r.unit || 'Unit',
    unit_price: Number(r.unit_price) || 0,
    publish_rate: Number(r.publish_rate) || 0,
    nego_rate: Number(r.nego_rate) || 0,
    tax_type: r.tax_type || 'none',
    tax_amount: Number(r.tax_amount) || 0,
    final_total: Number(r.final_total) || 0,
    payment_status: r.payment_status || 'draft',
    dp_amount: Number(r.dp_amount) || 0,
    attachment_name: r.attachment_name || '',
    notes: r.notes || '',
    created_at: r.created_at
  };
}

// Broadcast inject from server.js
let _broadcast = null;
router.setBroadcast = function(fn) { _broadcast = fn; };
function broadcast(data) { if (typeof _broadcast === 'function') _broadcast(data); }

// ─── LIST ─────────────────────────────────────────────────────────────────────
router.get('/', (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT r.*, COUNT(i.id) AS item_count
      FROM rundowns r
      LEFT JOIN rundown_items i ON i.rundown_id = r.id
      GROUP BY r.id ORDER BY r.created_at DESC
    `).all();
    res.json({ ok: true, rundowns: rows.map(r => ({ ...rowToProject(r), itemCount: r.item_count||0 })) });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ─── CREATE ───────────────────────────────────────────────────────────────────
router.post('/', (req, res) => {
  try {
    const user = getUser(req);
    const { title, client, venue, date, startTime, category, status, description } = req.body;
    if (!title) return res.status(400).json({ ok: false, error: 'title required' });
    const id = genId('RD');
    const shareToken = Buffer.from(id).toString('base64').replace(/[^a-zA-Z0-9]/g,'').substr(0,12);
    db.prepare(`INSERT INTO rundowns (id, title, client, venue, date, start_time, category, status,
      description, share_token, created_by, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, title, client||'', venue||'', date||'', startTime||'09:00',
      category||'Corporate Summit', status||'planning', description||'',
      shareToken, user.id, nowStr(), nowStr());
    logAudit(user.id, user.name, 'RUNDOWN_CREATED', 'RUNDOWN', 'Created: ' + title);
    res.json({ ok: true, rundown: rowToProject(db.prepare('SELECT * FROM rundowns WHERE id=?').get(id)) });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ─── GET ONE ──────────────────────────────────────────────────────────────────
router.get('/:id', (req, res) => {
  try {
    const r = db.prepare('SELECT * FROM rundowns WHERE id=?').get(req.params.id);
    if (!r) return res.status(404).json({ ok: false, error: 'Not found' });
    const items = db.prepare('SELECT * FROM rundown_items WHERE rundown_id=? ORDER BY seq ASC').all(req.params.id);
    const collabs = db.prepare('SELECT * FROM rundown_collaborators WHERE rundown_id=?').all(req.params.id);
    const budgets = db.prepare('SELECT * FROM rundown_budgets WHERE rundown_id=? ORDER BY created_at ASC').all(req.params.id);
    const mappedItems = items.map(rowToItem);
    const mappedBudgets = budgets.map(rowToBudget);
    res.json({ ok: true,
      rundown: {
        ...rowToProject(r),
        sessions: mappedItems,
        cues: mappedItems,
        budgets: mappedBudgets,
        collaborators: collabs.map(c => ({ id: c.id, name: c.name, email: c.email, role: c.role }))
      },
      sessions: mappedItems,
      cues: mappedItems,
      budgets: mappedBudgets
    });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ─── UPDATE ───────────────────────────────────────────────────────────────────
router.put('/:id', (req, res) => {
  try {
    const user = getUser(req);
    if (!db.prepare('SELECT id FROM rundowns WHERE id=?').get(req.params.id)) return res.status(404).json({ ok: false, error: 'Not found' });
    const colMap = {
      startTime: 'start_time', accessMode: 'access_mode', accessPassword: 'access_password',
      linkedRoomId: 'linked_room_id', title:'title', client:'client', venue:'venue',
      date:'date', category:'category', status:'status', description:'description'
    };
    const updates = { updated_at: nowStr() };
    for (const [k, v] of Object.entries(req.body)) {
      const col = colMap[k];
      if (col) updates[col] = v;
    }
    const setClauses = Object.keys(updates).map(k => k + ' = ?').join(', ');
    db.prepare('UPDATE rundowns SET ' + setClauses + ' WHERE id=?').run(...Object.values(updates), req.params.id);
    if (req.body.linkedRoomId !== undefined) broadcast({ type: 'RUNDOWN_ROOM_LINKED', rundownId: req.params.id, roomId: req.body.linkedRoomId });
    const updated = db.prepare('SELECT * FROM rundowns WHERE id=?').get(req.params.id);
    logAudit(user.id, user.name, 'RUNDOWN_UPDATED', 'RUNDOWN', 'Updated: ' + updated.title);
    res.json({ ok: true, rundown: rowToProject(updated) });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ─── DELETE ───────────────────────────────────────────────────────────────────
router.delete('/:id', (req, res) => {
  try {
    const user = getUser(req);
    const r = db.prepare('SELECT * FROM rundowns WHERE id=?').get(req.params.id);
    if (!r) return res.status(404).json({ ok: false, error: 'Not found' });
    db.prepare('DELETE FROM rundown_items WHERE rundown_id=?').run(req.params.id);
    db.prepare('DELETE FROM rundown_collaborators WHERE rundown_id=?').run(req.params.id);
    db.prepare('DELETE FROM rundowns WHERE id=?').run(req.params.id);
    logAudit(user.id, user.name, 'RUNDOWN_DELETED', 'RUNDOWN', 'Deleted: ' + r.title);
    res.json({ ok: true });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ─── ITEMS: GET ───────────────────────────────────────────────────────────────
router.get('/:id/items', (req, res) => {
  try {
    const items = db.prepare('SELECT * FROM rundown_items WHERE rundown_id=? ORDER BY seq ASC').all(req.params.id);
    res.json({ ok: true, items: items.map(rowToItem) });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ─── ITEMS: ADD ───────────────────────────────────────────────────────────────
router.post('/:id/items', (req, res) => {
  try {
    const ms = db.prepare('SELECT MAX(seq) as m FROM rundown_items WHERE rundown_id=?').get(req.params.id);
    const seq = (ms.m||0) + 1;
    const { type, title, pic, durationMin, startTimeOverride, screenContent, preparation, notes } = req.body;
    const id = genId('RI');
    db.prepare(`INSERT INTO rundown_items (id, rundown_id, seq, type, title, pic, duration_min,
      start_time_override, screen_content, preparation, notes, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'UPCOMING', ?)`
    ).run(id, req.params.id, seq, type||'session', title||'', pic||'',
      durationMin||30, startTimeOverride||'', screenContent||'', preparation||'', notes||'', nowStr());
    broadcast({ type: 'RUNDOWN_UPDATED', rundownId: req.params.id, action: 'item_added' });
    res.json({ ok: true, item: rowToItem(db.prepare('SELECT * FROM rundown_items WHERE id=?').get(id)) });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ─── ITEMS: UPDATE ────────────────────────────────────────────────────────────
router.put('/:id/items/:itemId', (req, res) => {
  try {
    const item = db.prepare('SELECT * FROM rundown_items WHERE id=? AND rundown_id=?').get(req.params.itemId, req.params.id);
    if (!item) return res.status(404).json({ ok: false, error: 'Item not found' });
    const colMap = {
      type:'type', title:'title', pic:'pic', status:'status', seq:'seq',
      durationMin:'duration_min', startTimeOverride:'start_time_override',
      screenContent:'screen_content', preparation:'preparation',
      notes:'notes', stageCueRef:'stage_cue_ref'
    };
    const updates = {};
    for (const [k, v] of Object.entries(req.body)) { const c = colMap[k]; if (c) updates[c] = v; }
    if (!Object.keys(updates).length) return res.json({ ok: true, item: rowToItem(item) });
    db.prepare('UPDATE rundown_items SET ' + Object.keys(updates).map(k=>k+'=?').join(', ') + ' WHERE id=?').run(...Object.values(updates), req.params.itemId);
    broadcast({ type: 'RUNDOWN_UPDATED', rundownId: req.params.id, action: 'item_updated' });
    res.json({ ok: true, item: rowToItem(db.prepare('SELECT * FROM rundown_items WHERE id=?').get(req.params.itemId)) });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ─── ITEMS: DELETE ────────────────────────────────────────────────────────────
router.delete('/:id/items/:itemId', (req, res) => {
  try {
    db.prepare('DELETE FROM rundown_items WHERE id=? AND rundown_id=?').run(req.params.itemId, req.params.id);
    broadcast({ type: 'RUNDOWN_UPDATED', rundownId: req.params.id, action: 'item_deleted' });
    res.json({ ok: true });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ─── ITEMS: REORDER ───────────────────────────────────────────────────────────
router.put('/:id/reorder', (req, res) => {
  try {
    const { order } = req.body;
    if (!Array.isArray(order)) return res.status(400).json({ ok: false, error: 'order[] required' });
    const stmt = db.prepare('UPDATE rundown_items SET seq=? WHERE id=? AND rundown_id=?');
    db.transaction(() => { order.forEach(({ id, seq }) => stmt.run(seq, id, req.params.id)); })();
    broadcast({ type: 'RUNDOWN_UPDATED', rundownId: req.params.id, action: 'reordered' });
    res.json({ ok: true });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ─── ITEMS / CUES: BATCH SYNC ────────────────────────────────────────────────
const handleBatchCues = (req, res) => {
  try {
    const items = req.body.cues || req.body.items;
    if (!Array.isArray(items)) return res.status(400).json({ ok: false, error: 'cues or items array required' });
    db.transaction(() => {
      db.prepare('DELETE FROM rundown_items WHERE rundown_id=?').run(req.params.id);
      const ins = db.prepare(`INSERT INTO rundown_items (id, rundown_id, seq, type, title, pic, duration_min,
        start_time_override, screen_content, preparation, notes, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      items.forEach((it, idx) => {
        const id = it.id && String(it.id).startsWith('RI_') ? it.id : genId('RI');
        ins.run(id, req.params.id, idx + 1, it.category||it.type||'session', it.title||'', it.pic||'',
          parseInt(it.duration)||it.durationMin||20, it.start_time||it.startTimeOverride||'',
          it.tech_cues||it.screenContent||'', it.stage_cues||it.preparation||'',
          it.contingency_plan||it.notes||'', it.status ? (it.status === 'now' ? 'LIVE' : (it.status === 'done' ? 'DONE' : 'UPCOMING')) : 'UPCOMING',
          nowStr());
      });
    })();
    broadcast({ type: 'RUNDOWN_UPDATED', rundownId: req.params.id, action: 'batch_synced' });
    const fresh = db.prepare('SELECT * FROM rundown_items WHERE rundown_id=? ORDER BY seq ASC').all(req.params.id);
    res.json({ ok: true, cues: fresh.map(rowToItem), items: fresh.map(rowToItem) });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
};

router.put('/:id/items-batch', handleBatchCues);
router.put('/:id/cues-batch', handleBatchCues);

// ─── BUDGETS: BATCH SYNC ──────────────────────────────────────────────────────
router.put('/:id/budgets-batch', (req, res) => {
  try {
    const { budgets, totalBudgetCap } = req.body;
    if (totalBudgetCap !== undefined) {
      db.prepare('UPDATE rundowns SET total_budget_cap=?, updated_at=? WHERE id=?').run(Number(totalBudgetCap)||200000000, nowStr(), req.params.id);
    }
    if (Array.isArray(budgets)) {
      db.transaction(() => {
        db.prepare('DELETE FROM rundown_budgets WHERE rundown_id=?').run(req.params.id);
        const ins = db.prepare(`INSERT INTO rundown_budgets (id, rundown_id, category, item_name, vendor,
          qty, unit, unit_price, publish_rate, nego_rate, tax_type, tax_amount, final_total,
          payment_status, dp_amount, attachment_name, notes, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
        budgets.forEach(b => {
          const id = b.id && String(b.id).startsWith('RB_') ? b.id : genId('RB');
          ins.run(id, req.params.id, b.category||'Lainnya', b.item_name||'Item', b.vendor||'',
            Number(b.qty)||1, b.unit||'Unit', Number(b.unit_price)||0, Number(b.publish_rate)||0, Number(b.nego_rate)||0,
            b.tax_type||'none', Number(b.tax_amount)||0, Number(b.final_total)||0, b.payment_status||'draft',
            Number(b.dp_amount)||0, b.attachment_name||'', b.notes||'', nowStr());
        });
      })();
    }
    const fresh = db.prepare('SELECT * FROM rundown_budgets WHERE rundown_id=? ORDER BY created_at ASC').all(req.params.id);
    res.json({ ok: true, budgets: fresh.map(rowToBudget) });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ─── LINK ROOM ────────────────────────────────────────────────────────────────
router.post('/:id/link-room', (req, res) => {
  try {
    const user = getUser(req);
    const { roomId } = req.body;
    db.prepare('UPDATE rundowns SET linked_room_id=?, updated_at=? WHERE id=?').run(roomId||'', nowStr(), req.params.id);
    const items = db.prepare('SELECT * FROM rundown_items WHERE rundown_id=? ORDER BY seq ASC').all(req.params.id);
    const agenda = items.map(i => ({
      id: i.id, title: i.title||'', speaker: i.pic||'',
      durationSec: (i.duration_min||0)*60, cueTime: formatCueTime((i.duration_min||0)*60),
      type: i.type, status: i.status
    }));
    if (roomId) broadcast({ type: 'RUNDOWN_ROOM_LINKED', rundownId: req.params.id, roomId, agenda });
    logAudit(user.id, user.name, 'RUNDOWN_ROOM_LINKED', 'RUNDOWN', 'Linked to room: ' + roomId);
    res.json({ ok: true, linkedRoomId: roomId, agenda });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ─── SYNC TO ROOM ─────────────────────────────────────────────────────────────
router.post('/:id/sync-to-room', (req, res) => {
  try {
    const r = db.prepare('SELECT * FROM rundowns WHERE id=?').get(req.params.id);
    if (!r) return res.status(404).json({ ok: false, error: 'Not found' });
    if (!r.linked_room_id) return res.status(400).json({ ok: false, error: 'No room linked' });
    const items = db.prepare('SELECT * FROM rundown_items WHERE rundown_id=? ORDER BY seq ASC').all(req.params.id);
    const agenda = items.map(i => ({
      id: i.id, title: i.title||'', speaker: i.pic||'',
      durationSec: (i.duration_min||0)*60, cueTime: formatCueTime((i.duration_min||0)*60),
      type: i.type, status: i.status
    }));
    broadcast({ type: 'RUNDOWN_SYNC_TO_ROOM', rundownId: r.id, rundownTitle: r.title, roomId: r.linked_room_id, agenda });
    res.json({ ok: true, roomId: r.linked_room_id, agendaSent: agenda.length });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ─── EXPORT TEMPLATE ──────────────────────────────────────────────────────────
router.get('/:id/export', (req, res) => {
  try {
    const r = db.prepare('SELECT * FROM rundowns WHERE id=?').get(req.params.id);
    if (!r) return res.status(404).json({ ok: false, error: 'Not found' });
    const items = db.prepare('SELECT * FROM rundown_items WHERE rundown_id=? ORDER BY seq ASC').all(req.params.id);
    const template = {
      schemaVersion: 1, type: 'eventflow_template',
      meta: { title: r.title, client: r.client||'', venue: r.venue||'', date: r.date||'', startTime: r.start_time||'09:00', category: r.category||'', status: r.status||'planning', description: r.description||'' },
      sessions: items.map((i, idx) => ({
        seq: i.seq||idx+1, type: i.type||'session', title: i.title||'', pic: i.pic||'',
        durationMin: i.duration_min||0, durationSec: (i.duration_min||0)*60,
        cueTime: formatCueTime((i.duration_min||0)*60), startTimeOverride: i.start_time_override||'',
        screenContent: i.screen_content||'', preparation: i.preparation||'',
        notes: i.notes||'', status: i.status||'UPCOMING', stageCueRef: i.stage_cue_ref||''
      })),
      exportedAt: new Date().toISOString(), exportedBy: 'Studio OS – EventFlow'
    };
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=rundown_' + r.id + '_template.json');
    res.json(template);
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ─── IMPORT TEMPLATE ──────────────────────────────────────────────────────────
router.post('/import', (req, res) => {
  try {
    const user = getUser(req);
    const tpl = req.body;
    if (!tpl || tpl.type !== 'eventflow_template') return res.status(400).json({ ok: false, error: 'Invalid template: type must be eventflow_template' });
    const meta = tpl.meta || {};
    const id = genId('RD');
    const shareToken = Buffer.from(id).toString('base64').replace(/[^a-zA-Z0-9]/g,'').substr(0,12);
    db.prepare(`INSERT INTO rundowns (id, title, client, venue, date, start_time, category, status, description, share_token, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(id, meta.title||'Imported Rundown', meta.client||'', meta.venue||'', meta.date||'', meta.startTime||'09:00', meta.category||'Corporate Summit', meta.status||'planning', meta.description||'', shareToken, user.id, nowStr(), nowStr());
    const insertItem = db.prepare(`INSERT INTO rundown_items (id, rundown_id, seq, type, title, pic, duration_min, start_time_override, screen_content, preparation, notes, status, stage_cue_ref, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const sessions = Array.isArray(tpl.sessions) ? tpl.sessions : [];
    db.transaction(() => {
      sessions.forEach((s, idx) => {
        insertItem.run(genId('RI'), id, s.seq||idx+1, s.type||'session', s.title||'', s.pic||'',
          s.durationMin||Math.round((s.durationSec||0)/60)||30, s.startTimeOverride||'',
          s.screenContent||'', s.preparation||'', s.notes||'', s.status||'UPCOMING', s.stageCueRef||'', nowStr());
      });
    })();
    logAudit(user.id, user.name, 'RUNDOWN_IMPORTED', 'RUNDOWN', 'Imported: ' + (meta.title||''));
    res.json({ ok: true, rundownId: id, rundown: rowToProject(db.prepare('SELECT * FROM rundowns WHERE id=?').get(id)), sessionsImported: sessions.length });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ─── COLLABORATORS ────────────────────────────────────────────────────────────
router.post('/:id/collaborators', (req, res) => {
  try {
    const { name, email, role } = req.body;
    if (!name) return res.status(400).json({ ok: false, error: 'name required' });
    const id = genId('RC');
    db.prepare('INSERT INTO rundown_collaborators (id, rundown_id, name, email, role) VALUES (?, ?, ?, ?, ?)').run(id, req.params.id, name, email||'', role||'viewer');
    res.json({ ok: true, collaborator: { id, name, email: email||'', role: role||'viewer' } });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});
router.put('/:id/collaborators/:cid', (req, res) => {
  try {
    if (req.body.role) db.prepare('UPDATE rundown_collaborators SET role=? WHERE id=? AND rundown_id=?').run(req.body.role, req.params.cid, req.params.id);
    res.json({ ok: true });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});
router.delete('/:id/collaborators/:cid', (req, res) => {
  try {
    db.prepare('DELETE FROM rundown_collaborators WHERE id=? AND rundown_id=?').run(req.params.cid, req.params.id);
    res.json({ ok: true });
  } catch(e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ─── AI MC SCRIPT GENERATOR (COSMOSHUB QWEN-3.7-MAX) ─────────────────────────
const COSMOSHUB_API_KEY = process.env.COSMOSHUB_API_KEY || 'sk-cos-L6ig1ELLZe3N-FjhWxA9v14UwRzIgdYAqwrSBMaKfE4';
const COSMOSHUB_BASE_URL = 'https://api.cosmoshub.tech/v1';

router.post('/ai-generate-script', async (req, res) => {
  try {
    const { eventName, venue, date, session, prevSession, nextSession, allSessions, tone } = req.body;

    // Bulk generation for all sessions
    if (Array.isArray(allSessions) && allSessions.length > 0) {
      const summaryList = allSessions.map((s, idx) =>
        `Sesi #${idx+1} [ID:${s.id}]: "${s.title}" (Start: ${s.start_time||'09:00'}, Durasi: ${s.duration||20}m, PIC/Talent: ${s.stage_cues||'-'}, Tech: ${s.tech_cues||'-'})`
      ).join('\n');

      const systemPrompt = `Kamu adalah Master of Ceremonies (MC) panggung siaran langsung dan Show Director profesional di Indonesia.
Tugasmu adalah menyusun naskah pembacaan MC teleprompter (cue card) lengkap dalam Bahasa Indonesia untuk setiap sesi acara berikut:
Nama Acara: ${eventName || 'Live Production Event'}
Venue: ${venue || 'Grand Ballroom'}
Tanggal: ${date || '2026-11-15'}
Tone Naskah: ${tone || 'Formal, hangat, mengalir, energik, dan berbobot'}

Daftar Sesi Acara:
${summaryList}

Aturan format output:
Kembalikan HANYA JSON array valid tanpa tanda kutip markdown pembungkus. Setiap elemen memiliki field "id" (sesuai id sesi di atas) dan "mc_script" (string naskah MC dengan penanda intonasi huruf kapital dalam tanda kurung siku seperti [INTONASI HANGAT & MENGUNDANG], [JEDA SEJENAK], [ARAHKAN KE PANGGUNG]).
Contoh format output:
[
  {"id": 1, "mc_script": "[INTONASI ENERGIK] Selamat pagi hadirin sekalian..."},
  {"id": 2, "mc_script": "[INTONASI FORMAL] Memasuki agenda berikutnya..."}
]`;

      const aiRes = await fetch(`${COSMOSHUB_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${COSMOSHUB_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'qwen-3.7-max',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: 'Generate naskah MC untuk semua sesi di atas sesuai format JSON yang diminta.' }
          ]
        })
      });

      if (!aiRes.ok) {
        const errText = await aiRes.text();
        return res.status(500).json({ ok: false, error: 'Cosmoshub API Error: ' + errText });
      }

      const aiData = await aiRes.json();
      const rawContent = aiData.choices && aiData.choices[0]?.message?.content || '';
      
      // Try to parse JSON array from rawContent
      let parsed = [];
      try {
        const cleanJson = rawContent.replace(/```json/gi, '').replace(/```/g, '').trim();
        parsed = JSON.parse(cleanJson);
      } catch(parseErr) {
        // Fallback if model wrapped in commentary
        const match = rawContent.match(/\[\s*\{[\s\S]*\}\s*\]/);
        if (match) {
          try { parsed = JSON.parse(match[0]); } catch(e2) {}
        }
      }

      return res.json({ ok: true, scripts: parsed, rawContent, model: 'qwen-3.7-max' });
    }

    // Single session generation
    if (!session || !session.title) {
      return res.status(400).json({ ok: false, error: 'Informasi sesi diperlukan' });
    }

    const systemPrompt = `Kamu adalah Master of Ceremonies (MC) panggung siaran langsung dan Show Director profesional di Indonesia.
Tugasmu adalah menyusun naskah pembacaan MC teleprompter (cue card) siap baca dalam Bahasa Indonesia yang sangat natural, elegan, berwibawa, dan hidup.
Sertakan arahan intonasi dan tindakan panggung dalam tanda kurung siku huruf kapital, misalnya:
- [INTONASI HANGAT & MENGUNDANG]
- [JEDA 2 DETIK - SAMBUT TEPUK TANGAN]
- [ARAHKAN PANDANGAN KE LAYAR UTAMA]
- [PERSIAPKAN PEMBICARA NAIK KE PANGGUNG]

Konteks Acara:
- Nama Acara: ${eventName || 'Live Production Event'}
- Venue: ${venue || 'Grand Ballroom'}
- Tanggal: ${date || 'Hari ini'}
- Tone: ${tone || 'Profesional & Mengalir'}

Detail Segmen Ini:
- Judul Segmen: ${session.title}
- Jam Mulai: ${session.start_time || '09:00'} (Durasi: ${session.duration || 20} Menit)
- Arahan Panggung / PIC: ${session.stage_cues || 'Nominal'}
- Arahan Teknis & LED: ${session.tech_cues || 'Nominal'}
- Catatan Kontingensi: ${session.contingency_plan || 'Nominal'}
${prevSession ? `- Segmen Sebelumnya: ${prevSession.title} (buat bridging transisi yang menyambung)` : ''}
${nextSession ? `- Segmen Berikutnya: ${nextSession.title} (siapkan antusiasme sebelum masuk ke sesi ini)` : ''}

Tulis naskah MC yang lengkap, memikat, dan terstruktur (2-4 paragraf yang siap diucapkan).`;

    const aiRes = await fetch(`${COSMOSHUB_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${COSMOSHUB_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'qwen-3.7-max',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Buatkan naskah MC untuk segmen: "${session.title}".` }
        ]
      })
    });

    if (!aiRes.ok) {
      const errText = await aiRes.text();
      return res.status(500).json({ ok: false, error: 'Cosmoshub API Error: ' + errText });
    }

    const aiData = await aiRes.json();
    const script = aiData.choices && aiData.choices[0]?.message?.content || '';
    res.json({ ok: true, script, model: 'qwen-3.7-max' });
  } catch(e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

module.exports = router;

