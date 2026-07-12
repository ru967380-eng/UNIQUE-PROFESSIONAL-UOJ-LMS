const mongoose = require("mongoose");

const courseResultSchema = new mongoose.Schema(
  {
    courseName: { type: String, required: true },
    courseCode: { type: String, default: "" },
    creditHours: { type: Number, default: 3 },
    marksObtained: { type: Number, default: 0 },
    totalMarks: { type: Number, default: 100 },
    grade: { type: String, default: "" },
    gradePoints: { type: Number, default: 0 },
  },
  { _id: false }
);

const resultSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    semester: { type: Number, required: true },
    department: { type: String, default: "" },
    program: { type: String, default: "" },
    session: { type: String, default: "" },
    courses: [courseResultSchema],
    gpa: { type: Number, default: 0 },
    cgpa: { type: Number, default: 0 },
    remarks: { type: String, default: "" },
    // draft = saved but not yet visible to the student, published = student can see it
    status: { type: String, enum: ["draft", "published"], default: "published" },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

// One result per student per semester
resultSchema.index({ student: 1, semester: 1 }, { unique: true });

module.exports = mongoose.model("Result", resultSchema);
