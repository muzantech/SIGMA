// Auto-configured welcome message
const WELCOME_MSG = '{{WELCOME_MESSAGE}}';

async function welcome(sock, msg, _args, config) {
  // Can be called directly as a command or triggered by group-participants.update
  await sock.sendMessage(msg.key.remoteJid, {
    text: WELCOME_MSG || config.welcomeMessage || `Welcome! I am ${config.botName}.`,
  });
}

// Export the welcome message for use in connection event listeners
welcome.message = WELCOME_MSG;

module.exports = welcome;
