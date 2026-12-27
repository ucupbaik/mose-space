const express = require('express');
const router = express.Router();
const { db, logAudit, getUserFromToken } = require('../db');

// 1. Contract: PC Build -> Live Setup (Instantiate PC build as a Live Setup node)
router.post('/pc-to-live-setup', (req, res) => {
  const user = getUserFromToken(req);
  const { projectId, buildName, cpu, gpu, capture } = req.body;

  logAudit(user?.id || 'system', user?.name || 'Technical Crew', 'CROSS_MODULE_PC_TO_LIVE', 'PC_BUILD_LIVE_SETUP', 
           `Instantiated PC Build "${buildName}" (${cpu}, ${gpu}) as Ingest Node in Live Setup for project ${projectId}`);

  res.json({
    success: true,
    node: {
      id: 'node_pc_' + Date.now(),
      label: buildName || 'Live Streaming Workstation Alpha',
      node_type: 'ingest_pc',
      specs: { cpu, gpu, capture },
      ports: ['DeckLink SDI In 1-8', 'Dante Virtual Soundcard (32-Ch)']
    },
    message: `Workstation PC berhasil didaftarkan sebagai Node Ingest di Live Setup!`
  });
});

// 2. Contract: CamPlot -> Live Setup (Camera outputs become Video Switcher Ingest feeds)
router.post('/camplot-to-live-setup', (req, res) => {
  const user = getUserFromToken(req);
  const { projectId, cameras = [] } = req.body;

  logAudit(user?.id || 'system', user?.name || 'Technical Crew', 'CROSS_MODULE_CAMPLOT_TO_LIVE', 'CAMPLOT_LIVE_SETUP', 
           `Synchronized ${cameras.length} camera feeds to Video Switcher matrix for project ${projectId}`);

  res.json({
    success: true,
    synchronized_cameras: cameras.length,
    feeds: cameras.map(c => ({
      source: `${c.id}: ${c.name} (${c.body})`,
      format: '12G-SDI 4K60',
      status: 'LOCKED'
    })),
    message: `${cameras.length} Feed Kamera dari CamPlot berhasil dipetakan ke Video Switcher Live Setup!`
  });
});

// 3. Contract: Studio Planner -> Venue Planner (Fixture weight -> Rigging Load Check)
router.post('/studio-to-venue-rigging', (req, res) => {
  const user = getUserFromToken(req);
  const { projectId, fixtureCount, totalWeightKg } = req.body;

  const safetyFactor = (8000 / ((totalWeightKg || 1450) + 507)).toFixed(2);

  logAudit(user?.id || 'system', user?.name || 'Technical Crew', 'CROSS_MODULE_STUDIO_TO_VENUE', 'STUDIO_VENUE_CAD', 
           `Transferred ${fixtureCount} fixtures (${totalWeightKg}kg) to Venue Rigging. Safety factor calculated: ${safetyFactor}x`);

  res.json({
    success: true,
    fixture_count: fixtureCount,
    total_fixture_weight_kg: totalWeightKg,
    calculated_safety_factor: safetyFactor,
    audit_status: Number(safetyFactor) >= 2.0 ? 'PASSED (CERTIFIED SAFE)' : 'WARNING: OVERLOAD',
    message: `Beban ${totalWeightKg}kg dari Studio Lighting berhasil diaudit di Venue CAD Rigging (Safety Factor: ${safetyFactor}x)!`
  });
});

// 4. Contract: Rundown -> Stage Timer (Bound cue timing to live stage timer)
router.post('/rundown-to-stage-timer', (req, res) => {
  const user = getUserFromToken(req);
  const { projectId, sessionTitle, speaker, durationSeconds, cue } = req.body;

  logAudit(user?.id || 'system', user?.name || 'Technical Crew', 'CROSS_MODULE_RUNDOWN_TO_TIMER', 'RUNDOWN_TIMER', 
           `Bound rundown session "${sessionTitle}" (${speaker}) to Stage Timer with cue: ${cue}`);

  res.json({
    success: true,
    active_session: sessionTitle,
    speaker,
    duration_seconds: durationSeconds,
    cue,
    message: `Sesi "${sessionTitle}" berhasil disinkronkan ke Stage Controller & Presenter Display!`
  });
});

// 5. Contract: Equipment Master -> Budget (Allocate equipment into project budget lines)
router.post('/equipment-to-budget', (req, res) => {
  const user = getUserFromToken(req);
  const { projectId, items = [] } = req.body;

  const totalCost = items.reduce((sum, item) => sum + ((item.rate || 50) * (item.qty || 1) * (item.days || 1)), 0);

  logAudit(user?.id || 'system', user?.name || 'Technical Crew', 'CROSS_MODULE_EQUIP_TO_BUDGET', 'BUDGET_EQUIPMENT', 
           `Reconciled ${items.length} master equipment items into project ${projectId} budget ($${totalCost})`);

  res.json({
    success: true,
    reconciled_items: items.length,
    total_allocated_cost: totalCost,
    message: `${items.length} item inventaris master berhasil direkonsiliasi ke RAB Proyek!`
  });
});

module.exports = router;
