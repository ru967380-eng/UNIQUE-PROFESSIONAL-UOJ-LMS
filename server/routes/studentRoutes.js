const express = require("express");
const router = express.Router();
const { protect, requireRole } = require("../middleware/auth");
const upload = require("../middleware/upload");
const { getDashboard, submitAssignment } = require("../controllers/studentController");
const {
  getAvailableQuizzes,
  submitQuiz,
  getMyQuizResult,
} = require("../controllers/quizController");
const { getMyBorrowedBooks } = require("../controllers/libraryController");
const { getMyFees, generateMyVoucher } = require("../controllers/financeController");
const { getAvailableClasses } = require("../controllers/liveClassController");
const { getMyResults, getMyTranscript } = require("../controllers/resultController");
const { getMyTimetable } = require("../controllers/timetableController");

router.use(protect, requireRole("student"));

router.get("/dashboard", getDashboard);
router.post("/assignments/:id/submit", upload.single("submissionFile"), submitAssignment);

// Quizzes
router.get("/quizzes", getAvailableQuizzes);
router.post("/quizzes/:id/submit", submitQuiz);
router.get("/quizzes/:id/result", getMyQuizResult);

// Library
router.get("/library/my-books", getMyBorrowedBooks);

// Finance
router.get("/finance/my-fees", getMyFees);
router.post("/finance/vouchers", generateMyVoucher);

// Live classes
router.get("/live-classes", getAvailableClasses);

// Results
router.get("/results/transcript", getMyTranscript);
router.get("/results", getMyResults);

// Timetable
router.get("/timetable", getMyTimetable);

module.exports = router;
