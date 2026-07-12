const mongoose = require("mongoose");

const feedbackSchema = new mongoose.Schema(
  {
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    isAnonymous: { type: Boolean, default: false }, // hides submitter's identity from teachers (admin can still see)
    category: {
      type: String,
      enum: ["course", "teacher", "facility", "system", "general"],
      default: "general",
    },
    targetCourse: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null },
    targetTeacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5, default: null },
    status: { type: String, enum: ["open", "reviewed", "resolved"], default: "open" },
    response: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Feedback", feedbackSchema);
