const AuditLog = require("../models/AuditLog");

/**
 * Logs write operations (POST/PUT/PATCH/DELETE) made by authenticated users
 * to the AuditLog collection. Attach after `protect` so req.user is set.
 * Failing to write an audit log never blocks the request.
 */
function auditLogger(actionLabel) {
  return (req, res, next) => {
    res.on("finish", () => {
      if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) return;

      AuditLog.create({
        user: req.user ? req.user._id : null,
        userEmail: req.user ? req.user.email : "",
        role: req.user ? req.user.role : "",
        action: actionLabel || `${req.method} ${req.path}`,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        ip: req.ip,
        meta: { body: sanitizeBody(req.body) },
      }).catch((err) => console.error("Audit log write failed:", err.message));
    });
    next();
  };
}

// Strip sensitive fields before persisting request bodies to the audit log
function sanitizeBody(body = {}) {
  const clone = { ...body };
  delete clone.password;
  delete clone.newPassword;
  delete clone.token;
  return clone;
}

module.exports = auditLogger;
