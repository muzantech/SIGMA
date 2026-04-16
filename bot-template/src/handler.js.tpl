const config = require('./config');
const registry = require('./commands/_registry');

const LANG = {
  en: { unknown: 'Unknown command. Type {{PREFIX}}help for the list of commands.' },
  fr: { unknown: 'Commande inconnue. Tape {{PREFIX}}help pour voir les commandes.' },
  es: { unknown: 'Comando desconocido. Escribe {{PREFIX}}help para ver los comandos.' },
  ar: { unknown: 'أمر غير معروف. اكتب {{PREFIX}}help لعرض الأوامر.' },
};

const strings = LANG[config.language] || LANG.en;

async function handler(sock, msg) {
  const body =
    msg.message.conversation ||
    msg.message.extendedTextMessage?.text ||
    msg.message.imageMessage?.caption ||
    '';

  if (!body.startsWith(config.prefix)) return;

  const [rawCmd, ...args] = body.slice(config.prefix.length).trim().split(/\s+/);
  const cmdName = rawCmd.toLowerCase();

  const cmd = registry[cmdName];
  if (!cmd) {
    const reply = strings.unknown.replace('{{PREFIX}}', config.prefix);
    await sock.sendMessage(msg.key.remoteJid, { text: reply });
    return;
  }

  await cmd(sock, msg, args, config);
}

module.exports = handler;
