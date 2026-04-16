// {{PLATFORM_CREDIT}}
// Generated: {{CREATED_AT}}
require('dotenv').config();

module.exports = {
  botName:         process.env.BOT_NAME    || '{{BOT_NAME}}',
  prefix:          process.env.BOT_PREFIX  || '{{BOT_PREFIX}}',
  ownerNumber:     process.env.OWNER_NUMBER || '{{OWNER_NUMBER}}',
  ownerName:       process.env.OWNER_NAME  || '{{OWNER_NAME}}',
  description:     '{{BOT_DESCRIPTION}}',
  welcomeMessage:  '{{WELCOME_MESSAGE}}',
  language:        process.env.BOT_LANGUAGE || '{{BOT_LANGUAGE}}',
  enabledCommands: {{ENABLED_COMMANDS_LIST}},
  createdAt:       '{{CREATED_AT}}',
};
