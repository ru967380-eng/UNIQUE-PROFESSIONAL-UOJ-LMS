import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const StudentQuizzes = () => {
  const [quizzes, setQuizzes] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    api
      .get("/student/quizzes")
      .then((res) => setQuizzes(res.data.quizzes))
      .catch((err) => setErrorMsg(err.response?.data?.message || "Failed to load quizzes"));
  }, []);

  return (
    <DashboardLayout title="Quizzes">
      {errorMsg && <p className="text-red-500 text-sm">{errorMsg}</p>}
      {quizzes.length === 0 ? (
        <p className="text-gray-500 text-sm">No quizzes available right now.</p>
      ) : (
        <div className="grid gap-4">
          {quizzes.map((q) => (
            <div key={q._id} className="bg-white border rounded-xl p-4 flex justify-between items-center">
              <div>
                <h3 className="font-semibold">{q.title}</h3>
                <p className="text-sm text-gray-500">
                  {q.course?.title} • {q.questions.length} questions • {q.durationMinutes} min
                </p>
              </div>
              {q.alreadySubmitted ? (
                <Link to={`/student/quizzes/${q._id}/result`} className="text-sm bg-gray-100 px-3 py-1.5 rounded-lg">
                  View Result
                </Link>
              ) : (
                <Link to={`/student/quizzes/${q._id}`} className="text-sm bg-primary text-white px-3 py-1.5 rounded-lg">
                  Take Quiz
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default StudentQuizzes;
