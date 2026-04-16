const express = require('express');
const router = express.Router();
const sharedBot = require('../services/shared-bot.service');

// POST /api/deploy/shared — start a shared bot session
router.post('/shared', async (req, res, next) => {
  try {
    const { phoneNumber } = req.body;
    if (!phoneNumber || !/^\+?[0-9]{7,15}$/.test(phoneNumber.trim())) {
      return res.status(400).json({ error: 'Valid phone number is required.' });
    }

    const deploySessionId = await sharedBot.startSession(phoneNumber.trim());
    res.json({
      deploySessionId,
      qrEndpoint: `/api/deploy/qr/${deploySessionId}`,
      statusEndpoint: `/api/deploy/status/${deploySessionId}`,
    });
  } catch (err) {
    if (err.message.includes('Maximum')) return res.status(503).json({ error: err.message });
    next(err);
  }
});

// GET /api/deploy/qr/:deploySessionId — SSE stream for QR code
router.get('/qr/:deploySessionId', (req, res) => {
  const { deploySessionId } = req.params;
  const session = sharedBot.getSession(deploySessionId);
  if (!session) return res.status(404).json({ error: 'Deploy session not found.' });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // disable nginx buffering
  res.flushHeaders();

  function send(data) {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  }

  // Send current QR immediately if available
  if (session.qrBuffer) send({ qr: session.qrBuffer });

  const unsubQR = sharedBot.onQR(deploySessionId, (qr) => {
    send({ qr });
  });

  const unsubConn = sharedBot.onConnected(deploySessionId, () => {
    send({ status: 'connected' });
    cleanup();
    res.end();
  });

  function cleanup() {
    unsubQR();
    unsubConn();
  }

  req.on('close', cleanup);
});

// GET /api/deploy/status/:deploySessionId
router.get('/status/:deploySessionId', (req, res) => {
  const session = sharedBot.getSession(req.params.deploySessionId);
  if (!session) return res.status(404).json({ error: 'Deploy session not found.' });
  res.json({ status: session.status });
});

// DELETE /api/deploy/session/:deploySessionId
router.delete('/session/:deploySessionId', (req, res) => {
  sharedBot.deleteSession(req.params.deploySessionId);
  res.json({ success: true });
});

module.exports = router;
