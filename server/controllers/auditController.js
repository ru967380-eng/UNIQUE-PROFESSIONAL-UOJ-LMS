const AuditLog = require("../models/AuditLog");

// @desc   Admin: view audit logs (recent actions across the system)
// @route  GET /api/admin/audit-logs?user=&action=&from=&to=&limit=
exports.getAuditLogs = async (req, res) => {
  try {
    const filter = {};
    if (req.query.user) filter.user = req.query.user;
    if (req.query.action) filter.action = new RegExp(req.query.action, "i");
    if (req.query.from || req.query.to) {
      filter.createdAt = {};
      if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
      if (req.query.to) filter.createdAt.$lte = new Date(req.query.to);
    }

    const limit = Math.min(Number(req.query.limit) || 100, 500);

    const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(limit);
    res.json({ logs, count: logs.length });
  } catch (err) {
    res.status(500).json({ message: "Error fetching audit logs", error: err.message });
  }
};
