const mongoose = require("mongoose");

const semesterSchema = new mongoose.Schema(
  {
    number: { type: Number, required: true }, // e.g. 1, 2, 3...
    name: { type: String, default: "" }, // e.g. "Fall 2026"
    department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
    session: { type: String, default: "" }, // e.g. "2026-2030"
    startDate: { type: Date },
    endDate: { type: Date },
    status: { type: String, enum: ["upcoming", "active", "completed"], default: "upcoming" },
  },
  { timestamps: true }
);

semesterSchema.index({ number: 1, department: 1, session: 1 }, { unique: true });

module.exports = mongoose.model("Semester", semesterSchema);
