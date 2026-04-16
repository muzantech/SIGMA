async function sticker(sock, msg) {
  const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  const imageMsg = msg.message?.imageMessage || quoted?.imageMessage;

  if (!imageMsg) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: '❌ Reply to an image with !sticker to convert it.',
    });
  }

  try {
    const buffer = await sock.downloadMediaMessage({ message: { imageMessage: imageMsg } });
    await sock.sendMessage(msg.key.remoteJid, {
      sticker: buffer,
    });
  } catch (err) {
    await sock.sendMessage(msg.key.remoteJid, { text: '❌ Failed to create sticker.' });
  }
}

module.exports = sticker;
