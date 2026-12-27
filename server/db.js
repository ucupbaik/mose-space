const Database = require('better-sqlite3');
const path = require('path');
const crypto = require('crypto');

const dbPath = path.join(__dirname, 'production.db');
const db = new Database(dbPath);

// Enable robust busy timeout & journal mode
try {
  db.pragma('busy_timeout = 3000');
  db.pragma('journal_mode = WAL');
} catch (e) {
  try { db.pragma('journal_mode = DELETE'); } catch(err){}
}


function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function logAudit(userId, userName, action, moduleName, details, ip = '127.0.0.1') {
  try {
    const id = 'log_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
    const stmt = db.prepare(`
      INSERT INTO audit_logs (id, user_id, user_name, action, module, details, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(id, userId, userName, action, moduleName, details, ip);
  } catch (err) {
    console.error('Audit Log Error:', err.message);
  }
}

function getUserFromToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;
  const rawToken = authHeader.replace('Bearer ', '').trim();
  if (!rawToken.startsWith('jwt_')) return null;
  const lastUnderscore = rawToken.lastIndexOf('_');
  if (lastUnderscore <= 4) return null;
  const userId = rawToken.substring(4, lastUnderscore);
  return db.prepare('SELECT id, name, full_name, role, email, company, subscription_status, plan_type, referral_code, referral_discount_count, active_until FROM users WHERE id = ?').get(userId);
}

// ─── Rundown & EventFlow Tables ──────────────────────────────────────────────
function ensureRundownTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS rundowns (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      client TEXT DEFAULT '',
      venue TEXT DEFAULT '',
      date TEXT DEFAULT '',
      start_time TEXT DEFAULT '09:00',
      category TEXT DEFAULT 'Corporate Summit',
      status TEXT DEFAULT 'planning',
      description TEXT DEFAULT '',
      share_token TEXT DEFAULT '',
      access_mode TEXT DEFAULT 'public',
      access_password TEXT DEFAULT '',
      linked_room_id TEXT DEFAULT '',
      template_version INTEGER DEFAULT 1,
      created_by TEXT DEFAULT 'guest',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      updated_at TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS rundown_items (
      id TEXT PRIMARY KEY,
      rundown_id TEXT NOT NULL REFERENCES rundowns(id) ON DELETE CASCADE,
      seq INTEGER NOT NULL DEFAULT 0,
      type TEXT DEFAULT 'session',
      title TEXT DEFAULT '',
      pic TEXT DEFAULT '',
      duration_min INTEGER DEFAULT 30,
      start_time_override TEXT DEFAULT '',
      screen_content TEXT DEFAULT '',
      preparation TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      status TEXT DEFAULT 'UPCOMING',
      stage_cue_ref TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS rundown_collaborators (
      id TEXT PRIMARY KEY,
      rundown_id TEXT NOT NULL REFERENCES rundowns(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      email TEXT DEFAULT '',
      role TEXT DEFAULT 'viewer'
    );

    CREATE TABLE IF NOT EXISTS rundown_budgets (
      id TEXT PRIMARY KEY,
      rundown_id TEXT NOT NULL REFERENCES rundowns(id) ON DELETE CASCADE,
      category TEXT DEFAULT 'Lainnya',
      item_name TEXT NOT NULL,
      vendor TEXT DEFAULT '',
      qty REAL DEFAULT 1,
      unit TEXT DEFAULT 'Unit',
      unit_price REAL DEFAULT 0,
      publish_rate REAL DEFAULT 0,
      nego_rate REAL DEFAULT 0,
      tax_type TEXT DEFAULT 'none',
      tax_amount REAL DEFAULT 0,
      final_total REAL DEFAULT 0,
      payment_status TEXT DEFAULT 'draft',
      dp_amount REAL DEFAULT 0,
      attachment_name TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now','localtime'))
    );
  `);

  try {
    db.exec(`ALTER TABLE rundowns ADD COLUMN total_budget_cap REAL DEFAULT 200000000;`);
  } catch(e) {}

  try {
    const rdCount = db.prepare('SELECT count(*) as c FROM rundowns').get().c;
    if (rdCount === 0) {
      const proj = db.prepare('SELECT * FROM projects LIMIT 1').get();
      if (proj) {
        let pData = {};
        try { pData = typeof proj.data === 'string' ? JSON.parse(proj.data || '{}') : (proj.data || {}); } catch(e) {}
        const sessions = pData.rundown?.sessions || [];
        const now = new Date().toISOString().replace('T', ' ').substr(0, 19);
        db.prepare(`INSERT INTO rundowns (id, title, client, venue, date, start_time, category, status, description, total_budget_cap, linked_room_id, created_by, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          proj.id,
          proj.title || proj.name,
          proj.client_name || '',
          proj.venue || '',
          new Date().toISOString().slice(0, 10),
          '09:00',
          'Live Broadcast',
          proj.status || 'live',
          proj.description || '',
          250000000,
          'ROOM-1',
          proj.created_by || 'usr_admin_01',
          now,
          now
        );

        const insItem = db.prepare(`INSERT INTO rundown_items (id, rundown_id, seq, type, title, pic, duration_min, start_time_override, screen_content, preparation, notes, status, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

        sessions.forEach((s, idx) => {
          const timeParts = (s.time || '').split('-');
          const sTime = timeParts[0] ? timeParts[0].trim() : '09:00';
          insItem.run(
            'RI_' + proj.id + '_' + (idx + 1),
            proj.id,
            idx + 1,
            'Session',
            s.title || `Sesi #${idx + 1}`,
            s.speaker || '',
            Math.round((s.duration || 1800) / 60),
            sTime,
            s.cue || '',
            'Standby sesuai jadwal',
            '',
            s.status === 'LIVE' ? 'LIVE' : (s.status === 'DONE' ? 'DONE' : 'UPCOMING'),
            now
          );
        });
      }
    }
  } catch(e) {
    console.error('[DB] Rundown auto-sync project notice:', e.message);
  }
}

// ─── Core Tables Auto-Init (Customers, Promos, Tokens) ───────────────────────
function ensureCoreTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      customer_code TEXT UNIQUE,
      company_name TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      billing_email TEXT,
      address TEXT,
      notes TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS promo_codes (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      discount_percent INTEGER NOT NULL,
      max_uses INTEGER,
      used_count INTEGER NOT NULL DEFAULT 0,
      valid_until DATETIME,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tokens (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      duration_days INTEGER NOT NULL,
      is_used INTEGER NOT NULL DEFAULT 0,
      used_by TEXT,
      used_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  try {
    const custCount = db.prepare('SELECT count(*) as c FROM customers').get().c;
    if (custCount === 0) {
      db.prepare(`
        INSERT INTO customers (id, customer_code, company_name, contact_name, email, phone, billing_email, address, notes, is_active)
        VALUES ('cust_apex_01', 'CUST-1001', 'Apex Global Media & Broadcast', 'Budi Santoso', 'contact@apexmedia.co.id', '+62 812-8899-0011', 'finance@apexmedia.co.id', 'Jl. Jendral Sudirman Kav. 52-53, Jakarta Selatan', 'Kontrak Tahunan Broadcast Suite', 1)
      `).run();
    }
  } catch(e) {
    console.error('[DB] Customer seed notice:', e.message);
  }
}

// ─── Module Status & System Maintenance Tables ───────────────────────────────
function ensureModuleStatusTable() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS module_status (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      status_type TEXT DEFAULT 'maintenance',
      message TEXT DEFAULT 'Modul ini sedang dalam perbaikan dan pemeliharaan oleh Administrator.',
      updated_by TEXT DEFAULT 'admin',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const initialModules = [
    { id: 'rundown', name: 'EVENT MANAGEMENT', message: 'Modul Event Management sedang dalam pembaruan sinkronisasi timeline dan naskah MC.' },
    { id: 'stagetimer', name: 'STAGE TIMER', message: 'Layanan Stage Timer sedang dalam pemeliharaan server.' },
    { id: 'scoreboard', name: 'SCORE BOARD', message: 'Modul Score Board sedang dalam kalibrasi scoring turnamen.' },
    { id: 'venueplanner', name: 'VENUE PLAN', message: 'Modul Venue Plan sedang dalam perbaikan kalkulasi beban suspensi dan safety factor.' },
    { id: 'livesetup', name: 'WIRE LIVE', message: 'Modul Wire Live sedang dalam perbaikan database hardware dan kalibrasi alur sinyal.' },
    { id: 'studioplanner', name: 'STUDIO SETUP', message: 'Modul Studio Setup sedang dalam pembaruan engine tata cahaya panggung 3D & DMX.' },
    { id: 'pcbuild', name: 'BUILD PC', message: 'Modul Build PC sedang dalam pembaruan katalog komponen dan kalkulasi daya TDP.' },
    { id: 'camplot', name: 'CAMPLOT', message: 'Modul CamPlot sedang dalam pemeliharaan teknis dan perbaikan tata letak kamera.' },
    { id: 'budget', name: 'EVENT MANAGEMENT (BUDGET)', message: 'Modul Budget Event sedang dalam audit kalkulasi perpajakan dan negosiasi vendor.' }
  ];

  try {
    const checkStmt = db.prepare('SELECT count(*) as c FROM module_status');
    const count = checkStmt.get().c;
    if (count === 0) {
      const insertStmt = db.prepare(`
        INSERT INTO module_status (id, name, is_active, status_type, message, updated_by)
        VALUES (?, ?, 1, 'maintenance', ?, 'system')
      `);
      const insertMany = db.transaction((mods) => {
        for (const m of mods) {
          insertStmt.run(m.id, m.name, m.message);
        }
      });
      insertMany(initialModules);
      console.log('[DB] module_status seeded with 8 primary modules.');
    }
  } catch(e) {
    console.error('[DB] module_status seed notice:', e.message);
  }
}

// Run on startup
try { ensureCoreTables(); } catch(e) { console.error('[DB] Core table init error:', e.message); }
try { ensureRundownTables(); } catch(e) { console.error('[DB] Rundown table init error:', e.message); }
try { ensureModuleStatusTable(); } catch(e) { console.error('[DB] Module status table init error:', e.message); }

module.exports = {
  db,
  hashPassword,
  logAudit,
  getUserFromToken,
  ensureCoreTables,
  ensureRundownTables,
  ensureModuleStatusTable
};
