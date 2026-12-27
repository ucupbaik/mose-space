
console.log('--- TEST DB STEP 1 ---');
const Database = require('better-sqlite3');
console.log('--- TEST DB STEP 2: Database required ---');
const path = require('path');
const dbPath = path.join(__dirname, 'server', 'test_fresh.db');
console.log('--- TEST DB STEP 3: Opening DB at', dbPath);
const db = new Database(dbPath, { verbose: console.log });
console.log('--- TEST DB STEP 4: DB instance created ---');
try {
  console.log('--- TEST DB STEP 5: Pragma timeout ---');
  db.pragma('busy_timeout = 3000');
  console.log('--- TEST DB STEP 6: Pragma WAL ---');
  db.pragma('journal_mode = WAL');
  console.log('--- TEST DB STEP 7: WAL Set OK ---');
} catch(e) {
  console.error('Pragma error:', e);
}
console.log('--- TEST DB STEP 8: Testing simple query ---');
const row = db.prepare('SELECT 1 as test').get();
console.log('--- TEST DB STEP 9: Query result:', row);
