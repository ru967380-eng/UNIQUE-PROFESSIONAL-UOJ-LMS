const mongoose = require("mongoose");

const applicantSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    resumeUrl: { type: String, default: "" },
    coverNote: { type: String, default: "" },
    status: {
      type: String,
      enum: ["applied", "shortlisted", "rejected", "selected"],
      default: "applied",
    },
    appliedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const internshipSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    company: { type: String, required: true },
    description: { type: String, default: "" },
    department: { type: String, default: "" }, // "" = open to all departments
    duration: { type: String, default: "" }, // e.g. "8 weeks"
    stipend: { type: String, default: "" },
    location: { type: String, default: "" },
    applicationDeadline: { type: Date },
    isActive: { type: Boolean, default: true },
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    applicants: [applicantSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Internship", internshipSchema);
