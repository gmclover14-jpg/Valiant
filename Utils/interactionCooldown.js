const cooldowns = new Map();

function buildKey(scope, id) {
  return `${scope}:${id}`;
}

function isOnCooldown({ scope, id, cooldownMs }) {
  const key = buildKey(scope, id);
  const now = Date.now();
  const until = cooldowns.get(key) || 0;
  if (until > now) {
    return { active: true, remainingMs: until - now };
  }
  cooldowns.set(key, now + cooldownMs);
  return { active: false, remainingMs: 0 };
}

function clearCooldown(scope, id) {
  cooldowns.delete(buildKey(scope, id));
}

module.exports = { isOnCooldown, clearCooldown };