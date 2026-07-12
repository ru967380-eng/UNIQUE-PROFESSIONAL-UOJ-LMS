const Complaint = require("../models/Complaint");
const { notifyUser } = require("../services/notificationService");

// @desc   Submit a complaint
// @route  POST /api/complaints
exports.submitComplaint = async (req, res) => {
  try {
    const { category, subject, description, priority, isAnonymous } = req.body;
    if (!subject || !description) {
      return res.status(400).json({ message: "Subject and description are required" });
    }

    const complaint = await Complaint.create({
      submittedBy: req.user._id,
      isAnonymous: !!isAnonymous,
      category,
      subject,
      description,
      priority,
    });

    res.status(201).json({ message: "Complaint submitted. The admin office will review it.", complaint });
  } catch (err) {
    res.status(500).json({ message: "Error submitting complaint", error: err.message });
  }
};

// @desc   View my own submitted complaints and their status
// @route  GET /api/complaints/mine
exports.getMyComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find({ submittedBy: req.user._id }).sort({ createdAt: -1 });
    res.json({ complaints });
  } catch (err) {
    res.status(500).json({ message: "Error fetching complaints", error: err.message });
  }
};

// @desc   Admin: view all complaints (identity hidden if anonymous)
// @route  GET /api/complaints?category=&status=&priority=
exports.getAllComplaints = async (req, res) => {
  try {
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;

    const complaints = await Complaint.find(filter)
      .populate("submittedBy", "name role email")
      .populate("assignedTo", "name")
      .sort({ createdAt: -1 });

    const sanitized = complaints.map((c) => {
      const obj = c.toObject();
      if (obj.isAnonymous) obj.submittedBy = null;
      return obj;
    });

    res.json({ complaints: sanitized });
  } catch (err) {
    res.status(500).json({ message: "Error fetching complaints", error: err.message });
  }
};

// @desc   Admin: assign, update status, or add resolution notes
// @route  PUT /api/complaints/:id
exports.updateComplaint = async (req, res) => {
  try {
    const { status, assignedTo, resolutionNotes, priority } = req.body;
    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      {
        ...(status && { status }),
        ...(assignedTo !== undefined && { assignedTo }),
        ...(resolutionNotes !== undefined && { resolutionNotes }),
        ...(priority && { priority }),
      },
      { new: true }
    );
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    if (status && !complaint.isAnonymous) {
      await notifyUser(complaint.submittedBy, {
        type: "system",
        title: `Your complaint status: ${status}`,
        message: complaint.subject,
        link: "/complaints",
      });
    }

    res.json({ message: "Complaint updated", complaint });
  } catch (err) {
    res.status(500).json({ message: "Error updating complaint", error: err.message });
  }
};
