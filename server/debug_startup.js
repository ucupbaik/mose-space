
console.log('[STEP 1] Starting debug_startup.js');
try {
  console.log('[STEP 2] Requiring express...');
  const express = require('express');
  console.log('[STEP 3] Requiring http & path & cors...');
  const http = require('http');
  const path = require('path');
  const cors = require('cors');
  console.log('[STEP 4] Requiring ws...');
  const { WebSocketServer } = require('ws');
  console.log('[STEP 5] Requiring ./db...');
  const { db, logAudit } = require('./db');
  console.log('[STEP 6] DB Loaded. Opening express app...');
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });
  console.log('[STEP 7] Express & WSS initialized. Mounting routes...');
  app.use('/api/auth', require('./routes/auth'));
  console.log('[STEP 8] Auth route mounted. Mounting users...');
  app.use('/api/users', require('./routes/users'));
  console.log('[STEP 9] Users mounted. Mounting projects...');
  app.use('/api/projects', require('./routes/projects'));
  console.log('[STEP 10] Projects mounted. Listening on port 3000...');
  server.listen(3000, () => {
    console.log('[STEP 11] SERVER IS LISTENING SUCCESSFULLY ON PORT 3000!');
  });
} catch(err) {
  console.error('[FATAL CATCH]', err.stack);
}
