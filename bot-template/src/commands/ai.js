const https = require('https');

async function queryAI(prompt) {
  // Uses a free AI endpoint — replace AI_API_KEY and endpoint as needed
  const apiKey = process.env.AI_API_KEY || '';
  const body = JSON.stringify({
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 300,
  });

  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'api.openai.com',
      path: '/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Content-Length': Buffer.byteLength(body),
      },
    }, (res) => {
      let data = '';
      res.on('data', c => { data += c; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed.choices?.[0]?.message?.content || 'No response.');
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function ai(sock, msg, args, config) {
  const prompt = args.join(' ');
  if (!prompt) {
    return sock.sendMessage(msg.key.remoteJid, {
      text: `Usage: ${config.prefix}ai <your question>`,
    });
  }

  await sock.sendMessage(msg.key.remoteJid, { text: '⏳ Thinking...' });

  try {
    const reply = await queryAI(prompt);
    await sock.sendMessage(msg.key.remoteJid, { text: reply });
  } catch {
    await sock.sendMessage(msg.key.remoteJid, { text: '❌ AI unavailable. Check your API key.' });
  }
}

module.exports = ai;
