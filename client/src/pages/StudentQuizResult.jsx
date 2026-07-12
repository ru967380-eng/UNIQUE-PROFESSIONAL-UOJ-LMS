import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const StudentQuizResult = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    api
      .get(`/student/quizzes/${id}/result`)
      .then((res) => setData(res.data))
      .catch((err) => setErrorMsg(err.response?.data?.message || "Failed to load result"));
  }, [id]);

  return (
    <DashboardLayout title="Quiz Result">
      {errorMsg && <p className="text-red-500 text-sm">{errorMsg}</p>}
      {data && (
        <div className="bg-white border rounded-xl p-6 max-w-md">
          <h2 className="text-lg font-semibold mb-2">{data.title}</h2>
          <p className="text-2xl font-bold text-primary mb-1">
            {data.submission.totalScore} / {data.submission.maxScore}
          </p>
          <p className="text-sm text-gray-500 mb-4">
            {data.submission.fullyGraded
              ? "Fully graded."
              : "Some answers are still awaiting manual grading by your teacher."}
          </p>
          <Link to="/student/quizzes" className="text-sm bg-gray-100 px-3 py-1.5 rounded-lg">
            Back to Quizzes
          </Link>
        </div>
      )}
    </DashboardLayout>
  );
};

export default StudentQuizResult;
