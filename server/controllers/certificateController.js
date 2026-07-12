const Certificate = require("../models/Certificate");
const { notifyUser } = require("../services/notificationService");

// @desc   Admin/teacher issues a certificate to a student
// @route  POST /api/certificates
exports.issueCertificate = async (req, res) => {
  try {
    const { student, title, description, type, certificateUrl } = req.body;
    if (!student || !title) {
      return res.status(400).json({ message: "Student and title are required" });
    }

    const certificate = await Certificate.create({
      student,
      title,
      description,
      type,
      certificateUrl,
      issuedBy: req.user._id,
    });

    await notifyUser(student, {
      type: "system",
      title: "A new certificate has been issued to you",
      message: title,
      link: "/certificates",
      relatedId: certificate._id,
    });

    res.status(201).json({ message: "Certificate issued", certificate });
  } catch (err) {
    res.status(500).json({ message: "Error issuing certificate", error: err.message });
  }
};

// @desc   Student: view their own certificates
// @route  GET /api/certificates/mine
exports.getMyCertificates = async (req, res) => {
  try {
    const certificates = await Certificate.find({ student: req.user._id })
      .populate("issuedBy", "name role")
      .sort({ issueDate: -1 });
    res.json({ certificates });
  } catch (err) {
    res.status(500).json({ message: "Error fetching certificates", error: err.message });
  }
};

// @desc   Admin: list all issued certificates, optional student filter
// @route  GET /api/certificates?student=
exports.getAllCertificates = async (req, res) => {
  try {
    const filter = {};
    if (req.query.student) filter.student = req.query.student;

    const certificates = await Certificate.find(filter)
      .populate("student", "name rollNumber email")
      .populate("issuedBy", "name role")
      .sort({ createdAt: -1 });
    res.json({ certificates });
  } catch (err) {
    res.status(500).json({ message: "Error fetching certificates", error: err.message });
  }
};

// @desc   Public-ish verification: check a certificate's authenticity by code
//         (still requires login, but any role can verify)
// @route  GET /api/certificates/verify/:code
exports.verifyCertificate = async (req, res) => {
  try {
    const certificate = await Certificate.findOne({ verificationCode: req.params.code })
      .populate("student", "name rollNumber")
      .populate("issuedBy", "name role");

    if (!certificate) {
      return res.status(404).json({ valid: false, message: "No certificate found with this verification code" });
    }
    res.json({ valid: true, certificate });
  } catch (err) {
    res.status(500).json({ message: "Error verifying certificate", error: err.message });
  }
};

// @desc   Admin: revoke/delete a certificate
// @route  DELETE /api/certificates/:id
exports.deleteCertificate = async (req, res) => {
  try {
    const certificate = await Certificate.findByIdAndDelete(req.params.id);
    if (!certificate) return res.status(404).json({ message: "Certificate not found" });
    res.json({ message: "Certificate revoked" });
  } catch (err) {
    res.status(500).json({ message: "Error revoking certificate", error: err.message });
  }
};
