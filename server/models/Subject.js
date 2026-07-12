const mongoose = require("mongoose");

const subjectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
    semester: { type: Number, required: true },
    creditHours: { type: Number, default: 3 },
    isLab: { type: Boolean, default: false },
    prerequisites: [{ type: mongoose.Schema.Types.ObjectId, ref: "Subject" }],
    syllabus: { type: String, default: "" }, // free text or URL to syllabus doc
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null }, // linked live course, if any
  },
  { timestamps: true }
);

module.exports = mongoose.model("Subject", subjectSchema);
