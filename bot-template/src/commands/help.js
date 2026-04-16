async function help(sock, msg, _args, config) {
  const cmdList = config.enabledCommands
    .map(c => `  ${config.prefix}${c}`)
    .join('\n');

  const text = [
    `*${config.botName}*`,
    `_${config.description || 'WhatsApp Bot'}_`,
    '',
    `*Prefix:* \`${config.prefix}\``,
    `*Owner:* ${config.ownerName}`,
    '',
    '*Commands:*',
    cmdList,
    '',
    '_Powered by Sigma MDX — by Muzan Sigma_',
  ].join('\n');

  await sock.sendMessage(msg.key.remoteJid, { text });
}

module.exports = help;
