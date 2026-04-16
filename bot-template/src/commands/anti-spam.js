// Anti-spam middleware — rate limits repeated messages per user
const cooldowns = new Map();
const COOLDOWN_MS = 3000; // 3 seconds between commands
const MAX_VIOLATIONS = 3;
const violations = new Map();

function checkSpam(userId) {
  const now = Date.now();
  const last = cooldowns.get(userId) || 0;

  if (now - last < COOLDOWN_MS) {
    const v = (violations.get(userId) || 0) + 1;
    violations.set(userId, v);
    return v;
  }

  cooldowns.set(userId, now);
  violations.delete(userId);
  return 0;
}

// This is not a command — it's a middleware exported for use in handler.js
module.exports = { checkSpam, COOLDOWN_MS, MAX_VIOLATIONS };
