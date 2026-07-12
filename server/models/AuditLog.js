const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    userEmail: { type: String, default: "" },
    role: { type: String, default: "" },
    action: { type: String, required: true }, // e.g. "CREATE_USER", "DELETE_COURSE", "LOGIN"
    method: { type: String, default: "" },
    path: { type: String, default: "" },
    statusCode: { type: Number, default: 0 },
    ip: { type: String, default: "" },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

// Auto-expire logs after 180 days to keep the collection lean (adjust as needed)
auditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 180 });

module.exports = mongoose.model("AuditLog", auditLogSchema);
