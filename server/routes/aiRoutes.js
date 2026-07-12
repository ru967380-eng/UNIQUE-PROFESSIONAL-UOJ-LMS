const express = require("express");
const router = express.Router();
const { protect, requireRole } = require("../middleware/auth");
const {
  chat,
  generateQuestions,
  summarizeNotes,
  assignmentHelper,
  generateAndCreateQuiz,
  summarizeChapter,
} = require("../controllers/aiController");
const { aiSearch } = require("../controllers/aiSearchController");

router.use(protect);

router.post("/chat", chat);
router.post("/generate-questions", generateQuestions);
router.post("/summarize", summarizeNotes);
router.post("/summarize-chapter", summarizeChapter);
router.post("/assignment-helper", assignmentHelper);
router.post("/generate-quiz", requireRole("teacher"), generateAndCreateQuiz);
router.get("/search", aiSearch);

module.exports = router;
