const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: "" },
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
    supervisor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // teacher
    department: { type: String, default: "" },
    semester: { type: Number },
    status: {
      type: String,
      enum: ["proposed", "approved", "ongoing", "completed", "rejected"],
      default: "proposed",
    },
    repoUrl: { type: String, default: "" },
    demoUrl: { type: String, default: "" },
    grade: { type: String, default: "" },
    milestones: [
      {
        title: String,
        dueDate: Date,
        completed: { type: Boolean, default: false },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Project", projectSchema);
