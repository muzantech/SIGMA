// {{BOT_NAME}} — WhatsApp Bot
// {{PLATFORM_CREDIT}}
// Created: {{CREATED_AT}}

const fs = require('fs');
const path = require('path');
const config = require('./config');
const { connectToWhatsApp } = require('./lib/baileys-connect');
const handler = require('./handler');

// Print banner
try {
  const banner = fs.readFileSync(path.join(__dirname, '../assets/banner.txt'), 'utf8');
  console.log(banner);
} catch (_) {}

console.log(`Starting ${config.botName}...`);
console.log(`Prefix: ${config.prefix} | Owner: ${config.ownerName}`);
console.log(`Commands: ${config.enabledCommands.join(', ')}`);
console.log('');

connectToWhatsApp(async (sock, messages) => {
  for (const msg of messages) {
    if (!msg.message || msg.key.fromMe) continue;
    try {
      await handler(sock, msg);
    } catch (err) {
      console.error('[Handler Error]', err.message);
    }
  }
}).catch(err => {
  console.error('[Fatal]', err.message);
  process.exit(1);
});
