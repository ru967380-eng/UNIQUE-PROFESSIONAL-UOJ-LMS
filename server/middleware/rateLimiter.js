/**
 * Lightweight in-memory rate limiter (no extra dependency required).
 * Good enough for a single-instance deployment. For a multi-instance
 * deployment behind a load balancer, swap this for a Redis-backed limiter.
 */
function rateLimiter({ windowMs = 15 * 60 * 1000, max = 100, message = "Too many requests, please try again later." } = {}) {
  const hits = new Map(); // key: ip+route -> { count, resetAt }

  // Periodically clean up expired entries so the map doesn't grow forever
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, windowMs).unref();

  return (req, res, next) => {
    const key = `${req.ip}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    let entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;

    if (entry.count > max) {
      const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
      res.set("Retry-After", String(retryAfterSec));
      return res.status(429).json({ message });
    }

    next();
  };
}

// A stricter limiter for sensitive auth endpoints (login, register, forgot-password)
const authLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Too many attempts. Please wait 15 minutes and try again.",
});

// A general-purpose limiter for the rest of the API
const generalLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 500,
});

module.exports = { rateLimiter, authLimiter, generalLimiter };
