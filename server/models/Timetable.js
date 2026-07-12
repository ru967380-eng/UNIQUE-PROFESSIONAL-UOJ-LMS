const mongoose = require("mongoose");

const slotSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      required: true,
    },
    startTime: { type: String, required: true }, // "09:00"
    endTime: { type: String, required: true }, // "10:30"
    subject: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    room: { type: String, default: "" },
    type: { type: String, enum: ["lecture", "lab", "exam"], default: "lecture" },
  },
  { _id: true }
);

const timetableSchema = new mongoose.Schema(
  {
    department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
    semester: { type: Number, required: true },
    session: { type: String, default: "" },
    slots: [slotSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

timetableSchema.index({ department: 1, semester: 1, session: 1 }, { unique: true });

module.exports = mongoose.model("Timetable", timetableSchema);
