const mongoose = require("mongoose");

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // Audience targeting: leave arrays empty to mean "everyone"
    audienceRoles: [{ type: String }], // e.g. ["student"], ["teacher"], [] = all roles
    department: { type: String, default: "" }, // restrict to one department, "" = all
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null }, // restrict to one course
    priority: { type: String, enum: ["low", "normal", "high", "urgent"], default: "normal" },
    attachments: [{ name: String, url: String }],
    pinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Announcement", announcementSchema);
