const Course = require("../models/Course");
const Assignment = require("../models/Assignment");
const Attendance = require("../models/Attendance");
const User = require("../models/User");

// @desc   Get everything needed for the teacher dashboard
// @route  GET /api/teacher/dashboard
exports.getDashboard = async (req, res) => {
  try {
    const teacherId = req.user._id;

    const courses = await Course.find({ teacher: teacherId }).populate("students", "name rollNumber");
    const courseIds = courses.map((c) => c._id);

    const assignments = await Assignment.find({ teacher: teacherId }).populate("course", "title code");

    res.json({ courses, assignments });
  } catch (err) {
    res.status(500).json({ message: "Error loading teacher dashboard", error: err.message });
  }
};

// @desc   Get students not yet enrolled in a teacher-owned course
// @route  GET /api/teacher/courses/:id/available-students
exports.getAvailableStudentsForCourse = async (req, res) => {
  try {
    const course = await Course.findOne({ _id: req.params.id, teacher: req.user._id });
    if (!course) return res.status(404).json({ message: "Course not found" });

    const students = await User.find({
      role: "student",
      isActive: true,
      _id: { $nin: course.students },
    })
      .select("name email rollNumber department semester")
      .sort({ name: 1 });

    res.json({ students });
  } catch (err) {
    res.status(500).json({ message: "Error loading available students", error: err.message });
  }
};

// @desc   Teacher enrolls a student into their own course
// @route  POST /api/teacher/courses/:id/enroll
exports.enrollStudentInCourse = async (req, res) => {
  try {
    const { studentId } = req.body;
    if (!studentId) return res.status(400).json({ message: "Student is required" });

    const course = await Course.findOne({ _id: req.params.id, teacher: req.user._id });
    if (!course) return res.status(404).json({ message: "Course not found" });

    const student = await User.findOne({ _id: studentId, role: "student", isActive: true });
    if (!student) return res.status(404).json({ message: "Student not found" });

    await Course.findByIdAndUpdate(course._id, { $addToSet: { students: student._id } });
    await User.findByIdAndUpdate(student._id, { $addToSet: { enrolledCourses: course._id }, isVerified: true });

    const updatedCourse = await Course.findById(course._id).populate("students", "name rollNumber email");
    res.json({ message: `${student.name} enrolled successfully`, course: updatedCourse });
  } catch (err) {
    res.status(500).json({ message: "Error enrolling student", error: err.message });
  }
};

// @desc   Create a new course
// @route  POST /api/teacher/courses
exports.createCourse = async (req, res) => {
  try {
    const { title, code, description, department, creditHours, semester } = req.body;

    const course = await Course.create({
      title,
      code,
      description,
      department,
      creditHours,
      semester,
      teacher: req.user._id,
    });

    res.status(201).json({ message: "Course created", course });
  } catch (err) {
    res.status(500).json({ message: "Error creating course", error: err.message });
  }
};

// @desc   Create an assignment for a course
// @route  POST /api/teacher/assignments
exports.createAssignment = async (req, res) => {
  try {
    const { title, description, course, deadline, maxMarks } = req.body;
    const ownedCourse = await Course.findOne({ _id: course, teacher: req.user._id });
    if (!ownedCourse) return res.status(404).json({ message: "Course not found" });

    const assignment = await Assignment.create({
      title,
      description,
      course,
      teacher: req.user._id,
      deadline,
      maxMarks,
    });

    res.status(201).json({ message: "Assignment created", assignment });
  } catch (err) {
    res.status(500).json({ message: "Error creating assignment", error: err.message });
  }
};

// @desc   Grade a student's assignment submission
// @route  PUT /api/teacher/assignments/:id/grade
exports.gradeSubmission = async (req, res) => {
  try {
    const { studentId, marks, feedback } = req.body;
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: "Assignment not found" });

    const submission = assignment.submissions.find((s) => s.student.toString() === studentId);
    if (!submission) return res.status(404).json({ message: "Submission not found" });

    submission.marks = marks;
    submission.feedback = feedback;
    await assignment.save();

    res.json({ message: "Submission graded", submission });
  } catch (err) {
    res.status(500).json({ message: "Error grading submission", error: err.message });
  }
};

// @desc   Mark attendance for a course on a given date
// @route  POST /api/teacher/attendance
exports.markAttendance = async (req, res) => {
  try {
    const { course, date, records } = req.body; // records: [{ student, status }]

    // Prevent creating two attendance records for the same course/date
    const existing = await Attendance.findOne({ course, date });
    if (existing) {
      existing.records = records;
      existing.markedBy = req.user._id;
      await existing.save();
      return res.json({ message: "Attendance updated", attendance: existing });
    }

    const attendance = await Attendance.create({
      course,
      date,
      markedBy: req.user._id,
      records,
    });

    res.status(201).json({ message: "Attendance marked", attendance });
  } catch (err) {
    res.status(500).json({ message: "Error marking attendance", error: err.message });
  }
};

// @desc   Get the student roster for a course, so the teacher can take attendance
// @route  GET /api/teacher/courses/:id/roster
exports.getCourseRoster = async (req, res) => {
  try {
    const course = await Course.findOne({ _id: req.params.id, teacher: req.user._id }).populate(
      "students",
      "name rollNumber email"
    );
    if (!course) return res.status(404).json({ message: "Course not found" });

    res.json({ students: course.students });
  } catch (err) {
    res.status(500).json({ message: "Error fetching roster", error: err.message });
  }
};

// @desc   Get attendance history for a course, with per-student percentages
// @route  GET /api/teacher/courses/:id/attendance-history
exports.getAttendanceHistory = async (req, res) => {
  try {
    const records = await Attendance.find({ course: req.params.id })
      .populate("records.student", "name rollNumber")
      .sort({ date: -1 });

    const summary = {};
    records.forEach((session) => {
      session.records.forEach((r) => {
        const key = r.student._id.toString();
        if (!summary[key]) {
          summary[key] = { name: r.student.name, rollNumber: r.student.rollNumber, present: 0, total: 0 };
        }
        summary[key].total += 1;
        if (r.status === "present" || r.status === "late") summary[key].present += 1;
      });
    });

    const studentSummary = Object.values(summary).map((s) => ({
      ...s,
      percentage: s.total > 0 ? Math.round((s.present / s.total) * 100) : 0,
    }));

    res.json({ sessions: records, studentSummary });
  } catch (err) {
    res.status(500).json({ message: "Error fetching attendance history", error: err.message });
  }
};

// @desc   Upload lecture material (PDF notes, PPT, or video) to a course
// @route  POST /api/teacher/courses/:id/upload
exports.uploadCourseMaterial = async (req, res) => {
  try {
    const { chapterTitle, type } = req.body; // type: "notesUrl" | "videoUrl" | "pptUrl"
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const course = await Course.findOne({ _id: req.params.id, teacher: req.user._id });
    if (!course) return res.status(404).json({ message: "Course not found" });

    const fileUrl = `/uploads/${req.file.filename}`;
    const validTypes = ["notesUrl", "videoUrl", "pptUrl"];
    const field = validTypes.includes(type) ? type : "notesUrl";

    let chapter = course.chapters.find((c) => c.title === chapterTitle);
    if (!chapter) {
      course.chapters.push({ title: chapterTitle || "Untitled Chapter", topics: [] });
      chapter = course.chapters[course.chapters.length - 1];
    }
    chapter[field] = fileUrl;

    await course.save();
    res.status(201).json({ message: "File uploaded successfully", fileUrl, course });
  } catch (err) {
    res.status(500).json({ message: "Error uploading file", error: err.message });
  }
};
