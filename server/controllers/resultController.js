const Result = require("../models/Result");
const { calculateSemesterGPA, calculateCGPA } = require("../utils/gpaCalculator");

// @desc   Exam Branch uploads/updates a semester result for a student
//         (one result per student+semester, so re-uploading updates it)
//         Grades, grade points and GPA are auto-calculated from marks;
//         CGPA is auto-calculated across all of the student's published semesters.
// @route  POST /api/admin/results
exports.uploadResult = async (req, res) => {
  try {
    const {
      studentId,
      semester,
      department,
      program,
      session,
      courses,
      remarks,
      status,
    } = req.body;

    if (!studentId || !semester) {
      return res.status(400).json({ message: "Student and semester are required" });
    }

    // Auto-grade each course and compute this semester's GPA
    const { courses: gradedCourses, gpa } = calculateSemesterGPA(courses || []);

    const record = await Result.findOneAndUpdate(
      { student: studentId, semester },
      {
        student: studentId,
        semester,
        department: department || "",
        program: program || "",
        session: session || "",
        courses: gradedCourses,
        gpa,
        remarks: remarks || "",
        status: status === "draft" ? "draft" : "published",
        uploadedBy: req.user._id,
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ).populate("student", "name rollNumber email department semester");

    // Recompute CGPA across all published semesters for this student and store it
    const allPublished = await Result.find({ student: studentId, status: "published" });
    const cgpa = calculateCGPA(allPublished);
    await Result.updateMany({ student: studentId, status: "published" }, { cgpa });
    record.cgpa = cgpa;

    res.status(201).json({ message: "Result uploaded successfully", record });
  } catch (err) {
    res.status(500).json({ message: "Error uploading result", error: err.message });
  }
};

// @desc   Exam Branch / Admin: list all results, optional filters
// @route  GET /api/admin/results?department=CS&semester=4&studentId=...
exports.getAllResults = async (req, res) => {
  try {
    const filter = {};
    if (req.query.department) filter.department = req.query.department;
    if (req.query.semester) filter.semester = req.query.semester;
    if (req.query.studentId) filter.student = req.query.studentId;

    const records = await Result.find(filter)
      .populate("student", "name rollNumber email department semester")
      .sort({ createdAt: -1 });
    res.json({ records });
  } catch (err) {
    res.status(500).json({ message: "Error fetching results", error: err.message });
  }
};

// @desc   Exam Branch / Admin: delete a result record
// @route  DELETE /api/admin/results/:id
exports.deleteResult = async (req, res) => {
  try {
    const record = await Result.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ message: "Result not found" });

    // Recompute CGPA for that student now that a semester was removed
    const remaining = await Result.find({ student: record.student, status: "published" });
    const cgpa = calculateCGPA(remaining);
    await Result.updateMany({ student: record.student, status: "published" }, { cgpa });

    res.json({ message: "Result deleted" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting result", error: err.message });
  }
};

// @desc   Student: view their own published results
// @route  GET /api/student/results
exports.getMyResults = async (req, res) => {
  try {
    const records = await Result.find({ student: req.user._id, status: "published" }).sort({
      semester: 1,
    });
    res.json({ records });
  } catch (err) {
    res.status(500).json({ message: "Error fetching your results", error: err.message });
  }
};

// @desc   Student: view a printable transcript (all semesters + final CGPA)
// @route  GET /api/student/results/transcript
exports.getMyTranscript = async (req, res) => {
  try {
    const records = await Result.find({ student: req.user._id, status: "published" })
      .populate("student", "name rollNumber email department")
      .sort({ semester: 1 });

    const cgpa = calculateCGPA(records);
    const totalCreditHours = records.reduce(
      (sum, r) => sum + r.courses.reduce((s, c) => s + (c.creditHours || 3), 0),
      0
    );

    res.json({
      student: records[0]?.student || req.user,
      semesters: records,
      cgpa,
      totalCreditHours,
      generatedAt: new Date(),
    });
  } catch (err) {
    res.status(500).json({ message: "Error generating transcript", error: err.message });
  }
};
