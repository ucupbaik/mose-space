const express = require('express');

module.exports = function(broadcast, stageClients) {
  const router = express.Router();

  // Active in-memory room state for real-time timer tracking
  const roomState = {
    roomId: '4RXTFZRH',
    roomName: 'PRA TODAYS',
    timezone: 'Asia/Jakarta',
    timeFormat: '24h',
    overtimeBehavior: 'count_past_zero',
    activeTimerId: 'AG-3',
    activeTimerTitle: 'SOSIALISASI PPKPT',
    speaker: 'Narasumber Utama',
    isRunning: true,
    remainingSeconds: 600,
    totalSeconds: 600,
    isOvertime: false,
    isFlashing: false,
    isBlackout: false,
    isOnAir: true,
    lastUpdate: Date.now(),
    flashMessage: {
      text: 'WAKTU HABIS',
      visible: false,
      color: 'red',
      style: 'danger'
    },
    timers: [
      { _id: 'AG-1', name: 'PROFILING & SOSIALISASI TAK', speaker: 'Tim PPKPT', duration: 2700, cueTime: '45:00' },
      { _id: 'AG-2', name: 'SOSIALISASI PPKPT', speaker: 'Pembicara 1', duration: 1800, cueTime: '30:00' },
      { _id: 'AG-3', name: 'SOSIALISASI PPKPT', speaker: 'Narasumber Utama', duration: 600, cueTime: '10:00' }
    ],
    messages: [
      { id: 'MSG-1', text: 'Enter message ...', color: 'default', bold: false, size: 'normal', visible: false },
      { id: 'MSG-2', text: 'WAKTU HABIS', color: 'red', bold: true, size: 'uppercase', visible: true },
      { id: 'MSG-3', text: 'WAKTU TERSISA', color: 'amber', bold: false, size: 'normal', visible: false }
    ],
    logs: [
      { timestamp: new Date(Date.now() - 3600000).toISOString(), device: 'Device B632', action: 'updated timer', details: 'PROFILING & SOSIALISASI TAK (minutes: 45)' },
      { timestamp: new Date(Date.now() - 1800000).toISOString(), device: 'Device B632', action: 'started timer', details: 'SOSIALISASI PPKPT' },
      { timestamp: new Date(Date.now() - 600000).toISOString(), device: 'API RPC v1', action: 'status check', details: 'Automated polling from Companion' }
    ]
  };

  // Server-side continuous 1-second countdown ticker
  setInterval(() => {
    if (roomState.isRunning) {
      roomState.remainingSeconds -= 1;
      if (roomState.remainingSeconds <= 0) {
        roomState.isOvertime = true;
      }
    }
  }, 1000);

  function logEvent(action, details, device = 'API RPC v1') {
    roomState.logs.unshift({
      timestamp: new Date().toISOString(),
      device,
      action,
      details
    });
    if (roomState.logs.length > 50) roomState.logs.pop();
  }

  // Helper to authenticate request
  function checkAuth(req, res, next) {
    req.room_id = req.query.room_id || roomState.roomId;
    next();
  }

  // Root endpoint: Test API connection
  router.get('/', (req, res) => {
    const origin = req.protocol + '://' + req.get('host');
    res.json({
      ok: true,
      message: 'This is the stagetimer.io Web API v1 (Mose Official Studio Engine)',
      data: {
        docs: `${origin}/docs/api-v1/?room_id=${req.room_id || roomState.roomId}&api_key=sec_4RXTFZRH_a81f09c89&base_url=${encodeURIComponent(origin + '/api/v1/')}`,
        routes: [
          '/test_auth',
          '/get_status',
          '/get_room',
          '/get_logs',
          '/get_output_links',
          '/start',
          '/stop',
          '/start_or_stop',
          '/reset',
          '/next',
          '/previous',
          '/add_time',
          '/subtract_time',
          '/jump',
          '/start_flashing',
          '/stop_flashing',
          '/enable_blackout',
          '/disable_blackout',
          '/toggle_blackout',
          '/enable_on_air',
          '/disable_on_air',
          '/toggle_on_air',
          '/get_all_timers',
          '/get_timer',
          '/get_all_messages',
          '/show_message',
          '/hide_message'
        ]
      }
    });
  });

  // Test authentication
  router.get('/test_auth', checkAuth, (req, res) => {
    res.json({
      ok: true,
      message: 'Authentication successful',
      data: {
        room_id: req.room_id,
        authenticated: true,
        type: 'room_key'
      }
    });
  });

  // Get Room Status (Real-time dynamic playback)
  router.get('/get_status', checkAuth, (req, res) => {
    res.json({
      ok: true,
      playback_status: {
        room_id: req.room_id,
        timer_id: roomState.activeTimerId,
        timer_title: roomState.activeTimerTitle,
        speaker: roomState.speaker,
        status: roomState.isRunning ? 'RUNNING' : 'STOPPED',
        remaining_seconds: roomState.remainingSeconds,
        total_seconds: roomState.totalSeconds,
        is_overtime: roomState.remainingSeconds < 0,
        is_flashing: roomState.isFlashing,
        is_blackout: roomState.isBlackout,
        is_on_air: roomState.isOnAir,
        connected_clients: stageClients ? Math.max(stageClients.size, 1) : 1
      }
    });
  });

  // Get Room Info
  router.get('/get_room', checkAuth, (req, res) => {
    res.json({
      ok: true,
      room: {
        id: req.room_id,
        name: roomState.roomName,
        timezone: roomState.timezone,
        time_format: roomState.timeFormat,
        overtime_behavior: roomState.overtimeBehavior
      }
    });
  });

  // Get Activity Audit Logs
  router.get('/get_logs', checkAuth, (req, res) => {
    res.json({
      ok: true,
      room_id: req.room_id,
      logs: roomState.logs
    });
  });

  // Get Output Links (All 5 Live Display Views)
  router.get('/get_output_links', checkAuth, (req, res) => {
    const origin = req.protocol + '://' + req.get('host');
    const rId = req.room_id || roomState.roomId;
    res.json({
      ok: true,
      room_id: rId,
      output_links: [
        {
          key: 'controller',
          label: 'Controller Cockpit',
          url: `${origin}/?view=stagetimer&mode=controller&room_id=${rId}`,
          description: 'Full master controller interface to manage timers, send prompter messages, and view connected devices.'
        },
        {
          key: 'operator',
          label: 'Operator Display',
          url: `${origin}/?view=stagetimer&mode=operator&room_id=${rId}`,
          description: 'Tablet-optimized interface with large touch controls for show callers and technical directors.'
        },
        {
          key: 'viewer',
          label: 'Viewer / Speaker Display',
          url: `${origin}/?view=stagetimer&mode=speaker&room_id=${rId}`,
          description: 'Full-screen stage confidence monitor showing countdown digits and prompter ticker messages.'
        },
        {
          key: 'agenda',
          label: 'Agenda Rundown Display',
          url: `${origin}/?view=stagetimer&mode=agenda&room_id=${rId}`,
          description: 'Agenda timeline overview showing past, present, and upcoming sessions.'
        },
        {
          key: 'moderator',
          label: 'Moderator Cue Display',
          url: `${origin}/?view=stagetimer&mode=moderator&room_id=${rId}`,
          description: 'Moderator cue display with current/next session, timer, and speaker info.'
        }
      ]
    });
  });

  // Transport: Start
  router.get('/start', checkAuth, (req, res) => {
    roomState.isRunning = true;
    logEvent('started timer', `${roomState.activeTimerTitle} (${roomState.remainingSeconds}s remaining)`);
    broadcast({ type: 'TIMER_SYNC', state: { isRunning: true, remainingSeconds: roomState.remainingSeconds } });
    res.json({ ok: true, message: 'Timer playback started', remaining_seconds: roomState.remainingSeconds });
  });

  // Transport: Stop
  router.get('/stop', checkAuth, (req, res) => {
    roomState.isRunning = false;
    logEvent('stopped timer', `${roomState.activeTimerTitle} (${roomState.remainingSeconds}s)`);
    broadcast({ type: 'TIMER_SYNC', state: { isRunning: false, remainingSeconds: roomState.remainingSeconds } });
    res.json({ ok: true, message: 'Timer playback stopped', remaining_seconds: roomState.remainingSeconds });
  });

  // Transport: Start or Stop
  router.get('/start_or_stop', checkAuth, (req, res) => {
    roomState.isRunning = !roomState.isRunning;
    logEvent(roomState.isRunning ? 'started timer' : 'stopped timer', `${roomState.activeTimerTitle}`);
    broadcast({ type: 'TIMER_ACTION', action: 'toggle_play' });
    res.json({ ok: true, message: `Timer playback toggled (${roomState.isRunning ? 'RUNNING' : 'STOPPED'})` });
  });

  // Transport: Reset
  router.get('/reset', checkAuth, (req, res) => {
    roomState.isRunning = false;
    roomState.remainingSeconds = roomState.totalSeconds;
    roomState.isOvertime = false;
    logEvent('reset timer', `${roomState.activeTimerTitle} (${roomState.totalSeconds}s)`);
    broadcast({ type: 'TIMER_SYNC', state: { isRunning: false, remainingSeconds: roomState.totalSeconds } });
    res.json({ ok: true, message: 'Timer reset to original duration', remaining_seconds: roomState.remainingSeconds });
  });

  // Transport: Next
  router.get('/next', checkAuth, (req, res) => {
    logEvent('next session', 'Switched to next agenda session');
    broadcast({ type: 'TIMER_ACTION', action: 'next_agenda' });
    res.json({ ok: true, message: 'Switched to next agenda session' });
  });

  // Transport: Previous
  router.get('/previous', checkAuth, (req, res) => {
    logEvent('previous session', 'Switched to previous agenda session');
    broadcast({ type: 'TIMER_ACTION', action: 'prev_agenda' });
    res.json({ ok: true, message: 'Switched to previous agenda session' });
  });

  // Transport: Add Time
  router.get('/add_time', checkAuth, (req, res) => {
    const sec = parseInt(req.query.time, 10) || 60;
    roomState.remainingSeconds += sec;
    logEvent('added time', `+${sec}s to ${roomState.activeTimerTitle}`);
    broadcast({ type: 'TIMER_ACTION', action: 'adjust_time', seconds: sec });
    res.json({ ok: true, message: `Added ${sec} seconds to timer`, remaining_seconds: roomState.remainingSeconds });
  });

  // Transport: Subtract Time
  router.get('/subtract_time', checkAuth, (req, res) => {
    const sec = parseInt(req.query.time, 10) || 60;
    roomState.remainingSeconds -= sec;
    logEvent('subtracted time', `-${sec}s from ${roomState.activeTimerTitle}`);
    broadcast({ type: 'TIMER_ACTION', action: 'adjust_time', seconds: -sec });
    res.json({ ok: true, message: `Subtracted ${sec} seconds from timer`, remaining_seconds: roomState.remainingSeconds });
  });

  // Transport: Jump
  router.get('/jump', checkAuth, (req, res) => {
    const target = parseInt(req.query.time, 10) || 0;
    roomState.remainingSeconds = target;
    logEvent('jump playhead', `Jumped to ${target}s`);
    broadcast({ type: 'TIMER_SYNC', state: { remainingSeconds: target } });
    res.json({ ok: true, message: `Playhead jumped to ${target} seconds` });
  });

  // Viewer: Flash screen
  router.get('/start_flashing', checkAuth, (req, res) => {
    roomState.isFlashing = true;
    logEvent('flash screen', 'Visual attention flash triggered');
    broadcast({ type: 'TIMER_SYNC', state: { isFlashing: true } });
    res.json({ ok: true, message: 'Visual attention flash enabled' });
  });

  router.get('/stop_flashing', checkAuth, (req, res) => {
    roomState.isFlashing = false;
    broadcast({ type: 'TIMER_SYNC', state: { isFlashing: false } });
    res.json({ ok: true, message: 'Visual attention flash disabled' });
  });

  // Viewer: Blackout
  router.get('/enable_blackout', checkAuth, (req, res) => {
    roomState.isBlackout = true;
    logEvent('blackout enabled', 'Blackout mode enabled');
    broadcast({ type: 'TIMER_SYNC', state: { isBlackout: true } });
    res.json({ ok: true, message: 'Blackout mode enabled' });
  });

  router.get('/disable_blackout', checkAuth, (req, res) => {
    roomState.isBlackout = false;
    logEvent('blackout disabled', 'Blackout mode disabled');
    broadcast({ type: 'TIMER_SYNC', state: { isBlackout: false } });
    res.json({ ok: true, message: 'Blackout mode disabled' });
  });

  router.get('/toggle_blackout', checkAuth, (req, res) => {
    roomState.isBlackout = !roomState.isBlackout;
    logEvent('toggle blackout', `Blackout toggled: ${roomState.isBlackout}`);
    broadcast({ type: 'TIMER_ACTION', action: 'toggle_blackout' });
    res.json({ ok: true, message: `Blackout state toggled (${roomState.isBlackout ? 'ACTIVE' : 'INACTIVE'})` });
  });

  // Viewer: On Air
  router.get('/toggle_on_air', checkAuth, (req, res) => {
    roomState.isOnAir = !roomState.isOnAir;
    logEvent('toggle on_air', `On-air indicator: ${roomState.isOnAir}`);
    broadcast({ type: 'TIMER_SYNC', state: { isOnAir: roomState.isOnAir } });
    res.json({ ok: true, message: `On-air status toggled (${roomState.isOnAir ? 'ON AIR' : 'OFF AIR'})` });
  });

  // Timers: Get All
  router.get('/get_all_timers', checkAuth, (req, res) => {
    res.json({
      ok: true,
      room_id: req.room_id,
      timers: roomState.timers
    });
  });

  // Timers: Get Single
  router.get('/get_timer', checkAuth, (req, res) => {
    const tId = req.query.timer_id || roomState.activeTimerId;
    const found = roomState.timers.find(t => t._id === tId) || roomState.timers[0];
    res.json({
      ok: true,
      timer: found
    });
  });

  // Messages: Get All
  router.get('/get_all_messages', checkAuth, (req, res) => {
    res.json({
      ok: true,
      messages: roomState.messages
    });
  });

  // Messages: Show Message
  router.get('/show_message', checkAuth, (req, res) => {
    const text = req.query.text || 'PERHATIAN';
    const color = req.query.color || 'default';
    const bold = req.query.bold === 'true' || true;
    roomState.flashMessage = {
      text,
      visible: true,
      color,
      bold
    };
    logEvent('show message', text);
    broadcast({
      type: 'FLASH_MESSAGE_DISPATCHED',
      message: text,
      color,
      bold
    });
    res.json({ ok: true, message: `Prompter message "${text}" displayed on stage confidence monitors` });
  });

  // Messages: Hide Message
  router.get('/hide_message', checkAuth, (req, res) => {
    roomState.flashMessage.visible = false;
    logEvent('hide message', 'Prompter message hidden');
    broadcast({ type: 'TIMER_SYNC', state: { flashMessage: { visible: false } } });
    res.json({ ok: true, message: 'Prompter message hidden' });
  });

  return router;
};
