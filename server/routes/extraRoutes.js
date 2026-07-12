const express = require("express");
const router = express.Router();
const { protect, requireRole } = require("../middleware/auth");

const {
  issueCertificate,
  getMyCertificates,
  getAllCertificates,
  verifyCertificate,
  deleteCertificate,
} = require("../controllers/certificateController");

const { createEvent, getMyEvents, updateEvent, deleteEvent } = require("../controllers/calendarController");

const {
  createInternship,
  getInternships,
  applyToInternship,
  updateInternshipApplicant,
  createPlacementListing,
  getPlacementListings,
  applyToPlacementListing,
  updatePlacementApplicant,
} = require("../controllers/opportunityController");

const { createProject, getMyProjects, updateProject, deleteProject } = require("../controllers/projectController");

const {
  createAlumniProfile,
  getAlumniDirectory,
  verifyAlumniProfile,
  updateAlumniProfile,
  deleteAlumniProfile,
} = require("../controllers/alumniController");

const { submitFeedback, getMyFeedback, getAllFeedback, respondToFeedback } = require("../controllers/feedbackController");

const {
  submitComplaint,
  getMyComplaints,
  getAllComplaints,
  updateComplaint,
} = require("../controllers/complaintController");

router.use(protect);

// Certificates
router.get("/certificates/mine", getMyCertificates);
router.get("/certificates/verify/:code", verifyCertificate);
router.get("/certificates", requireRole("admin", "superadmin", "teacher"), getAllCertificates);
router.post("/certificates", requireRole("admin", "superadmin", "teacher"), issueCertificate);
router.delete("/certificates/:id", requireRole("admin", "superadmin"), deleteCertificate);

// Academic calendar / events
router.get("/events", getMyEvents);
router.post("/events", requireRole("admin", "superadmin", "teacher"), createEvent);
router.put("/events/:id", requireRole("admin", "superadmin", "teacher"), updateEvent);
router.delete("/events/:id", requireRole("admin", "superadmin", "teacher"), deleteEvent);

// Internships
router.get("/internships", getInternships);
router.post("/internships", requireRole("admin", "superadmin", "teacher"), createInternship);
router.post("/internships/:id/apply", requireRole("student"), applyToInternship);
router.put(
  "/internships/:id/applicants/:studentId",
  requireRole("admin", "superadmin", "teacher"),
  updateInternshipApplicant
);

// Placement portal
router.get("/placements", getPlacementListings);
router.post("/placements", requireRole("admin", "superadmin"), createPlacementListing);
router.post("/placements/:id/apply", requireRole("student"), applyToPlacementListing);
router.put("/placements/:id/applicants/:studentId", requireRole("admin", "superadmin"), updatePlacementApplicant);

// Project management
router.get("/projects", getMyProjects);
router.post("/projects", requireRole("student", "teacher", "admin", "superadmin"), createProject);
router.put("/projects/:id", updateProject);
router.delete("/projects/:id", deleteProject);

// Alumni portal
router.get("/alumni", getAlumniDirectory);
router.post("/alumni", createAlumniProfile);
router.put("/alumni/:id", updateAlumniProfile);
router.put("/alumni/:id/verify", requireRole("admin", "superadmin"), verifyAlumniProfile);
router.delete("/alumni/:id", requireRole("admin", "superadmin"), deleteAlumniProfile);

// Feedback system
router.get("/feedback/mine", getMyFeedback);
router.post("/feedback", submitFeedback);
router.get("/feedback", requireRole("admin", "superadmin", "teacher"), getAllFeedback);
router.put("/feedback/:id", requireRole("admin", "superadmin"), respondToFeedback);

// Complaint system
router.get("/complaints/mine", getMyComplaints);
router.post("/complaints", submitComplaint);
router.get("/complaints", requireRole("admin", "superadmin"), getAllComplaints);
router.put("/complaints/:id", requireRole("admin", "superadmin"), updateComplaint);

module.exports = router;
