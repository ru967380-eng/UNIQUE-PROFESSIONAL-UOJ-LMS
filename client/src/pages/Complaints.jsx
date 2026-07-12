import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const STATUS_COLORS = {
  open: "bg-slate-100 text-slate-700 dark:bg-slate-700/60 dark:text-slate-300",
  in_progress: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
  resolved: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  dismissed: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
};

const PRIORITY_COLORS = {
  low: "text-slate-500 dark:text-slate-400",
  medium: "text-amber-600 dark:text-amber-400",
  high: "text-rose-600 dark:text-rose-400",
};

const Complaints = () => {
  const { user } = useAuth();
  const isAdmin = ["admin", "superadmin"].includes(user?.role);

  const [items, setItems] = useState([]);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [form, setForm] = useState({ category: "other", subject: "", description: "", priority: "medium", isAnonymous: false });
  const [notes, setNotes] = useState({});

  const load = async () => {
    try {
      const res = isAdmin ? await api.get("/complaints") : await api.get("/complaints/mine");
      setItems(res.data.complaints);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to load complaints");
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
      await api.post("/complaints", form);
      setMessage("Your complaint has been submitted.");
      setForm({ category: "other", subject: "", description: "", priority: "medium", isAnonymous: false });
      load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to submit complaint");
    }
  };

  const handleUpdate = async (id, status) => {
    try {
      await api.put(`/complaints/${id}`, { status, resolutionNotes: notes[id] });
      load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to update complaint");
    }
  };

  return (
    <DashboardLayout title="Complaints">
      <div className="grid gap-6">
        {message && <p className="text-sm text-emerald-600">{message}</p>}
        {errorMsg && <p className="text-sm text-rose-500">{errorMsg}</p>}

        <div className="campus-card rounded-xl p-4">
          <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">Submit a Complaint</h2>
          <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="campus-input">
              <option value="academic">Academic</option>
              <option value="harassment">Harassment</option>
              <option value="facility">Facility</option>
              <option value="administrative">Administrative</option>
              <option value="financial">Financial</option>
              <option value="other">Other</option>
            </select>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="campus-input">
              <option value="low">Low priority</option>
              <option value="medium">Medium priority</option>
              <option value="high">High priority</option>
            </select>
            <input required placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="campus-input sm:col-span-2" />
            <textarea required placeholder="Describe the issue" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="campus-input sm:col-span-2" rows={3} />
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 sm:col-span-2">
              <input type="checkbox" checked={form.isAnonymous} onChange={(e) => setForm({ ...form, isAnonymous: e.target.checked })} />
              Submit anonymously
            </label>
            <button type="submit" className="campus-button sm:col-span-2 sm:w-fit">Submit Complaint</button>
          </form>
        </div>

        <div>
          <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">
            {isAdmin ? "All Complaints" : "My Complaints"}
          </h2>
          <div className="grid gap-3">
            {items.map((c) => (
              <div key={c._id} className="campus-card rounded-xl p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-campus-ink dark:text-slate-100">{c.subject}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_COLORS[c.status]}`}>
                    {c.status.replace("_", " ")}
                  </span>
                </div>
                <p className="mt-1 text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  {c.category} • <span className={PRIORITY_COLORS[c.priority]}>{c.priority} priority</span> •{" "}
                  {c.submittedBy ? c.submittedBy.name : "Anonymous"}
                </p>
                <p className="mt-2 text-slate-600 dark:text-slate-300">{c.description}</p>
                {c.resolutionNotes && (
                  <p className="mt-2 rounded-md bg-teal-50 p-2 text-slate-700 dark:bg-teal-950/40 dark:text-slate-200">
                    Resolution: {c.resolutionNotes}
                  </p>
                )}
                {isAdmin && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <input
                      placeholder="Resolution notes..."
                      onChange={(e) => setNotes({ ...notes, [c._id]: e.target.value })}
                      className="campus-input max-w-xs text-xs"
                    />
                    <button onClick={() => handleUpdate(c._id, "in_progress")} className="campus-button-secondary text-xs">
                      In Progress
                    </button>
                    <button onClick={() => handleUpdate(c._id, "resolved")} className="campus-button text-xs">
                      Resolve
                    </button>
                    <button onClick={() => handleUpdate(c._id, "dismissed")} className="text-xs text-rose-500 hover:underline">
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
            {items.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">No complaints yet.</p>}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Complaints;
