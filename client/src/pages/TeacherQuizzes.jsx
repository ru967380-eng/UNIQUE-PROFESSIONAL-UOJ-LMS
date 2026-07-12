import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const emptyQuestion = () => ({
  questionText: "",
  type: "mcq",
  options: ["", "", "", ""],
  correctAnswer: "",
  marks: 1,
});

const TeacherQuizzes = () => {
  const [courses, setCourses] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", course: "", durationMinutes: 30, questions: [emptyQuestion()] });
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [message, setMessage] = useState("");
  const [expandedQuiz, setExpandedQuiz] = useState(null);
  const [gradeInputs, setGradeInputs] = useState({}); // { `${studentId}-${questionId}`: marks }

  const loadData = async () => {
    const [dashRes, quizRes] = await Promise.all([
      api.get("/teacher/dashboard"),
      api.get("/teacher/quizzes"),
    ]);
    setCourses(dashRes.data.courses);
    setQuizzes(quizRes.data.quizzes);
    if (dashRes.data.courses.length && !form.course) {
      setForm((f) => ({ ...f, course: dashRes.data.courses[0]._id }));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateQuestion = (index, field, value) => {
    const questions = [...form.questions];
    questions[index] = { ...questions[index], [field]: value };
    setForm({ ...form, questions });
  };

  const updateOption = (qIndex, optIndex, value) => {
    const questions = [...form.questions];
    const options = [...questions[qIndex].options];
    options[optIndex] = value;
    questions[qIndex] = { ...questions[qIndex], options };
    setForm({ ...form, questions });
  };

  const addQuestion = () => setForm({ ...form, questions: [...form.questions, emptyQuestion()] });
  const removeQuestion = (index) =>
    setForm({ ...form, questions: form.questions.filter((_, i) => i !== index) });

  const submitGrade = async (quiz, studentId) => {
    const submission = quiz.submissions.find((s) => s.student._id === studentId);
    const answerGrades = submission.answers
      .filter((a) => {
        const key = `${studentId}-${a.question}`;
        return gradeInputs[key] !== undefined && gradeInputs[key] !== "";
      })
      .map((a) => ({
        questionId: a.question,
        marksAwarded: Number(gradeInputs[`${studentId}-${a.question}`]),
      }));

    if (answerGrades.length === 0) return;

    await api.put(`/teacher/quizzes/${quiz._id}/grade`, { studentId, answerGrades });
    await loadData();
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    try {
      const payload = {
        ...form,
        questions: form.questions.map((q) => ({
          ...q,
          options: q.type === "mcq" ? q.options.filter((o) => o.trim() !== "") : undefined,
        })),
      };
      await api.post("/teacher/quizzes", payload);
      setMessage("Quiz created successfully.");
      setForm({ title: "", course: courses[0]?._id || "", durationMinutes: 30, questions: [emptyQuestion()] });
      setShowForm(false);
      await loadData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to create quiz");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Quizzes & Examinations">
      <div className="grid gap-6">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold">My Quizzes</h2>
          <button
            onClick={() => setShowForm(!showForm)}
            className="text-sm bg-primary text-white px-3 py-1.5 rounded-lg"
          >
            {showForm ? "Cancel" : "+ New Quiz"}
          </button>
        </div>

        {message && <p className="text-green-600 text-sm">{message}</p>}
        {errorMsg && <p className="text-red-500 text-sm">{errorMsg}</p>}

        {showForm && (
          <form onSubmit={handleCreate} className="bg-white border rounded-xl p-4 grid gap-4">
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                required
                placeholder="Quiz Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="border rounded-lg px-3 py-2 sm:col-span-2"
              />
              <select
                value={form.course}
                onChange={(e) => setForm({ ...form, course: e.target.value })}
                className="border rounded-lg px-3 py-2"
              >
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>{c.title}</option>
                ))}
              </select>
            </div>

            <input
              type="number"
              placeholder="Duration (minutes)"
              value={form.durationMinutes}
              onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
              className="border rounded-lg px-3 py-2 w-48"
            />

            {form.questions.map((q, i) => (
              <div key={i} className="border rounded-lg p-3 grid gap-2 bg-gray-50">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Question {i + 1}</span>
                  {form.questions.length > 1 && (
                    <button type="button" onClick={() => removeQuestion(i)} className="text-xs text-red-500">
                      Remove
                    </button>
                  )}
                </div>
                <input
                  required
                  placeholder="Question text"
                  value={q.questionText}
                  onChange={(e) => updateQuestion(i, "questionText", e.target.value)}
                  className="border rounded-lg px-3 py-2"
                />
                <div className="grid sm:grid-cols-2 gap-2">
                  <select
                    value={q.type}
                    onChange={(e) => updateQuestion(i, "type", e.target.value)}
                    className="border rounded-lg px-3 py-2"
                  >
                    <option value="mcq">Multiple Choice</option>
                    <option value="true_false">True / False</option>
                    <option value="essay">Essay</option>
                    <option value="coding">Coding</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Marks"
                    value={q.marks}
                    onChange={(e) => updateQuestion(i, "marks", Number(e.target.value))}
                    className="border rounded-lg px-3 py-2"
                  />
                </div>

                {q.type === "mcq" && (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oi) => (
                      <input
                        key={oi}
                        placeholder={`Option ${oi + 1}`}
                        value={opt}
                        onChange={(e) => updateOption(i, oi, e.target.value)}
                        className="border rounded-lg px-3 py-2"
                      />
                    ))}
                  </div>
                )}

                {(q.type === "mcq" || q.type === "true_false") && (
                  <input
                    placeholder={q.type === "true_false" ? "Correct answer: true or false" : "Correct option (exact text)"}
                    value={q.correctAnswer}
                    onChange={(e) => updateQuestion(i, "correctAnswer", e.target.value)}
                    className="border rounded-lg px-3 py-2"
                  />
                )}
              </div>
            ))}

            <button type="button" onClick={addQuestion} className="text-sm text-primary font-medium text-left">
              + Add another question
            </button>

            <button
              type="submit"
              disabled={saving}
              className="bg-primary text-white rounded-lg py-2 font-medium hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Quiz"}
            </button>
          </form>
        )}

        <div className="grid gap-4">
          {quizzes.map((q) => {
            const needsGrading = q.submissions.filter((s) => !s.fullyGraded);
            return (
              <div key={q._id} className="bg-white border rounded-xl p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold">{q.title}</h3>
                    <p className="text-sm text-gray-500">{q.course?.title} • {q.questions.length} questions</p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="font-medium">{q.analytics.submissionCount} submissions</p>
                    <p className="text-gray-500">Avg: {q.analytics.averageScore}/{q.analytics.maxPossible}</p>
                  </div>
                </div>

                {needsGrading.length > 0 && (
                  <button
                    onClick={() => setExpandedQuiz(expandedQuiz === q._id ? null : q._id)}
                    className="text-xs text-primary font-medium mt-2"
                  >
                    {expandedQuiz === q._id ? "Hide" : `Grade ${needsGrading.length} pending submission(s)`}
                  </button>
                )}

                {expandedQuiz === q._id && (
                  <div className="mt-3 border-t pt-3 grid gap-3">
                    {needsGrading.map((s) => (
                      <div key={s.student._id} className="bg-gray-50 rounded-lg p-3">
                        <p className="text-sm font-medium mb-2">{s.student.name} ({s.student.rollNumber})</p>
                        {s.answers.map((a) => {
                          const question = q.questions.find((qq) => qq._id === a.question);
                          if (!question || question.type === "mcq" || question.type === "true_false") return null;
                          const key = `${s.student._id}-${a.question}`;
                          return (
                            <div key={a.question} className="mb-2">
                              <p className="text-xs text-gray-500">{question.questionText}</p>
                              <p className="text-sm bg-white border rounded p-2 my-1 whitespace-pre-wrap">{a.answerText || "(no answer)"}</p>
                              <input
                                type="number"
                                placeholder={`Marks (max ${question.marks})`}
                                value={gradeInputs[key] ?? ""}
                                onChange={(e) => setGradeInputs({ ...gradeInputs, [key]: e.target.value })}
                                className="border rounded px-2 py-1 text-sm w-40"
                              />
                            </div>
                          );
                        })}
                        <button
                          onClick={() => submitGrade(q, s.student._id)}
                          className="text-xs bg-primary text-white px-3 py-1.5 rounded-lg mt-1"
                        >
                          Save Grades
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default TeacherQuizzes;
