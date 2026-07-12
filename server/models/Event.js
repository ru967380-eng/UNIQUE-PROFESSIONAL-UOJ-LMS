const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    type: {
      type: String,
      enum: ["academic", "exam", "holiday", "event", "deadline", "meeting"],
      default: "event",
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date }, // omit for single-day events
    department: { type: String, default: "" }, // "" = university-wide
    audienceRoles: [{ type: String }], // [] = everyone
    location: { type: String, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

eventSchema.index({ startDate: 1 });

module.exports = mongoose.model("Event", eventSchema);
