const { db } = require('../server/db');

console.log('--- Applying Mose-Space Schema Extensions ---');

// 1. Tokens table
db.prepare(`
  CREATE TABLE IF NOT EXISTS tokens (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    duration_days INTEGER NOT NULL,
    is_used INTEGER NOT NULL DEFAULT 0,
    used_by TEXT,
    used_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`).run();

// 2. Promo codes table
db.prepare(`
  CREATE TABLE IF NOT EXISTS promo_codes (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    discount_percent INTEGER NOT NULL,
    max_uses INTEGER,
    used_count INTEGER NOT NULL DEFAULT 0,
    valid_until DATETIME,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`).run();

// 3. Settings table
db.prepare(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`).run();

// 4. Pakasir QRIS Transactions table
db.prepare(`
  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    order_id TEXT UNIQUE NOT NULL,
    user_id TEXT NOT NULL,
    amount NUMERIC NOT NULL,
    original_amount NUMERIC NOT NULL DEFAULT 0,
    duration_days INTEGER NOT NULL DEFAULT 30,
    promo_code_used TEXT,
    referral_code_used TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    payment_method TEXT DEFAULT 'qris',
    payment_number TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME
  )
`).run();

// Add missing columns to users table safely
const userCols = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);

if (!userCols.includes('referral_code')) {
  db.prepare("ALTER TABLE users ADD COLUMN referral_code TEXT").run();
}
if (!userCols.includes('referral_discount_count')) {
  db.prepare("ALTER TABLE users ADD COLUMN referral_discount_count INTEGER DEFAULT 0").run();
}
if (!userCols.includes('active_until')) {
  db.prepare("ALTER TABLE users ADD COLUMN active_until DATETIME").run();
}

// Ensure default token pricing setting is saved
const pricingSetting = db.prepare("SELECT * FROM settings WHERE key = 'token_pricing'").get();
if (!pricingSetting) {
  db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)").run(
    'token_pricing',
    JSON.stringify({
      "1": 5000,
      "3": 12000,
      "7": 20000,
      "14": 30000,
      "30": 50000,
      "40": 60000,
      "90": 75000,
      "183": 250000,
      "265": 350000
    })
  );
}

// Seed promo codes from Mose-space
const seedPromos = [
  { id: 'promo_axek', code: 'AXEK', discount_percent: 99, max_uses: 10 },
  { id: 'promo_asik', code: 'ASIK', discount_percent: 99, max_uses: 5 },
  { id: 'promo_mose2026', code: 'MOSE2026', discount_percent: 20, max_uses: 100 }
];

for (const p of seedPromos) {
  db.prepare(`
    INSERT OR IGNORE INTO promo_codes (id, code, discount_percent, max_uses, used_count, is_active)
    VALUES (?, ?, ?, ?, 0, 1)
  `).run(p.id, p.code, p.discount_percent, p.max_uses);
}

// Seed tokens from Mose-space
const seedTokens = [
  { id: 'tok_1', code: 'MOSE-CA8UZWYQ', duration_days: 7 },
  { id: 'tok_2', code: 'MOSE-RRSNDGGH', duration_days: 30 },
  { id: 'tok_3', code: 'MOSE-VIP-2026', duration_days: 90 }
];

for (const t of seedTokens) {
  db.prepare(`
    INSERT OR IGNORE INTO tokens (id, code, duration_days, is_used)
    VALUES (?, ?, ?, 0)
  `).run(t.id, t.code, t.duration_days);
}

// Seed moseofficial.id@gmail.com as superadmin user if not present
const existingMose = db.prepare("SELECT id FROM users WHERE email = 'moseofficial.id@gmail.com'").get();
if (!existingMose) {
  const { hashPassword } = require('../server/db');
  db.prepare(`
    INSERT INTO users (id, name, full_name, email, password_hash, role, company, subscription_status, plan_type, referral_code, active_until)
    VALUES (?, ?, ?, ?, ?, 'admin', 'Mose Official Admin', 'active', 'enterprise_max', 'MOSE-ADMIN', datetime('now', '+365 days'))
  `).run(
    'usr_mose_admin',
    'Mose Official Admin',
    'Mose Official Admin',
    'moseofficial.id@gmail.com',
    hashPassword('mose12345'),
  );
  console.log('Created superadmin user: moseofficial.id@gmail.com');
}

console.log('Mose-Space extensions successfully applied!');
