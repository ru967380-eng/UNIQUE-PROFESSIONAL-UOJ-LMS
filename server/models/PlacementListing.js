const mongoose = require("mongoose");

const applicantSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    resumeUrl: { type: String, default: "" },
    coverNote: { type: String, default: "" },
    status: {
      type: String,
      enum: ["applied", "shortlisted", "interview", "rejected", "hired"],
      default: "applied",
    },
    appliedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const placementListingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true }, // job title
    company: { type: String, required: true },
    description: { type: String, default: "" },
    type: { type: String, enum: ["full_time", "part_time", "contract"], default: "full_time" },
    eligibility: { type: String, default: "" }, // free text e.g. "CGPA 3.0+, final year"
    departments: [{ type: String }], // [] = open to all departments
    salaryRange: { type: String, default: "" },
    location: { type: String, default: "" },
    applicationDeadline: { type: Date },
    isActive: { type: Boolean, default: true },
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    applicants: [applicantSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("PlacementListing", placementListingSchema);
