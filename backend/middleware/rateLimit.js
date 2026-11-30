export function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 60 } = {}) {
  const clients = new Map()
  return (req, res, next) => {
    const now = Date.now()
    const key = req.ip || req.socket.remoteAddress || 'unknown'
    let entry = clients.get(key)
    if (!entry || now >= entry.resetAt) { entry = { count: 0, resetAt: now + windowMs }; clients.set(key, entry) }
    entry.count += 1
    res.set('RateLimit-Limit', String(max))
    res.set('RateLimit-Remaining', String(Math.max(0, max - entry.count)))
    res.set('RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)))
    if (entry.count > max) return res.status(429).json({ success: false, code: 'RATE_LIMITED', error: 'Too many requests. Please wait a little and try again.' })
    if (clients.size > 5000) for (const [client, value] of clients) if (now >= value.resetAt) clients.delete(client)
    next()
  }
}
