/**
 * Sigma MDX — Shared Bot Worker
 * Runs as a child process, manages a single Baileys session.
 * Communicates with parent via process.send({ type, data }).
 */

const path = require('path');
const fs = require('fs');
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} = require('@whiskeysockets/baileys');
const qrcode = require('qrcode');

const SESSION_DIR = process.env.SESSION_DIR || path.join(__dirname, '../../sessions/default');
const BOT_NAME    = process.env.BOT_NAME    || 'Sigma MDX';
const BOT_PREFIX  = process.env.BOT_PREFIX  || '!';
const OWNER_NUMBER = process.env.OWNER_NUMBER || '';

// Ensure session directory exists
fs.mkdirSync(SESSION_DIR, { recursive: true });

const COMMANDS = {
  ping: (sock, msg) => sock.sendMessage(msg.key.remoteJid, { text: '🏓 Pong!' }),
  help: (sock, msg) => sock.sendMessage(msg.key.remoteJid, {
    text: `*${BOT_NAME}*\nPrefix: \`${BOT_PREFIX}\`\n\nCommands:\n${BOT_PREFIX}ping\n${BOT_PREFIX}help`,
  }),
};

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: false,
    logger: { level: 'silent', trace() {}, debug() {}, info() {}, warn() {}, error() {}, fatal() {}, child() { return this; } },
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      const qrDataUrl = await qrcode.toDataURL(qr);
      process.send({ type: 'qr', data: qrDataUrl });
    }
    if (connection === 'open') {
      process.send({ type: 'connected' });
    }
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = code !== DisconnectReason.loggedOut;
      process.send({ type: 'disconnected', data: { code, shouldReconnect } });
      if (shouldReconnect) {
        setTimeout(startBot, 5000);
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue;

      const body =
        msg.message.conversation ||
        msg.message.extendedTextMessage?.text ||
        '';

      if (!body.startsWith(BOT_PREFIX)) continue;

      const [cmdName, ...args] = body.slice(BOT_PREFIX.length).trim().split(/\s+/);
      const handler = COMMANDS[cmdName.toLowerCase()];
      if (handler) {
        try {
          await handler(sock, msg, args);
        } catch (err) {
          console.error('[Worker] Command error:', err.message);
        }
      }
    }
  });
}

startBot().catch(err => {
  console.error('[Worker] Fatal error:', err.message);
  process.send({ type: 'disconnected', data: { error: err.message } });
  process.exit(1);
});
