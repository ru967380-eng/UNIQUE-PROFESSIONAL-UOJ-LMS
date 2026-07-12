const Feedback = require("../models/Feedback");

// @desc   Submit feedback (about a course, teacher, facility, or general)
// @route  POST /api/feedback
exports.submitFeedback = async (req, res) => {
  try {
    const { category, targetCourse, targetTeacher, subject, message, rating, isAnonymous } = req.body;
    if (!subject || !message) {
      return res.status(400).json({ message: "Subject and message are required" });
    }

    const feedback = await Feedback.create({
      submittedBy: req.user._id,
      isAnonymous: !!isAnonymous,
      category,
      targetCourse: targetCourse || null,
      targetTeacher: targetTeacher || null,
      subject,
      message,
      rating: rating || null,
    });

    res.status(201).json({ message: "Feedback submitted, thank you", feedback });
  } catch (err) {
    res.status(500).json({ message: "Error submitting feedback", error: err.message });
  }
};

// @desc   View my own submitted feedback and its status
// @route  GET /api/feedback/mine
exports.getMyFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.find({ submittedBy: req.user._id }).sort({ createdAt: -1 });
    res.json({ feedback });
  } catch (err) {
    res.status(500).json({ message: "Error fetching feedback", error: err.message });
  }
};

// @desc   Admin/teacher: view feedback (identity hidden if anonymous, unless admin)
// @route  GET /api/feedback?category=&status=
exports.getAllFeedback = async (req, res) => {
  try {
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.status) filter.status = req.query.status;
    if (req.user.role === "teacher") filter.targetTeacher = req.user._id;

    const feedback = await Feedback.find(filter)
      .populate("submittedBy", "name role")
      .populate("targetCourse", "title code")
      .populate("targetTeacher", "name")
      .sort({ createdAt: -1 });

    const isAdmin = ["admin", "superadmin"].includes(req.user.role);
    const sanitized = feedback.map((f) => {
      const obj = f.toObject();
      if (obj.isAnonymous && !isAdmin) obj.submittedBy = null;
      return obj;
    });

    res.json({ feedback: sanitized });
  } catch (err) {
    res.status(500).json({ message: "Error fetching feedback", error: err.message });
  }
};

// @desc   Admin: respond to / update the status of feedback
// @route  PUT /api/feedback/:id
exports.respondToFeedback = async (req, res) => {
  try {
    const { status, response } = req.body;
    const feedback = await Feedback.findByIdAndUpdate(
      req.params.id,
      { ...(status && { status }), ...(response !== undefined && { response }) },
      { new: true }
    );
    if (!feedback) return res.status(404).json({ message: "Feedback not found" });
    res.json({ message: "Feedback updated", feedback });
  } catch (err) {
    res.status(500).json({ message: "Error updating feedback", error: err.message });
  }
};
