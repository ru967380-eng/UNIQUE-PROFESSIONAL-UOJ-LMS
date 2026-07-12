import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const TYPE_COLORS = {
  academic: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
  exam: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
  holiday: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  event: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  deadline: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  meeting: "bg-slate-100 text-slate-700 dark:bg-slate-700/60 dark:text-slate-300",
};

const Calendar = () => {
  const { user } = useAuth();
  const canCreate = ["teacher", "admin", "superadmin"].includes(user?.role);

  const [events, setEvents] = useState([]);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    type: "event",
    startDate: "",
    endDate: "",
    location: "",
  });

  const load = async () => {
    try {
      const res = await api.get("/events");
      setEvents(res.data.events);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to load events");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMessage("");
    setErrorMsg("");
    try {
      await api.post("/events", form);
      setMessage("Event added to the calendar.");
      setForm({ title: "", description: "", type: "event", startDate: "", endDate: "", location: "" });
      load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to create event");
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/events/${id}`);
      load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to delete event");
    }
  };

  const upcoming = events.filter((e) => new Date(e.startDate) >= new Date(new Date().toDateString()));
  const past = events.filter((e) => new Date(e.startDate) < new Date(new Date().toDateString()));

  return (
    <DashboardLayout title="Academic Calendar">
      <div className="grid gap-6">
        {message && <p className="text-sm text-emerald-600">{message}</p>}
        {errorMsg && <p className="text-sm text-rose-500">{errorMsg}</p>}

        {canCreate && (
          <div className="campus-card rounded-xl p-4">
            <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">Add an Event</h2>
            <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="campus-input sm:col-span-2"
              />
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="campus-input">
                {Object.keys(TYPE_COLORS).map((t) => (
                  <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</option>
                ))}
              </select>
              <input
                placeholder="Location (optional)"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="campus-input"
              />
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">Start date</label>
                <input
                  required
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  className="campus-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">End date (optional)</label>
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  className="campus-input"
                />
              </div>
              <textarea
                placeholder="Description (optional)"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="campus-input sm:col-span-2"
                rows={2}
              />
              <button type="submit" className="campus-button sm:col-span-2 sm:w-fit">Add Event</button>
            </form>
          </div>
        )}

        <div>
          <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">Upcoming</h2>
          <div className="grid gap-3">
            {upcoming.map((ev) => (
              <div key={ev._id} className="campus-card flex items-start justify-between gap-3 rounded-xl p-4">
                <div>
                  <div className="mb-1 flex items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${TYPE_COLORS[ev.type]}`}>
                      {ev.type}
                    </span>
                    <p className="font-semibold text-campus-ink dark:text-slate-100">{ev.title}</p>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {new Date(ev.startDate).toLocaleDateString()}
                    {ev.endDate ? ` – ${new Date(ev.endDate).toLocaleDateString()}` : ""}
                    {ev.location ? ` • ${ev.location}` : ""}
                  </p>
                  {ev.description && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{ev.description}</p>}
                </div>
                {canCreate && (
                  <button onClick={() => handleDelete(ev._id)} className="text-xs text-rose-500 hover:underline">
                    Delete
                  </button>
                )}
              </div>
            ))}
            {upcoming.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">No upcoming events.</p>}
          </div>
        </div>

        {past.length > 0 && (
          <div>
            <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">Past</h2>
            <div className="grid gap-2">
              {past.map((ev) => (
                <div key={ev._id} className="campus-card rounded-xl p-3 text-sm opacity-70">
                  <span className={`mr-2 rounded-full px-2 py-0.5 text-xs font-semibold ${TYPE_COLORS[ev.type]}`}>
                    {ev.type}
                  </span>
                  {ev.title} — {new Date(ev.startDate).toLocaleDateString()}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Calendar;
