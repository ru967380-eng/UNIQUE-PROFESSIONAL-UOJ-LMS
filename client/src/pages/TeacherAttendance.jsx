import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const todayStr = () => new Date().toISOString().slice(0, 10);

const TeacherAttendance = () => {
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [date, setDate] = useState(todayStr());
  const [roster, setRoster] = useState([]);
  const [statusMap, setStatusMap] = useState({});
  const [history, setHistory] = useState(null);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    api.get("/teacher/dashboard").then((res) => {
      setCourses(res.data.courses);
      if (res.data.courses.length) setCourseId(res.data.courses[0]._id);
    });
  }, []);

  useEffect(() => {
    if (!courseId) return;
    api.get(`/teacher/courses/${courseId}/roster`).then((res) => {
      setRoster(res.data.students);
      const initial = {};
      res.data.students.forEach((s) => (initial[s._id] = "present"));
      setStatusMap(initial);
    });
    loadHistory();
  }, [courseId]);

  const loadHistory = async () => {
    if (!courseId) return;
    const res = await api.get(`/teacher/courses/${courseId}/attendance-history`);
    setHistory(res.data.studentSummary);
  };

  const setStatus = (studentId, status) => {
    setStatusMap((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleSubmit = async () => {
    setMessage("");
    setErrorMsg("");
    try {
      const records = roster.map((s) => ({ student: s._id, status: statusMap[s._id] }));
      await api.post("/teacher/attendance", { course: courseId, date, records });
      setMessage("Attendance saved successfully.");
      await loadHistory();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to save attendance");
    }
  };

  return (
    <DashboardLayout title="Attendance">
      <div className="grid gap-6">
        <div className="bg-white border rounded-xl p-4 flex flex-wrap gap-4 items-end">
          <div>
            <label className="text-sm font-medium block mb-1">Course</label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="border rounded-lg px-3 py-2"
            >
              {courses.map((c) => (
                <option key={c._id} value={c._id}>{c.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="border rounded-lg px-3 py-2"
            />
          </div>
        </div>

        {message && <p className="text-green-600 text-sm">{message}</p>}
        {errorMsg && <p className="text-red-500 text-sm">{errorMsg}</p>}

        {roster.length === 0 ? (
          <p className="text-gray-500 text-sm">No students enrolled in this course yet.</p>
        ) : (
          <div className="bg-white border rounded-xl divide-y">
            {roster.map((s) => (
              <div key={s._id} className="p-3 flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm">{s.name}</p>
                  <p className="text-xs text-gray-500">{s.rollNumber}</p>
                </div>
                <div className="flex gap-2">
                  {["present", "late", "absent"].map((opt) => (
                    <button
                      key={opt}
                      onClick={() => setStatus(s._id, opt)}
                      className={`text-xs px-3 py-1.5 rounded-lg capitalize ${
                        statusMap[s._id] === opt
                          ? opt === "present"
                            ? "bg-green-600 text-white"
                            : opt === "late"
                            ? "bg-yellow-500 text-white"
                            : "bg-red-500 text-white"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {roster.length > 0 && (
          <button onClick={handleSubmit} className="bg-primary text-white rounded-lg py-2 font-medium hover:opacity-90">
            Save Attendance for {date}
          </button>
        )}

        {history && history.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold mb-3">Attendance Summary</h2>
            <div className="bg-white border rounded-xl divide-y">
              {history.map((h) => (
                <div key={h.rollNumber} className="p-3 flex justify-between text-sm">
                  <span>{h.name} <span className="text-gray-400">({h.rollNumber})</span></span>
                  <span className="font-medium">{h.percentage}% ({h.present}/{h.total})</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default TeacherAttendance;
