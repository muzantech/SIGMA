async function ping(sock, msg) {
  const start = Date.now();
  await sock.sendMessage(msg.key.remoteJid, { text: '🏓 Pong! `' + (Date.now() - start) + 'ms`' });
}

module.exports = ping;
