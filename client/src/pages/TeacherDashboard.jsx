import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const TeacherDashboard = () => {
  const [data, setData] = useState({ courses: [], assignments: [] });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [availableStudents, setAvailableStudents] = useState({});
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [courseForm, setCourseForm] = useState({ title: "", code: "", department: "", creditHours: 3 });
  const [saving, setSaving] = useState(false);

  const loadDashboard = async () => {
    try {
      const res = await api.get("/teacher/dashboard");
      setData(res.data);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/teacher/courses", courseForm);
      setCourseForm({ title: "", code: "", department: "", creditHours: 3 });
      setShowCourseForm(false);
      await loadDashboard();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to create course");
    } finally {
      setSaving(false);
    }
  };

  const loadAvailableStudents = async (courseId) => {
    try {
      const res = await api.get(`/teacher/courses/${courseId}/available-students`);
      setAvailableStudents((current) => ({ ...current, [courseId]: res.data.students }));
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to load students");
    }
  };

  const handleEnrollStudent = async (courseId, studentId) => {
    if (!studentId) return;
    try {
      setErrorMsg("");
      const res = await api.post(`/teacher/courses/${courseId}/enroll`, { studentId });
      setSuccessMsg(res.data.message || "Student enrolled successfully.");
      await loadDashboard();
      await loadAvailableStudents(courseId);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to enroll student");
    }
  };

  return (
    <DashboardLayout title="Teacher Dashboard">
      {loading && <p className="text-gray-500">Loading your dashboard...</p>}
      {errorMsg && <p className="text-red-500 mb-4">{errorMsg}</p>}
      {successMsg && <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">{successMsg}</p>}

      {!loading && (
        <div className="grid gap-6">
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold">My Courses</h2>
              <button
                onClick={() => setShowCourseForm(!showCourseForm)}
                className="text-sm bg-primary text-white px-3 py-1.5 rounded-lg hover:opacity-90"
              >
                {showCourseForm ? "Cancel" : "+ New Course"}
              </button>
            </div>

            {showCourseForm && (
              <form
                onSubmit={handleCreateCourse}
                className="bg-white border rounded-xl p-4 mb-4 grid sm:grid-cols-2 gap-3"
              >
                <input
                  required
                  placeholder="Course Title"
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  className="border rounded-lg px-3 py-2"
                />
                <input
                  required
                  placeholder="Course Code (e.g. CS101)"
                  value={courseForm.code}
                  onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
                  className="border rounded-lg px-3 py-2"
                />
                <input
                  placeholder="Department"
                  value={courseForm.department}
                  onChange={(e) => setCourseForm({ ...courseForm, department: e.target.value })}
                  className="border rounded-lg px-3 py-2"
                />
                <input
                  type="number"
                  placeholder="Credit Hours"
                  value={courseForm.creditHours}
                  onChange={(e) => setCourseForm({ ...courseForm, creditHours: e.target.value })}
                  className="border rounded-lg px-3 py-2"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="sm:col-span-2 bg-primary text-white rounded-lg py-2 font-medium hover:opacity-90 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Create Course"}
                </button>
              </form>
            )}

            {data.courses.length === 0 ? (
              <p className="text-gray-500 text-sm">You haven't created any courses yet.</p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.courses.map((course) => (
                  <div key={course._id} className="bg-white rounded-xl shadow-sm p-4 border">
                    <h3 className="font-semibold">{course.title}</h3>
                    <p className="text-sm text-gray-500">{course.code}</p>
                    <p className="text-sm mt-2">{course.students?.length || 0} students enrolled</p>
                    <div className="mt-4 grid gap-2">
                      {!availableStudents[course._id] ? (
                        <button
                          onClick={() => loadAvailableStudents(course._id)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-primary hover:bg-teal-50"
                        >
                          Enroll Student
                        </button>
                      ) : (
                        <select
                          defaultValue=""
                          onChange={(e) => handleEnrollStudent(course._id, e.target.value)}
                          className="rounded-lg border px-3 py-2 text-sm"
                        >
                          <option value="">
                            {availableStudents[course._id].length ? "Select student to enroll" : "No available students"}
                          </option>
                          {availableStudents[course._id].map((student) => (
                            <option key={student._id} value={student._id}>
                              {student.name} ({student.rollNumber || student.email})
                            </option>
                          ))}
                        </select>
                      )}
                      {course.students?.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {course.students.map((student) => (
                            <span key={student._id} className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">
                              {student.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-3">Assignments</h2>
            {data.assignments.length === 0 ? (
              <p className="text-gray-500 text-sm">No assignments created yet.</p>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border divide-y">
                {data.assignments.map((a) => (
                  <div key={a._id} className="p-4 flex justify-between items-center">
                    <div>
                      <p className="font-medium">{a.title}</p>
                      <p className="text-sm text-gray-500">{a.course?.title}</p>
                    </div>
                    <span className="text-sm text-gray-500">
                      Due {new Date(a.deadline).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </DashboardLayout>
  );
};

export default TeacherDashboard;
