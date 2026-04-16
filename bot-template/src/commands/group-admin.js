async function isAdmin(sock, jid, userId) {
  const meta = await sock.groupMetadata(jid);
  return meta.participants.some(p => p.id === userId && (p.admin === 'admin' || p.admin === 'superadmin'));
}

async function group(sock, msg, args, config) {
  const jid = msg.key.remoteJid;
  if (!jid.endsWith('@g.us')) {
    return sock.sendMessage(jid, { text: '❌ This command only works in groups.' });
  }

  const sender = msg.key.participant || msg.key.remoteJid;
  const botId = sock.user.id.replace(/:.*/, '') + '@s.whatsapp.net';
  const subCmd = (args[0] || '').toLowerCase();

  const botIsAdmin = await isAdmin(sock, jid, botId);
  if (!botIsAdmin) {
    return sock.sendMessage(jid, { text: '❌ I need admin privileges to do this.' });
  }

  const senderIsAdmin = await isAdmin(sock, jid, sender);
  if (!senderIsAdmin && sender !== config.ownerNumber + '@s.whatsapp.net') {
    return sock.sendMessage(jid, { text: '❌ Only admins can use group commands.' });
  }

  const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
  const target = mentioned[0] || (args[1] ? args[1].replace(/[^0-9]/g, '') + '@s.whatsapp.net' : null);

  if (!target && ['kick', 'add', 'promote', 'demote'].includes(subCmd)) {
    return sock.sendMessage(jid, { text: `Usage: ${config.prefix}group ${subCmd} @user` });
  }

  try {
    if (subCmd === 'kick') {
      await sock.groupParticipantsUpdate(jid, [target], 'remove');
      await sock.sendMessage(jid, { text: '✅ User removed.' });
    } else if (subCmd === 'add') {
      await sock.groupParticipantsUpdate(jid, [target], 'add');
      await sock.sendMessage(jid, { text: '✅ User added.' });
    } else if (subCmd === 'promote') {
      await sock.groupParticipantsUpdate(jid, [target], 'promote');
      await sock.sendMessage(jid, { text: '✅ User promoted to admin.' });
    } else if (subCmd === 'demote') {
      await sock.groupParticipantsUpdate(jid, [target], 'demote');
      await sock.sendMessage(jid, { text: '✅ User demoted.' });
    } else if (subCmd === 'mute') {
      await sock.groupSettingUpdate(jid, 'announcement');
      await sock.sendMessage(jid, { text: '🔇 Group muted (only admins can send).' });
    } else if (subCmd === 'unmute') {
      await sock.groupSettingUpdate(jid, 'not_announcement');
      await sock.sendMessage(jid, { text: '🔊 Group unmuted.' });
    } else {
      await sock.sendMessage(jid, {
        text: `*Group Commands:*\n${config.prefix}group kick @user\n${config.prefix}group add @user\n${config.prefix}group promote @user\n${config.prefix}group demote @user\n${config.prefix}group mute\n${config.prefix}group unmute`,
      });
    }
  } catch (err) {
    await sock.sendMessage(jid, { text: '❌ Action failed: ' + err.message });
  }
}

module.exports = group;
