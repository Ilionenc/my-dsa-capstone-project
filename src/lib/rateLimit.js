export function createRateLimiter({ limit, windowMs, clock = () => Date.now() } = {}) {
  if (!Number.isSafeInteger(limit) || limit < 1 || !Number.isSafeInteger(windowMs) || windowMs < 1) {
    throw new TypeError('Rate limit and window must be positive whole numbers.');
  }
  const clients = new Map();
  return function allow(ip) {
    const key = typeof ip === 'string' && ip ? ip : 'unknown';
    const now = clock();
    let entry = clients.get(key);
    if (!entry || now - entry.startedAt >= windowMs) {
      if (!entry && clients.size >= 10_000) {
        for (const [clientIp, client] of clients) {
          if (now - client.startedAt >= windowMs) clients.delete(clientIp);
        }
        if (clients.size >= 10_000) return false;
      }
      entry = { startedAt: now, count: 0 };
      clients.set(key, entry);
    }
    entry.count += 1;
    return entry.count <= limit;
  };
}
