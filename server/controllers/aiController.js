const { askGemini } = require("../services/geminiService");
const Quiz = require("../models/Quiz");
const Course = require("../models/Course");

// @desc   General AI study assistant / chatbot
// @route  POST /api/ai/chat
exports.chat = async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message) return res.status(400).json({ message: "A message is required" });

    // Keep a light system framing so responses stay on-topic for a university LMS
    const context = (history || [])
      .slice(-6)
      .map((h) => `${h.role === "user" ? "Student" : "Assistant"}: ${h.content}`)
      .join("\n");

    const prompt = `You are a helpful university study assistant embedded in an LMS. Be concise and clear.\n${
      context ? context + "\n" : ""
    }Student: ${message}\nAssistant:`;

    const reply = await askGemini(prompt);
    res.json({ reply });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
};

// @desc   Generate quiz questions on a topic (teacher tool)
// @route  POST /api/ai/generate-questions
exports.generateQuestions = async (req, res) => {
  try {
    const { topic, count = 5, type = "mcq" } = req.body;
    if (!topic) return res.status(400).json({ message: "A topic is required" });

    const prompt = `Generate ${count} ${type === "mcq" ? "multiple-choice" : type} questions about "${topic}" for a university-level exam.
Return ONLY valid JSON, no markdown fences, matching this shape:
[{ "questionText": "...", "options": ["...","...","...","..."], "correctAnswer": "...", "marks": 1 }]
For non-MCQ types, omit "options" and "correctAnswer" as appropriate.`;

    const raw = await askGemini(prompt, { temperature: 0.5 });
    const cleaned = raw.replace(/```json|```/g, "").trim();

    let questions;
    try {
      questions = JSON.parse(cleaned);
    } catch {
      return res.status(502).json({ message: "AI returned an unexpected format. Please try again.", raw });
    }

    res.json({ questions });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
};

// @desc   Summarize pasted lecture notes / PDF text
// @route  POST /api/ai/summarize
exports.summarizeNotes = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ message: "Text to summarize is required" });

    const prompt = `Summarize the following lecture notes into clear bullet points a student can review before an exam. Keep it concise:\n\n${text}`;
    const summary = await askGemini(prompt, { temperature: 0.3 });
    res.json({ summary });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
};

// @desc   Teacher: generate quiz questions with AI AND save them straight
//         into a real Quiz document for a course (status defaults as if
//         created manually - teacher can edit before publishing availability)
// @route  POST /api/ai/generate-quiz
exports.generateAndCreateQuiz = async (req, res) => {
  try {
    const { course, topic, count = 5, type = "mcq", durationMinutes = 30, title } = req.body;
    if (!course || !topic) {
      return res.status(400).json({ message: "course and topic are required" });
    }

    const courseDoc = await Course.findById(course).select("teacher title");
    if (!courseDoc) return res.status(404).json({ message: "Course not found" });
    if (courseDoc.teacher?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only generate quizzes for your own courses" });
    }

    const questionType = type === "mcq" ? "multiple-choice" : type;
    const prompt = `Generate ${count} ${questionType} questions about "${topic}" for a university-level exam in the course "${courseDoc.title}".
Return ONLY valid JSON, no markdown fences, matching this shape:
[{ "questionText": "...", "type": "${type}", "options": ["...","...","...","..."], "correctAnswer": "...", "marks": 1 }]
For essay/short-answer types, omit "options" and set "correctAnswer" to a model answer or leave it empty for manual grading.`;

    const raw = await askGemini(prompt, { temperature: 0.5 });
    const cleaned = raw.replace(/```json|```/g, "").trim();

    let questions;
    try {
      questions = JSON.parse(cleaned);
    } catch {
      return res.status(502).json({ message: "AI returned an unexpected format. Please try again.", raw });
    }

    // Normalize into the Quiz question schema shape
    const normalizedQuestions = questions.map((q) => ({
      questionText: q.questionText,
      type: ["mcq", "true_false", "essay", "coding"].includes(q.type) ? q.type : type,
      options: q.options || [],
      correctAnswer: q.correctAnswer || "",
      marks: q.marks || 1,
    }));

    const quiz = await Quiz.create({
      title: title || `AI Generated: ${topic}`,
      course,
      teacher: req.user._id,
      durationMinutes,
      questions: normalizedQuestions,
    });

    res.status(201).json({ message: "AI-generated quiz created as a draft. Review and adjust before publishing.", quiz });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
};

// @desc   Summarize a specific course chapter's notes/topics (no file upload needed,
//         since chapter title/topics are already stored as text on the Course document)
// @route  POST /api/ai/summarize-chapter   { courseId, chapterIndex }
exports.summarizeChapter = async (req, res) => {
  try {
    const { courseId, chapterIndex } = req.body;
    const course = await Course.findById(courseId).select("title chapters");
    if (!course) return res.status(404).json({ message: "Course not found" });

    const chapter = course.chapters[chapterIndex];
    if (!chapter) return res.status(404).json({ message: "Chapter not found" });

    const text = `Course: ${course.title}\nChapter: ${chapter.title}\nTopics: ${(chapter.topics || []).join(", ")}`;
    const prompt = `Summarize the following course chapter into clear, exam-focused bullet points for a student:\n\n${text}`;
    const summary = await askGemini(prompt, { temperature: 0.3 });

    res.json({ chapterTitle: chapter.title, summary });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
};
// @route  POST /api/ai/assignment-helper
exports.assignmentHelper = async (req, res) => {
  try {
    const { assignmentText, question } = req.body;
    if (!assignmentText) return res.status(400).json({ message: "Assignment text is required" });

    const prompt = `You are a study assistant helping a student understand an assignment. Do NOT write the assignment for them — instead explain concepts, break down requirements, and suggest an approach.

Assignment: ${assignmentText}

Student's question: ${question || "Can you help me understand what this assignment is asking for?"}`;

    const reply = await askGemini(prompt);
    res.json({ reply });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
};
