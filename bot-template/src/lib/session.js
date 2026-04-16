const path = require('path');
const { useMultiFileAuthState } = require('@whiskeysockets/baileys');

const AUTH_DIR = path.join(__dirname, '../../auth_state');

async function getAuthState() {
  return useMultiFileAuthState(AUTH_DIR);
}

module.exports = { getAuthState, AUTH_DIR };
