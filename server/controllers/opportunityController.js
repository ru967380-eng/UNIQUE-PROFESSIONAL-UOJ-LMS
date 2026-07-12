const Internship = require("../models/Internship");
const PlacementListing = require("../models/PlacementListing");
const { notifyUsers } = require("../services/notificationService");
const User = require("../models/User");

/* ------------------------------- Internships ------------------------------ */

// @desc   Admin/teacher posts an internship opportunity
// @route  POST /api/internships
exports.createInternship = async (req, res) => {
  try {
    const { title, company, description, department, duration, stipend, location, applicationDeadline } = req.body;
    if (!title || !company) return res.status(400).json({ message: "Title and company are required" });

    const internship = await Internship.create({
      title,
      company,
      description,
      department: department || "",
      duration,
      stipend,
      location,
      applicationDeadline,
      postedBy: req.user._id,
    });

    // Notify students in-scope (all students, or just the target department)
    const studentFilter = { role: "student" };
    if (department) studentFilter.department = department;
    const students = await User.find(studentFilter).select("_id");
    await notifyUsers(students.map((s) => s._id.toString()), {
      type: "system",
      title: `New internship posted: ${title} at ${company}`,
      link: "/internships",
      relatedId: internship._id,
    });

    res.status(201).json({ message: "Internship posted", internship });
  } catch (err) {
    res.status(500).json({ message: "Error posting internship", error: err.message });
  }
};

// @desc   List active internships (students browse, admin sees all)
// @route  GET /api/internships
exports.getInternships = async (req, res) => {
  try {
    const filter = req.user.role === "student" ? { isActive: true } : {};
    const internships = await Internship.find(filter)
      .populate("postedBy", "name role")
      .sort({ createdAt: -1 });
    res.json({ internships });
  } catch (err) {
    res.status(500).json({ message: "Error fetching internships", error: err.message });
  }
};

// @desc   Student applies to an internship
// @route  POST /api/internships/:id/apply
exports.applyToInternship = async (req, res) => {
  try {
    const { resumeUrl, coverNote } = req.body;
    const internship = await Internship.findById(req.params.id);
    if (!internship) return res.status(404).json({ message: "Internship not found" });

    const alreadyApplied = internship.applicants.some((a) => a.student.toString() === req.user._id.toString());
    if (alreadyApplied) return res.status(409).json({ message: "You already applied to this internship" });

    internship.applicants.push({ student: req.user._id, resumeUrl, coverNote });
    await internship.save();

    res.status(201).json({ message: "Application submitted" });
  } catch (err) {
    res.status(500).json({ message: "Error applying", error: err.message });
  }
};

// @desc   Poster updates an applicant's status
// @route  PUT /api/internships/:id/applicants/:studentId
exports.updateInternshipApplicant = async (req, res) => {
  try {
    const { status } = req.body;
    const internship = await Internship.findById(req.params.id);
    if (!internship) return res.status(404).json({ message: "Internship not found" });

    const applicant = internship.applicants.find((a) => a.student.toString() === req.params.studentId);
    if (!applicant) return res.status(404).json({ message: "Applicant not found" });

    applicant.status = status;
    await internship.save();

    await notifyUsers([req.params.studentId], {
      type: "system",
      title: `Your internship application status: ${status}`,
      message: internship.title,
      link: "/internships",
    });

    res.json({ message: "Applicant status updated", applicant });
  } catch (err) {
    res.status(500).json({ message: "Error updating applicant", error: err.message });
  }
};

/* ---------------------------- Placement Listings --------------------------- */

// @desc   Admin/placement office posts a job listing
// @route  POST /api/placements
exports.createPlacementListing = async (req, res) => {
  try {
    const { title, company, description, type, eligibility, departments, salaryRange, location, applicationDeadline } =
      req.body;
    if (!title || !company) return res.status(400).json({ message: "Title and company are required" });

    const listing = await PlacementListing.create({
      title,
      company,
      description,
      type,
      eligibility,
      departments: departments || [],
      salaryRange,
      location,
      applicationDeadline,
      postedBy: req.user._id,
    });

    const studentFilter = { role: "student" };
    if (departments?.length) studentFilter.department = { $in: departments };
    const students = await User.find(studentFilter).select("_id");
    await notifyUsers(students.map((s) => s._id.toString()), {
      type: "system",
      title: `New job listing: ${title} at ${company}`,
      link: "/placements",
      relatedId: listing._id,
    });

    res.status(201).json({ message: "Placement listing posted", listing });
  } catch (err) {
    res.status(500).json({ message: "Error posting listing", error: err.message });
  }
};

// @desc   List active placement listings
// @route  GET /api/placements
exports.getPlacementListings = async (req, res) => {
  try {
    const filter = req.user.role === "student" ? { isActive: true } : {};
    const listings = await PlacementListing.find(filter)
      .populate("postedBy", "name role")
      .sort({ createdAt: -1 });
    res.json({ listings });
  } catch (err) {
    res.status(500).json({ message: "Error fetching listings", error: err.message });
  }
};

// @desc   Student applies to a placement listing
// @route  POST /api/placements/:id/apply
exports.applyToPlacementListing = async (req, res) => {
  try {
    const { resumeUrl, coverNote } = req.body;
    const listing = await PlacementListing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: "Listing not found" });

    const alreadyApplied = listing.applicants.some((a) => a.student.toString() === req.user._id.toString());
    if (alreadyApplied) return res.status(409).json({ message: "You already applied to this listing" });

    listing.applicants.push({ student: req.user._id, resumeUrl, coverNote });
    await listing.save();

    res.status(201).json({ message: "Application submitted" });
  } catch (err) {
    res.status(500).json({ message: "Error applying", error: err.message });
  }
};

// @desc   Poster updates an applicant's status
// @route  PUT /api/placements/:id/applicants/:studentId
exports.updatePlacementApplicant = async (req, res) => {
  try {
    const { status } = req.body;
    const listing = await PlacementListing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: "Listing not found" });

    const applicant = listing.applicants.find((a) => a.student.toString() === req.params.studentId);
    if (!applicant) return res.status(404).json({ message: "Applicant not found" });

    applicant.status = status;
    await listing.save();

    await notifyUsers([req.params.studentId], {
      type: "system",
      title: `Your application status: ${status}`,
      message: listing.title,
      link: "/placements",
    });

    res.json({ message: "Applicant status updated", applicant });
  } catch (err) {
    res.status(500).json({ message: "Error updating applicant", error: err.message });
  }
};
