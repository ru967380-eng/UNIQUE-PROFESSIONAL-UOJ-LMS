const express = require("express");
const router = express.Router();
const { protect, requireRole } = require("../middleware/auth");
const upload = require("../middleware/upload");
const {
  getDashboard,
  createCourse,
  getAvailableStudentsForCourse,
  enrollStudentInCourse,
  createAssignment,
  gradeSubmission,
  markAttendance,
  getCourseRoster,
  getAttendanceHistory,
  uploadCourseMaterial,
} = require("../controllers/teacherController");
const {
  createQuiz,
  getTeacherQuizzes,
  gradeQuizSubmission,
  getQuizAnalysis,
} = require("../controllers/quizController");
const {
  scheduleClass,
  getTeacherClasses,
  startClass,
  endClass,
} = require("../controllers/liveClassController");
const { getTeacherTimetable } = require("../controllers/timetableController");

router.use(protect, requireRole("teacher"));

router.get("/dashboard", getDashboard);
router.post("/courses", createCourse);
router.get("/courses/:id/available-students", getAvailableStudentsForCourse);
router.post("/courses/:id/enroll", enrollStudentInCourse);
router.post("/assignments", createAssignment);
router.put("/assignments/:id/grade", gradeSubmission);

// Attendance
router.post("/attendance", markAttendance);
router.get("/courses/:id/roster", getCourseRoster);
router.get("/courses/:id/attendance-history", getAttendanceHistory);

// File uploads (lecture notes, PPT, video) - free local disk storage
router.post("/courses/:id/upload", upload.single("file"), uploadCourseMaterial);

// Quizzes
router.post("/quizzes", createQuiz);
router.get("/quizzes", getTeacherQuizzes);
router.put("/quizzes/:id/grade", gradeQuizSubmission);
router.get("/quizzes/:id/analysis", getQuizAnalysis);

// Live classes
router.post("/live-classes", scheduleClass);
router.get("/live-classes", getTeacherClasses);
router.put("/live-classes/:id/start", startClass);
router.put("/live-classes/:id/end", endClass);

// Timetable
router.get("/timetable", getTeacherTimetable);

module.exports = router;
