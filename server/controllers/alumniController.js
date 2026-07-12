const AlumniProfile = require("../models/AlumniProfile");

// @desc   Submit/create an alumni profile (self-service or admin-added)
// @route  POST /api/alumni
exports.createAlumniProfile = async (req, res) => {
  try {
    const { name, email, graduationYear, department, degreeProgram, currentCompany, currentPosition, linkedIn, bio } =
      req.body;
    if (!name || !email || !graduationYear) {
      return res.status(400).json({ message: "Name, email and graduation year are required" });
    }

    const isAdmin = ["admin", "superadmin"].includes(req.user.role);

    const profile = await AlumniProfile.create({
      user: req.user.role === "student" || req.user.role === "teacher" ? req.user._id : null,
      name,
      email,
      graduationYear,
      department,
      degreeProgram,
      currentCompany,
      currentPosition,
      linkedIn,
      bio,
      isVerified: isAdmin, // admin-created profiles are auto-verified
    });

    res.status(201).json({ message: "Alumni profile submitted", profile });
  } catch (err) {
    res.status(500).json({ message: "Error creating alumni profile", error: err.message });
  }
};

// @desc   Browse the alumni directory (verified profiles only, unless admin)
// @route  GET /api/alumni?department=&graduationYear=
exports.getAlumniDirectory = async (req, res) => {
  try {
    const filter = ["admin", "superadmin"].includes(req.user.role) ? {} : { isVerified: true };
    if (req.query.department) filter.department = req.query.department;
    if (req.query.graduationYear) filter.graduationYear = req.query.graduationYear;

    const profiles = await AlumniProfile.find(filter).sort({ graduationYear: -1, name: 1 });
    res.json({ profiles });
  } catch (err) {
    res.status(500).json({ message: "Error fetching alumni directory", error: err.message });
  }
};

// @desc   Admin: verify/approve an alumni profile before it appears publicly
// @route  PUT /api/alumni/:id/verify
exports.verifyAlumniProfile = async (req, res) => {
  try {
    const profile = await AlumniProfile.findByIdAndUpdate(req.params.id, { isVerified: true }, { new: true });
    if (!profile) return res.status(404).json({ message: "Profile not found" });
    res.json({ message: "Alumni profile verified", profile });
  } catch (err) {
    res.status(500).json({ message: "Error verifying profile", error: err.message });
  }
};

// @desc   Update own alumni profile
// @route  PUT /api/alumni/:id
exports.updateAlumniProfile = async (req, res) => {
  try {
    const profile = await AlumniProfile.findById(req.params.id);
    if (!profile) return res.status(404).json({ message: "Profile not found" });

    const isOwner = profile.user && profile.user.toString() === req.user._id.toString();
    const isAdmin = ["admin", "superadmin"].includes(req.user.role);
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "You can only edit your own alumni profile" });
    }

    Object.assign(profile, req.body);
    if (!isAdmin) profile.isVerified = false; // re-verification needed after a self-edit
    await profile.save();

    res.json({ message: "Profile updated", profile });
  } catch (err) {
    res.status(500).json({ message: "Error updating profile", error: err.message });
  }
};

// @desc   Admin: remove an alumni profile
// @route  DELETE /api/alumni/:id
exports.deleteAlumniProfile = async (req, res) => {
  try {
    const profile = await AlumniProfile.findByIdAndDelete(req.params.id);
    if (!profile) return res.status(404).json({ message: "Profile not found" });
    res.json({ message: "Profile deleted" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting profile", error: err.message });
  }
};
