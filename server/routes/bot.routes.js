const express = require('express');
const router = express.Router();
const { validateBotConfig } = require('../middleware/validate');
const { generateBot } = require('../services/generator.service');
const { zipFileMap } = require('../services/zipper.service');
const { saveBotSession, getBotSession } = require('../utils/token-store');

// POST /api/bot/generate — validate config, generate files, store session
router.post('/generate', validateBotConfig, async (req, res, next) => {
  try {
    const fileMap = await generateBot(req.body);
    const sessionId = saveBotSession(fileMap, req.body);
    res.json({ sessionId, botName: req.body.botName });
  } catch (err) {
    next(err);
  }
});

// GET /api/bot/download/:sessionId — stream ZIP
router.get('/download/:sessionId', async (req, res, next) => {
  try {
    const session = getBotSession(req.params.sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found or expired.' });

    const zipBuffer = await zipFileMap(session.fileMap);
    const botName = (session.config.botName || 'bot').replace(/[^a-z0-9-]/gi, '-').toLowerCase();

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="sigma-mdx-${botName}.zip"`);
    res.setHeader('Content-Length', zipBuffer.length);
    res.end(zipBuffer);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
