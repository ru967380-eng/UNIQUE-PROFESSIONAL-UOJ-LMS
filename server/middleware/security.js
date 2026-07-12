/**
 * Minimal security headers middleware (a hand-rolled subset of what
 * "helmet" provides), so we don't need to add a new dependency.
 */
function securityHeaders(req, res, next) {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("X-Frame-Options", "DENY");
  res.set("X-XSS-Protection", "0"); // modern browsers use CSP instead; explicit 0 avoids legacy bugs
  res.set("Referrer-Policy", "no-referrer-when-downgrade");
  res.set("Permissions-Policy", "geolocation=(), microphone=(), camera=()");
  next();
}

module.exports = securityHeaders;
