import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const StudentQuizTake = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    api.get("/student/quizzes").then((res) => {
      const found = res.data.quizzes.find((q) => q._id === id);
      setQuiz(found || null);
    });
  }, [id]);

  const setAnswer = (questionId, value) => setAnswers((prev) => ({ ...prev, [questionId]: value }));

  const handleSubmit = async () => {
    setSubmitting(true);
    setErrorMsg("");
    try {
      const payload = {
        answers: Object.entries(answers).map(([questionId, answerText]) => ({ questionId, answerText })),
      };
      const res = await api.post(`/student/quizzes/${id}/submit`, payload);
      setResult(res.data);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to submit quiz");
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <DashboardLayout title="Quiz Submitted">
        <div className="bg-white border rounded-xl p-6 max-w-md">
          <h2 className="text-lg font-semibold mb-2">Quiz submitted!</h2>
          <p className="text-2xl font-bold text-primary mb-2">
            {result.autoGradedScore} / {result.maxScore}
          </p>
          <p className="text-sm text-gray-500 mb-4">{result.note}</p>
          <button
            onClick={() => navigate("/student/quizzes")}
            className="bg-primary text-white rounded-lg px-4 py-2 text-sm"
          >
            Back to Quizzes
          </button>
        </div>
      </DashboardLayout>
    );
  }

  if (!quiz) {
    return (
      <DashboardLayout title="Quiz">
        <p className="text-gray-500 text-sm">Loading quiz...</p>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title={quiz.title}>
      {errorMsg && <p className="text-red-500 text-sm mb-4">{errorMsg}</p>}
      <div className="grid gap-4 max-w-2xl">
        {quiz.questions.map((q, i) => (
          <div key={q._id} className="bg-white border rounded-xl p-4">
            <p className="font-medium mb-3">
              {i + 1}. {q.questionText} <span className="text-xs text-gray-400">({q.marks} marks)</span>
            </p>

            {q.type === "mcq" && (
              <div className="grid gap-2">
                {q.options.map((opt) => (
                  <label key={opt} className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name={q._id}
                      value={opt}
                      checked={answers[q._id] === opt}
                      onChange={() => setAnswer(q._id, opt)}
                    />
                    {opt}
                  </label>
                ))}
              </div>
            )}

            {q.type === "true_false" && (
              <div className="flex gap-4">
                {["true", "false"].map((opt) => (
                  <label key={opt} className="flex items-center gap-2 text-sm capitalize">
                    <input
                      type="radio"
                      name={q._id}
                      value={opt}
                      checked={answers[q._id] === opt}
                      onChange={() => setAnswer(q._id, opt)}
                    />
                    {opt}
                  </label>
                ))}
              </div>
            )}

            {(q.type === "essay" || q.type === "coding") && (
              <textarea
                rows={q.type === "coding" ? 6 : 3}
                value={answers[q._id] || ""}
                onChange={(e) => setAnswer(q._id, e.target.value)}
                className={`w-full border rounded-lg px-3 py-2 text-sm ${q.type === "coding" ? "font-mono" : ""}`}
                placeholder={q.type === "coding" ? "Write your code here..." : "Write your answer..."}
              />
            )}
          </div>
        ))}

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="bg-primary text-white rounded-lg py-2 font-medium hover:opacity-90 disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit Quiz"}
        </button>
      </div>
    </DashboardLayout>
  );
};

export default StudentQuizTake;
