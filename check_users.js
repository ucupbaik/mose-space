const { db } = require('../server/db');
console.log(db.prepare("SELECT id, name, email, role, password_hash FROM users").all());
