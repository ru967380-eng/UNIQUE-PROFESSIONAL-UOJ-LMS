const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    code: { type: String, required: true, unique: true },
    description: { type: String, default: "" },
    department: { type: String },
    creditHours: { type: Number, default: 3 },
    semester: { type: Number },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    chapters: [
      {
        title: String,
        topics: [String],
        notesUrl: String,
        videoUrl: String,
        pptUrl: String,
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Course", courseSchema);
