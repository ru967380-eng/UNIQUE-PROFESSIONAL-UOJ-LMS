const Quiz = require("../models/Quiz");

// @desc   Teacher creates a quiz with questions
// @route  POST /api/teacher/quizzes
exports.createQuiz = async (req, res) => {
  try {
    const { title, course, durationMinutes, availableFrom, availableUntil, randomizeQuestions, questions } = req.body;

    if (!questions || questions.length === 0) {
      return res.status(400).json({ message: "A quiz needs at least one question" });
    }

    const quiz = await Quiz.create({
      title,
      course,
      teacher: req.user._id,
      durationMinutes,
      availableFrom,
      availableUntil,
      randomizeQuestions,
      questions,
    });

    res.status(201).json({ message: "Quiz created", quiz });
  } catch (err) {
    res.status(500).json({ message: "Error creating quiz", error: err.message });
  }
};

// @desc   Teacher gets all quizzes they created, with submission analytics
// @route  GET /api/teacher/quizzes
exports.getTeacherQuizzes = async (req, res) => {
  try {
    const quizzes = await Quiz.find({ teacher: req.user._id })
      .populate("course", "title code")
      .populate("submissions.student", "name rollNumber");

    const withAnalytics = quizzes.map((q) => {
      const scores = q.submissions.map((s) => s.totalScore);
      const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
      const maxPossible = q.questions.reduce((sum, question) => sum + question.marks, 0);
      return {
        ...q.toObject(),
        analytics: {
          submissionCount: scores.length,
          averageScore: Math.round(avg * 100) / 100,
          maxPossible,
        },
      };
    });

    res.json({ quizzes: withAnalytics });
  } catch (err) {
    res.status(500).json({ message: "Error fetching quizzes", error: err.message });
  }
};

// @desc   Teacher manually grades essay/coding answers within a submission
// @route  PUT /api/teacher/quizzes/:id/grade
exports.gradeQuizSubmission = async (req, res) => {
  try {
    const { studentId, answerGrades } = req.body; // answerGrades: [{ questionId, marksAwarded }]
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    const submission = quiz.submissions.find((s) => s.student.toString() === studentId);
    if (!submission) return res.status(404).json({ message: "Submission not found" });

    answerGrades.forEach(({ questionId, marksAwarded }) => {
      const answer = submission.answers.find((a) => a.question.toString() === questionId);
      if (answer) answer.marksAwarded = marksAwarded;
    });

    submission.totalScore = submission.answers.reduce((sum, a) => sum + (a.marksAwarded || 0), 0);
    submission.fullyGraded = submission.answers.every((a) => a.marksAwarded !== null);

    await quiz.save();
    res.json({ message: "Submission graded", submission });
  } catch (err) {
    res.status(500).json({ message: "Error grading submission", error: err.message });
  }
};

// @desc   Teacher: per-question result analysis for a quiz (correct rate,
//         average marks per question, answer distribution for MCQ/true-false)
// @route  GET /api/teacher/quizzes/:id/analysis
exports.getQuizAnalysis = async (req, res) => {
  try {
    const quiz = await Quiz.findOne({ _id: req.params.id, teacher: req.user._id });
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    const analysis = quiz.questions.map((question) => {
      const answersForQuestion = quiz.submissions
        .map((s) => s.answers.find((a) => a.question.toString() === question._id.toString()))
        .filter(Boolean);

      const distribution = {};
      let correctCount = 0;
      let gradedCount = 0;
      let totalMarksAwarded = 0;

      answersForQuestion.forEach((a) => {
        if (a.answerText) {
          distribution[a.answerText] = (distribution[a.answerText] || 0) + 1;
        }
        if (a.marksAwarded !== null) {
          gradedCount += 1;
          totalMarksAwarded += a.marksAwarded;
          if (a.marksAwarded >= question.marks) correctCount += 1;
        }
      });

      return {
        questionId: question._id,
        questionText: question.questionText,
        type: question.type,
        marks: question.marks,
        totalAnswers: answersForQuestion.length,
        correctRate: gradedCount > 0 ? Math.round((correctCount / gradedCount) * 100) : null,
        averageMarks: gradedCount > 0 ? Number((totalMarksAwarded / gradedCount).toFixed(2)) : null,
        distribution, // useful for MCQ/true-false answer spread
      };
    });

    res.json({ title: quiz.title, submissionCount: quiz.submissions.length, analysis });
  } catch (err) {
    res.status(500).json({ message: "Error generating analysis", error: err.message });
  }
};

// ---------------- STUDENT SIDE ----------------

// @desc   Student gets quizzes available for their enrolled courses
// @route  GET /api/student/quizzes
exports.getAvailableQuizzes = async (req, res) => {
  try {
    const student = req.user;
    const now = new Date();

    const quizzes = await Quiz.find({
      course: { $in: student.enrolledCourses },
      availableFrom: { $lte: now },
      $or: [{ availableUntil: null }, { availableUntil: { $gte: now } }],
    })
      .select("-questions.correctAnswer") // never leak answers to the student
      .populate("course", "title code");

    // Mark which ones the student already submitted, and shuffle question
    // order for quizzes flagged as randomized (fresh shuffle per fetch)
    const result = quizzes.map((q) => {
      const already = q.submissions.some((s) => s.student.toString() === student._id.toString());
      const obj = q.toObject();
      delete obj.submissions; // don't leak other students' submissions
      obj.alreadySubmitted = already;
      if (obj.randomizeQuestions && obj.questions?.length) {
        obj.questions = [...obj.questions].sort(() => Math.random() - 0.5);
      }
      return obj;
    });

    res.json({ quizzes: result });
  } catch (err) {
    res.status(500).json({ message: "Error fetching quizzes", error: err.message });
  }
};

// @desc   Student submits quiz answers - MCQ/True-False auto-marked instantly
// @route  POST /api/student/quizzes/:id/submit
exports.submitQuiz = async (req, res) => {
  try {
    const { answers } = req.body; // [{ questionId, answerText }]
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    const alreadySubmitted = quiz.submissions.some((s) => s.student.toString() === req.user._id.toString());
    if (alreadySubmitted) {
      return res.status(409).json({ message: "You have already submitted this quiz" });
    }

    let totalScore = 0;
    const maxScore = quiz.questions.reduce((sum, q) => sum + q.marks, 0);

    const gradedAnswers = answers.map(({ questionId, answerText }) => {
      const question = quiz.questions.id(questionId);
      if (!question) return { question: questionId, answerText, marksAwarded: null };

      if (question.type === "mcq" || question.type === "true_false") {
        const isCorrect =
          question.correctAnswer?.trim().toLowerCase() === answerText?.trim().toLowerCase();
        const marksAwarded = isCorrect ? question.marks : 0;
        totalScore += marksAwarded;
        return { question: questionId, answerText, marksAwarded };
      }

      // essay / coding answers wait for manual grading
      return { question: questionId, answerText, marksAwarded: null };
    });

    const fullyGraded = gradedAnswers.every((a) => a.marksAwarded !== null);

    quiz.submissions.push({
      student: req.user._id,
      answers: gradedAnswers,
      totalScore,
      maxScore,
      fullyGraded,
    });

    await quiz.save();

    res.json({
      message: "Quiz submitted",
      autoGradedScore: totalScore,
      maxScore,
      fullyGraded,
      note: fullyGraded
        ? "Your quiz has been fully auto-graded."
        : "Some answers require manual grading by your teacher; your final score will update once graded.",
    });
  } catch (err) {
    res.status(500).json({ message: "Error submitting quiz", error: err.message });
  }
};

// @desc   Student views their own results for a quiz
// @route  GET /api/student/quizzes/:id/result
exports.getMyQuizResult = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id).select("title questions submissions");
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    const submission = quiz.submissions.find((s) => s.student.toString() === req.user._id.toString());
    if (!submission) return res.status(404).json({ message: "You haven't submitted this quiz yet" });

    res.json({ title: quiz.title, submission });
  } catch (err) {
    res.status(500).json({ message: "Error fetching result", error: err.message });
  }
};
