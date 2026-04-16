const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  DisconnectReason,
} = require('@whiskeysockets/baileys');
const path = require('path');
const logger = require('./logger');

const AUTH_DIR = path.join(__dirname, '../../auth_state');

async function connectToWhatsApp(onMessage) {
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: true,
    logger,
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = code !== DisconnectReason.loggedOut;
      logger.info(`Connection closed (code: ${code}). Reconnecting: ${shouldReconnect}`);
      if (shouldReconnect) setTimeout(() => connectToWhatsApp(onMessage), 5000);
    } else if (connection === 'open') {
      logger.info('WhatsApp connected!');
    }
  });

  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (type === 'notify') onMessage(sock, messages);
  });

  return sock;
}

module.exports = { connectToWhatsApp };
