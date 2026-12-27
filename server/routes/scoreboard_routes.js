const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const engine = require('../scoreboard_engine');

// REST GET /api/match/:id/state (PRD Section 9 & Task 2)
router.get('/match/:id/state', (req, res) => {
  const roomId = req.params.id || 'arena-01';
  const state = engine.getRoomState(roomId);
  res.json({
    ok: true,
    roomId,
    state
  });
});

// REST GET /api/scoreboard/screens (Catalog of all 87 screens)
router.get('/scoreboard/screens', (req, res) => {
  try {
    const catalogPath = path.join(__dirname, '..', '..', 'stitch_scoreboard', 'screens_catalog.json');
    if (fs.existsSync(catalogPath)) {
      const data = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
      return res.json({ ok: true, count: data.length, screens: data });
    }
  } catch (e) {
    console.error('Error reading screens catalog:', e);
  }
  res.json({ ok: true, count: 0, screens: [] });
});

module.exports = router;
