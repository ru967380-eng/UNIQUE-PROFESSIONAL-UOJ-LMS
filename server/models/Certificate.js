const mongoose = require("mongoose");
const crypto = require("crypto");

const certificateSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true }, // e.g. "Certificate of Completion - Data Structures"
    description: { type: String, default: "" },
    type: {
      type: String,
      enum: ["completion", "achievement", "participation", "internship", "merit", "other"],
      default: "completion",
    },
    issueDate: { type: Date, default: Date.now },
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    certificateUrl: { type: String, default: "" }, // link to generated/uploaded PDF, if any
    verificationCode: { type: String, unique: true },
  },
  { timestamps: true }
);

certificateSchema.pre("validate", function (next) {
  if (!this.verificationCode) {
    this.verificationCode = crypto.randomBytes(6).toString("hex").toUpperCase();
  }
  next();
});

module.exports = mongoose.model("Certificate", certificateSchema);
