const Course = require("../models/Course");
const Assignment = require("../models/Assignment");
const Attendance = require("../models/Attendance");
const User = require("../models/User");

// @desc   Get everything needed for the student dashboard in one call
// @route  GET /api/student/dashboard
exports.getDashboard = async (req, res) => {
  try {
    const studentId = req.user._id;

    const student = await User.findById(studentId).populate("enrolledCourses");

    const courseIds = student.enrolledCourses.map((c) => c._id);

    const assignments = await Assignment.find({ course: { $in: courseIds } })
      .populate("course", "title code")
      .populate("submissions.student", "name")
      .sort({ deadline: 1 });

    const attendanceRecords = await Attendance.find({ course: { $in: courseIds } });

    // Calculate attendance percentage per course
    const attendanceSummary = courseIds.map((courseId) => {
      const records = attendanceRecords.filter((a) => a.course.toString() === courseId.toString());
      let present = 0;
      let total = 0;
      records.forEach((a) => {
        const rec = a.records.find((r) => r.student.toString() === studentId.toString());
        if (rec) {
          total += 1;
          if (rec.status === "present" || rec.status === "late") present += 1;
        }
      });
      return {
        courseId,
        percentage: total > 0 ? Math.round((present / total) * 100) : null,
      };
    });

    res.json({
      courses: student.enrolledCourses,
      assignments,
      attendanceSummary,
    });
  } catch (err) {
    res.status(500).json({ message: "Error loading student dashboard", error: err.message });
  }
};

// @desc   Submit an assignment
// @route  POST /api/student/assignments/:id/submit
exports.submitAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: "Assignment not found" });

    const student = await User.findById(req.user._id);
    const isEnrolled = student.enrolledCourses.some((courseId) => courseId.toString() === assignment.course.toString());
    if (!isEnrolled) return res.status(403).json({ message: "You are not enrolled in this course" });

    const uploadedFile = req.file
      ? {
          fileUrl: `/uploads/${req.file.filename}`,
          fileName: req.file.originalname,
          fileType: req.file.mimetype,
        }
      : {};
    const submissionLink = req.body.submissionLink || req.body.fileUrl || "";

    if (!uploadedFile.fileUrl && !submissionLink) {
      return res.status(400).json({ message: "Upload a PDF/PPT file or provide a submission link" });
    }

    const existing = assignment.submissions.find((submission) => submission.student.toString() === req.user._id.toString());
    if (existing) {
      existing.fileUrl = uploadedFile.fileUrl || existing.fileUrl;
      existing.fileName = uploadedFile.fileName || existing.fileName;
      existing.fileType = uploadedFile.fileType || existing.fileType;
      existing.submissionLink = submissionLink || existing.submissionLink;
      existing.submittedAt = new Date();
      existing.isLate = new Date() > new Date(assignment.deadline);
      await assignment.save();
      return res.json({ message: "Assignment submission updated", isLate: existing.isLate });
    }

    const isLate = new Date() > new Date(assignment.deadline);

    assignment.submissions.push({
      student: req.user._id,
      fileUrl: uploadedFile.fileUrl || "",
      fileName: uploadedFile.fileName || "",
      fileType: uploadedFile.fileType || "",
      submissionLink,
      submittedAt: new Date(),
      isLate,
    });

    await assignment.save();
    res.json({ message: "Assignment submitted successfully", isLate });
  } catch (err) {
    res.status(500).json({ message: "Error submitting assignment", error: err.message });
  }
};
