const express = require('express');
const chatRouter = require('./chat');
const authRouter = require('./auth');
const conversationsRouter = require('./conversations');
const { getConnection } = require('../db');

const router = express.Router();

router.get('/health', (req, res) => {
  const states = ['Disconnected', 'Connected', 'Connecting', 'Disconnecting'];
  res.json({
    ok: true,
    service: 'dream-chat',
    database: states[getConnection().readyState] || 'Unknown'
  });
});

// The standalone app mounted these at /api/status, /api/chat,
// /api/auth/*, and /api/conversations/*. On the main site they live
// under /api/dreams/* so they can never collide with the main site's
// own /api/auth accounts. Handlers and behavior are unchanged.
router.use('/', chatRouter);
router.use('/auth', authRouter);
router.use('/conversations', conversationsRouter);

module.exports = router;
