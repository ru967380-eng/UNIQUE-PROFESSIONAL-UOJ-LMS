import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const emptyCourse = () => ({ courseName: "", courseCode: "", creditHours: 3, marksObtained: "", totalMarks: 100, grade: "" });

const ExamBranchResults = () => {
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]);
  const [semesterFilter, setSemesterFilter] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    studentId: "",
    semester: "",
    department: "",
    program: "",
    session: "",
    gpa: "",
    cgpa: "",
    remarks: "",
    status: "published",
  });
  const [courses, setCourses] = useState([emptyCourse()]);

  const loadRecords = async (semester = "") => {
    const res = await api.get(`/admin/results${semester ? `?semester=${semester}` : ""}`);
    setRecords(res.data.records);
  };

  useEffect(() => {
    api.get("/admin/users?role=student").then((res) => setStudents(res.data.users));
    loadRecords();
  }, []);

  useEffect(() => {
    loadRecords(semesterFilter).catch((e) => setErrorMsg(e.response?.data?.message));
  }, [semesterFilter]);

  const updateCourse = (index, field, value) => {
    const next = [...courses];
    next[index] = { ...next[index], [field]: value };
    setCourses(next);
  };

  const addCourseRow = () => setCourses([...courses, emptyCourse()]);
  const removeCourseRow = (index) => setCourses(courses.filter((_, i) => i !== index));

  const resetForm = () => {
    setForm({ studentId: "", semester: "", department: "", program: "", session: "", gpa: "", cgpa: "", remarks: "", status: "published" });
    setCourses([emptyCourse()]);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    try {
      await api.post("/admin/results", {
        ...form,
        courses: courses.filter((c) => c.courseName.trim() !== ""),
      });
      setMessage("Result uploaded — the student can now see it (unless saved as draft).");
      resetForm();
      await loadRecords(semesterFilter);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to upload result");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this result record?")) return;
    try {
      await api.delete(`/admin/results/${id}`);
      setMessage("Result deleted.");
      await loadRecords(semesterFilter);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to delete result");
    }
  };

  return (
    <DashboardLayout title="Exam Branch — Results">
      <p className="mb-4 text-xs text-gray-400">
        Upload a student's semester result here. Once uploaded (status: Published), the result becomes visible to
        that student on their own Results page. Save as Draft to prepare it first without showing it yet.
      </p>
      {errorMsg && <p className="mb-2 text-sm text-red-500">{errorMsg}</p>}
      {message && <p className="mb-2 text-sm text-green-600">{message}</p>}

      <form onSubmit={handleUpload} className="mb-8 grid gap-3 rounded-xl border bg-white p-4">
        <h2 className="font-semibold">Upload / Update Semester Result</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <select
            required
            value={form.studentId}
            onChange={(e) => setForm({ ...form, studentId: e.target.value })}
            className="campus-input"
          >
            <option value="">Select student...</option>
            {students.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.rollNumber || "no roll #"})
              </option>
            ))}
          </select>
          <input
            required
            type="number"
            placeholder="Semester"
            value={form.semester}
            onChange={(e) => setForm({ ...form, semester: e.target.value })}
            className="campus-input"
          />
          <input
            placeholder="Department"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
            className="campus-input"
          />
          <input
            placeholder="Program"
            value={form.program}
            onChange={(e) => setForm({ ...form, program: e.target.value })}
            className="campus-input"
          />
          <input
            placeholder="Session e.g. 2023-27"
            value={form.session}
            onChange={(e) => setForm({ ...form, session: e.target.value })}
            className="campus-input"
          />
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="campus-input"
          >
            <option value="published">Published (visible to student)</option>
            <option value="draft">Draft (hidden for now)</option>
          </select>
        </div>

        <div className="mt-2">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-700">Course-wise Marks</h3>
            <button type="button" onClick={addCourseRow} className="campus-button-secondary text-xs">
              + Add Course
            </button>
          </div>
          <div className="grid gap-2">
            {courses.map((c, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 rounded-lg border p-2 sm:grid-cols-6">
                <input
                  placeholder="Course Name"
                  value={c.courseName}
                  onChange={(e) => updateCourse(i, "courseName", e.target.value)}
                  className="campus-input sm:col-span-2"
                />
                <input
                  placeholder="Code"
                  value={c.courseCode}
                  onChange={(e) => updateCourse(i, "courseCode", e.target.value)}
                  className="campus-input"
                />
                <input
                  type="number"
                  placeholder="Credit Hrs"
                  value={c.creditHours}
                  onChange={(e) => updateCourse(i, "creditHours", e.target.value)}
                  className="campus-input"
                />
                <input
                  type="number"
                  placeholder="Marks Obtained"
                  value={c.marksObtained}
                  onChange={(e) => updateCourse(i, "marksObtained", e.target.value)}
                  className="campus-input"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="Total"
                    value={c.totalMarks}
                    onChange={(e) => updateCourse(i, "totalMarks", e.target.value)}
                    className="campus-input"
                  />
                  <button
                    type="button"
                    onClick={() => removeCourseRow(i)}
                    className="rounded-lg border border-red-200 px-2 text-xs font-semibold text-red-500 hover:bg-red-50"
                  >
                    ✕
                  </button>
                </div>
                <input
                  placeholder="Grade e.g. A"
                  value={c.grade}
                  onChange={(e) => updateCourse(i, "grade", e.target.value)}
                  className="campus-input sm:col-span-1"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="number"
            step="0.01"
            placeholder="GPA"
            value={form.gpa}
            onChange={(e) => setForm({ ...form, gpa: e.target.value })}
            className="campus-input"
          />
          <input
            type="number"
            step="0.01"
            placeholder="CGPA"
            value={form.cgpa}
            onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
            className="campus-input"
          />
          <input
            placeholder="Remarks (optional)"
            value={form.remarks}
            onChange={(e) => setForm({ ...form, remarks: e.target.value })}
            className="campus-input"
          />
        </div>

        <button type="submit" className="campus-button mt-2">
          Save Result
        </button>
      </form>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Uploaded Results</h2>
          <input
            type="number"
            placeholder="Filter by semester"
            value={semesterFilter}
            onChange={(e) => setSemesterFilter(e.target.value)}
            className="campus-input w-48"
          />
        </div>

        {records.length === 0 ? (
          <p className="text-sm text-gray-500">No results uploaded yet.</p>
        ) : (
          <div className="grid gap-3">
            {records.map((r) => (
              <div key={r._id} className="campus-card rounded-xl p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">
                      {r.student?.name}{" "}
                      <span className="text-xs text-gray-400">({r.student?.rollNumber || "no roll #"})</span>
                    </p>
                    <p className="text-sm text-gray-500">
                      Semester {r.semester} • {r.department || "—"} {r.program ? `• ${r.program}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-semibold ${
                        r.status === "published" ? "bg-green-50 text-green-600" : "bg-yellow-50 text-yellow-600"
                      }`}
                    >
                      {r.status.toUpperCase()}
                    </span>
                    <p className="mt-1 text-sm text-gray-500">GPA {r.gpa || "—"} / CGPA {r.cgpa || "—"}</p>
                  </div>
                </div>
                {r.courses?.length > 0 && (
                  <table className="mt-3 w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs uppercase text-gray-400">
                        <th className="py-1">Course</th>
                        <th className="py-1">Code</th>
                        <th className="py-1">Marks</th>
                        <th className="py-1">Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.courses.map((c, i) => (
                        <tr key={i} className="border-t">
                          <td className="py-1">{c.courseName}</td>
                          <td className="py-1">{c.courseCode}</td>
                          <td className="py-1">
                            {c.marksObtained} / {c.totalMarks}
                          </td>
                          <td className="py-1">{c.grade}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                <button
                  onClick={() => handleDelete(r._id)}
                  className="mt-3 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ExamBranchResults;
