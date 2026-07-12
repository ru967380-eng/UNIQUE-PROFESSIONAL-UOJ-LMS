import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const TeacherAssignments = () => {
  const [data, setData] = useState({ courses: [], assignments: [] });
  const [form, setForm] = useState({ title: "", description: "", course: "", deadline: "", maxMarks: 100 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const selectedCourse = useMemo(
    () => data.courses.find((course) => course._id === form.course),
    [data.courses, form.course]
  );

  const load = async () => {
    try {
      const res = await api.get("/teacher/dashboard");
      setData(res.data);
      if (!form.course && res.data.courses.length) {
        setForm((current) => ({ ...current, course: res.data.courses[0]._id }));
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to load assignments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createAssignment = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setErrorMsg("");
    try {
      await api.post("/teacher/assignments", form);
      setForm({ title: "", description: "", course: form.course, deadline: "", maxMarks: 100 });
      setMessage("Assignment created successfully.");
      await load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to create assignment");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Teacher Assignments">
      {loading && <p className="text-gray-500">Loading assignments...</p>}
      {errorMsg && <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600">{errorMsg}</p>}
      {message && <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">{message}</p>}

      {!loading && (
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <form onSubmit={createAssignment} className="grid gap-3 rounded-xl border bg-white p-4">
            <h2 className="text-lg font-semibold">Create Assignment</h2>
            <select
              required
              value={form.course}
              onChange={(e) => setForm({ ...form, course: e.target.value })}
              className="rounded-lg border px-3 py-2"
            >
              <option value="">Select course</option>
              {data.courses.map((course) => (
                <option key={course._id} value={course._id}>{course.title} ({course.code})</option>
              ))}
            </select>
            <input
              required
              placeholder="Assignment title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="rounded-lg border px-3 py-2"
            />
            <textarea
              rows={5}
              placeholder="Instructions"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="rounded-lg border px-3 py-2"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                type="datetime-local"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="rounded-lg border px-3 py-2"
              />
              <input
                type="number"
                min="1"
                placeholder="Max marks"
                value={form.maxMarks}
                onChange={(e) => setForm({ ...form, maxMarks: Number(e.target.value) })}
                className="rounded-lg border px-3 py-2"
              />
            </div>
            <button disabled={saving || data.courses.length === 0} className="rounded-lg bg-primary py-2 font-medium text-white disabled:opacity-50">
              {saving ? "Saving..." : "Create Assignment"}
            </button>
            {data.courses.length === 0 && <p className="text-sm text-slate-500">Create a course first, then assignments can be added.</p>}
            {selectedCourse && <p className="text-sm text-slate-500">{selectedCourse.students?.length || 0} enrolled students will see this assignment.</p>}
          </form>

          <section className="rounded-xl border bg-white">
            <div className="border-b p-4">
              <h2 className="text-lg font-semibold">Assignments</h2>
            </div>
            {data.assignments.length === 0 ? (
              <p className="p-4 text-sm text-slate-500">No assignments created yet.</p>
            ) : (
              <div className="divide-y">
                {data.assignments.map((assignment) => (
                  <div key={assignment._id} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{assignment.title}</p>
                        <p className="text-sm text-slate-500">{assignment.course?.title} - {assignment.maxMarks} marks</p>
                      </div>
                      <span className="text-sm text-slate-500">Due {new Date(assignment.deadline).toLocaleString()}</span>
                    </div>
                    {assignment.description && <p className="mt-2 text-sm text-slate-600">{assignment.description}</p>}
                    <p className="mt-2 text-xs font-semibold text-primary">{assignment.submissions?.length || 0} submissions</p>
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

export default TeacherAssignments;
