const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema({
  questionText: { type: String, required: true },
  type: { type: String, enum: ["mcq", "true_false", "essay", "coding"], required: true },
  options: [String], // used for mcq
  correctAnswer: { type: String }, // used for mcq / true_false / coding (expected output)
  marks: { type: Number, default: 1 },
});

const answerSchema = new mongoose.Schema({
  question: { type: mongoose.Schema.Types.ObjectId },
  answerText: { type: String },
  marksAwarded: { type: Number, default: null }, // null until graded (essays/coding)
});

const submissionSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  answers: [answerSchema],
  totalScore: { type: Number, default: 0 },
  maxScore: { type: Number, default: 0 },
  fullyGraded: { type: Boolean, default: false }, // false while essay/coding questions await manual grading
  submittedAt: { type: Date, default: Date.now },
});

const quizSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    durationMinutes: { type: Number, default: 30 },
    randomizeQuestions: { type: Boolean, default: false },
    availableFrom: { type: Date, default: Date.now },
    availableUntil: { type: Date },
    questions: [questionSchema],
    submissions: [submissionSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Quiz", quizSchema);
