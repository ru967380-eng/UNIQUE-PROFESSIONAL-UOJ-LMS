const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: [
        "announcement",
        "message",
        "forum_reply",
        "assignment",
        "grade",
        "result",
        "attendance",
        "fee",
        "quiz",
        "system",
      ],
      default: "system",
    },
    title: { type: String, required: true },
    message: { type: String, default: "" },
    link: { type: String, default: "" }, // client-side route to open when clicked
    relatedId: { type: mongoose.Schema.Types.ObjectId, default: null },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
