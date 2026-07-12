const mongoose = require("mongoose");
const crypto = require("crypto");

const liveClassSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    roomId: { type: String, unique: true },
    scheduledFor: { type: Date, required: true },
    status: { type: String, enum: ["scheduled", "live", "ended"], default: "scheduled" },
    startedAt: { type: Date },
    endedAt: { type: Date },
  },
  { timestamps: true }
);

liveClassSchema.pre("validate", function (next) {
  if (!this.roomId) {
    this.roomId = "room-" + crypto.randomBytes(6).toString("hex");
  }
  next();
});

module.exports = mongoose.model("LiveClass", liveClassSchema);
