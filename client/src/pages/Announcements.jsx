import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const ALL_ROLES = ["student", "teacher", "library_incharge", "fee_manager", "exam_branch", "admin", "superadmin", "parent"];

const PRIORITY_STYLES = {
  low: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  normal: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  high: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  urgent: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
};

const emptyForm = { title: "", content: "", audienceRoles: [], department: "", course: "", priority: "normal", pinned: false };

const Announcements = () => {
  const { user } = useAuth();
  const canCompose = ["teacher", "admin", "superadmin"].includes(user?.role);

  const [announcements, setAnnouncements] = useState([]);
  const [courses, setCourses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [message, setMessage] = useState("");

  const loadAnnouncements = () =>
    api.get("/announcements").then((res) => setAnnouncements(res.data.announcements));

  useEffect(() => {
    const loadCourses = () => {
      if (user?.role === "teacher") return api.get("/teacher/dashboard").then((res) => setCourses(res.data.courses));
      if (["admin", "superadmin"].includes(user?.role)) return api.get("/admin/courses").then((res) => setCourses(res.data.courses));
      return Promise.resolve();
    };

    Promise.all([loadAnnouncements(), loadCourses()])
      .catch((err) => setErrorMsg(err.response?.data?.message || "Failed to load announcements"))
      .finally(() => setLoading(false));
  }, [user?.role]);

  const toggleRole = (role) => {
    setForm((prev) => ({
      ...prev,
      audienceRoles: prev.audienceRoles.includes(role)
        ? prev.audienceRoles.filter((r) => r !== role)
        : [...prev.audienceRoles, role],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setMessage("");
    setPosting(true);
    try {
      await api.post("/announcements", {
        ...form,
        course: form.course || null,
      });
      setForm(emptyForm);
      setMessage("Announcement posted. Every matching user has been notified.");
      await loadAnnouncements();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to post announcement");
    } finally {
      setPosting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/announcements/${id}`);
      setAnnouncements((prev) => prev.filter((a) => a._id !== id));
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to delete announcement");
    }
  };

  return (
    <DashboardLayout title="Announcements">
      <div className="grid gap-6">
        {errorMsg && <p className="text-sm text-rose-500">{errorMsg}</p>}
        {message && <p className="text-sm text-emerald-600">{message}</p>}

        {canCompose && (
          <div className="campus-card rounded-xl p-4">
            <h2 className="mb-3 font-semibold text-campus-ink dark:text-slate-100">Post an Announcement</h2>
            <form onSubmit={handleSubmit} className="grid gap-3">
              <input
                required
                placeholder="Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="campus-input"
              />
              <textarea
                required
                rows={4}
                placeholder="Write your announcement..."
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                className="campus-input"
              />

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Send to (leave blank for everyone)
                </p>
                <div className="flex flex-wrap gap-2">
                  {ALL_ROLES.map((role) => (
                    <button
                      type="button"
                      key={role}
                      onClick={() => toggleRole(role)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition ${
                        form.audienceRoles.includes(role)
                          ? "border-primary bg-primary text-white"
                          : "border-slate-200 text-slate-600 hover:border-primary hover:text-primary dark:border-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {role.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  className="campus-input"
                >
                  <option value="low">Low priority</option>
                  <option value="normal">Normal priority</option>
                  <option value="high">High priority</option>
                  <option value="urgent">Urgent</option>
                </select>

                <input
                  placeholder="Department (optional)"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="campus-input"
                />

                {courses.length > 0 && (
                  <select
                    value={form.course}
                    onChange={(e) => setForm({ ...form, course: e.target.value })}
                    className="campus-input"
                  >
                    <option value="">All courses</option>
                    {courses.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.title} ({c.code})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={form.pinned}
                  onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
                />
                Pin to top
              </label>

              <button type="submit" disabled={posting} className="campus-button">
                {posting ? "Posting..." : "Post Announcement"}
              </button>
            </form>
          </div>
        )}

        <div>
          <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">All Announcements</h2>
          {loading ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Loading announcements...</p>
          ) : (
            <div className="grid gap-3">
              {announcements.map((a) => {
                const canDelete = a.author?._id === user?._id || ["admin", "superadmin"].includes(user?.role);
                return (
                  <div key={a._id} className="campus-card rounded-xl p-4">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      {a.pinned && <span className="text-sm">📌</span>}
                      <h3 className="font-semibold text-campus-ink dark:text-slate-100">{a.title}</h3>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${PRIORITY_STYLES[a.priority]}`}>
                        {a.priority}
                      </span>
                      {a.course && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {a.course.title}
                        </span>
                      )}
                      {a.department && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {a.department}
                        </span>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">{a.content}</p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 dark:text-slate-500">
                      <span>
                        {a.author?.name} ({a.author?.role}) • {new Date(a.createdAt).toLocaleString()}
                      </span>
                      {canDelete && (
                        <button onClick={() => handleDelete(a._id)} className="font-semibold text-rose-500 hover:underline">
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {announcements.length === 0 && (
                <p className="text-sm text-slate-500 dark:text-slate-400">No announcements yet.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Announcements;
