const mongoose = require("mongoose");

const alumniProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }, // linked if they still have an account
    name: { type: String, required: true },
    email: { type: String, required: true },
    graduationYear: { type: Number, required: true },
    department: { type: String, default: "" },
    degreeProgram: { type: String, default: "" },
    currentCompany: { type: String, default: "" },
    currentPosition: { type: String, default: "" },
    linkedIn: { type: String, default: "" },
    bio: { type: String, default: "" },
    isVerified: { type: Boolean, default: false }, // admin-approved before showing in the public directory
  },
  { timestamps: true }
);

module.exports = mongoose.model("AlumniProfile", alumniProfileSchema);
