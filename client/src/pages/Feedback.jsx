import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const STATUS_COLORS = {
  open: "bg-slate-100 text-slate-700 dark:bg-slate-700/60 dark:text-slate-300",
  reviewed: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
  resolved: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
};

const Feedback = () => {
  const { user } = useAuth();
  const canManage = ["teacher", "admin", "superadmin"].includes(user?.role);

  const [items, setItems] = useState([]);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [form, setForm] = useState({ category: "general", subject: "", message: "", rating: "", isAnonymous: false });
  const [responses, setResponses] = useState({});

  const load = async () => {
    try {
      const res = canManage ? await api.get("/feedback") : await api.get("/feedback/mine");
      setItems(res.data.feedback);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to load feedback");
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setErrorMsg("");
    try {
      await api.post("/feedback", { ...form, rating: form.rating ? Number(form.rating) : undefined });
      setMessage("Thanks — your feedback was submitted.");
      setForm({ category: "general", subject: "", message: "", rating: "", isAnonymous: false });
      load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to submit feedback");
    }
  };

  const handleRespond = async (id, status) => {
    try {
      await api.put(`/feedback/${id}`, { status, response: responses[id] });
      load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to update feedback");
    }
  };

  return (
    <DashboardLayout title="Feedback">
      <div className="grid gap-6">
        {message && <p className="text-sm text-emerald-600">{message}</p>}
        {errorMsg && <p className="text-sm text-rose-500">{errorMsg}</p>}

        <div className="campus-card rounded-xl p-4">
          <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">Share Your Feedback</h2>
          <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="campus-input">
              <option value="general">General</option>
              <option value="course">Course</option>
              <option value="teacher">Teacher</option>
              <option value="facility">Facility</option>
              <option value="system">System / LMS</option>
            </select>
            <select value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })} className="campus-input">
              <option value="">No rating</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n} star{n > 1 ? "s" : ""}</option>
              ))}
            </select>
            <input required placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="campus-input sm:col-span-2" />
            <textarea required placeholder="Your feedback" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="campus-input sm:col-span-2" rows={3} />
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 sm:col-span-2">
              <input type="checkbox" checked={form.isAnonymous} onChange={(e) => setForm({ ...form, isAnonymous: e.target.checked })} />
              Submit anonymously
            </label>
            <button type="submit" className="campus-button sm:col-span-2 sm:w-fit">Submit Feedback</button>
          </form>
        </div>

        <div>
          <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">
            {canManage ? "Feedback Inbox" : "My Feedback"}
          </h2>
          <div className="grid gap-3">
            {items.map((f) => (
              <div key={f._id} className="campus-card rounded-xl p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-campus-ink dark:text-slate-100">{f.subject}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_COLORS[f.status]}`}>
                    {f.status}
                  </span>
                </div>
                <p className="mt-1 text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  {f.category} {f.rating ? `• ${f.rating}★` : ""} {f.submittedBy ? `• ${f.submittedBy.name}` : "• Anonymous"}
                </p>
                <p className="mt-2 text-slate-600 dark:text-slate-300">{f.message}</p>
                {f.response && (
                  <p className="mt-2 rounded-md bg-teal-50 p-2 text-slate-700 dark:bg-teal-950/40 dark:text-slate-200">
                    Response: {f.response}
                  </p>
                )}
                {canManage && ["admin", "superadmin"].includes(user?.role) && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <input
                      placeholder="Write a response..."
                      onChange={(e) => setResponses({ ...responses, [f._id]: e.target.value })}
                      className="campus-input max-w-xs text-xs"
                    />
                    <button onClick={() => handleRespond(f._id, "reviewed")} className="campus-button-secondary text-xs">
                      Mark Reviewed
                    </button>
                    <button onClick={() => handleRespond(f._id, "resolved")} className="campus-button text-xs">
                      Resolve
                    </button>
                  </div>
                )}
              </div>
            ))}
            {items.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">No feedback yet.</p>}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Feedback;
