const https = require('https');

function fetchTTS(text, lang = 'en') {
  return new Promise((resolve, reject) => {
    const url = `https://api.sound.tts/?text=${encodeURIComponent(text)}&lang=${lang}`;
    // Fallback: Google TTS (unofficial, for demonstration)
    const gttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=${lang}&client=tw-ob`;

    https.get(gttsUrl, (res) => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    }).on('error', reject);
  });
}

async function tts(sock, msg, args, config) {
  const text = args.join(' ');
  if (!text) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: `Usage: ${config.prefix}tts <text>`,
    });
  }

  try {
    const audio = await fetchTTS(text, config.language || 'en');
    await sock.sendMessage(msg.key.remoteJid, {
      audio,
      mimetype: 'audio/mp4',
      ptt: true,
    });
  } catch {
    await sock.sendMessage(msg.key.remoteJid, { text: '❌ TTS failed. Try again.' });
  }
}

module.exports = tts;
