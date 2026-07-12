import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const TeacherLiveClasses = () => {
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [form, setForm] = useState({ title: "", course: "", scheduledFor: "" });
  const [errorMsg, setErrorMsg] = useState("");
  const [message, setMessage] = useState("");

  const loadAll = async () => {
    const [dashRes, classRes] = await Promise.all([
      api.get("/teacher/dashboard"),
      api.get("/teacher/live-classes"),
    ]);
    setCourses(dashRes.data.courses);
    setClasses(classRes.data.classes);
    if (dashRes.data.courses.length && !form.course) {
      setForm((f) => ({ ...f, course: dashRes.data.courses[0]._id }));
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSchedule = async (e) => {
    e.preventDefault();
    try {
      await api.post("/teacher/live-classes", form);
      setMessage("Class scheduled.");
      setForm({ ...form, title: "", scheduledFor: "" });
      await loadAll();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to schedule class");
    }
  };

  const handleStart = async (id) => {
    await api.put(`/teacher/live-classes/${id}/start`);
    await loadAll();
  };

  const handleEnd = async (id) => {
    await api.put(`/teacher/live-classes/${id}/end`);
    await loadAll();
  };

  const statusColor = { scheduled: "text-gray-500", live: "text-green-600", ended: "text-gray-400" };

  return (
    <DashboardLayout title="Live Classes">
      {errorMsg && <p className="text-red-500 text-sm mb-2">{errorMsg}</p>}
      {message && <p className="text-green-600 text-sm mb-2">{message}</p>}
      <p className="text-xs text-gray-400 mb-4">
        Live classes use free peer-to-peer video (WebRTC) over your own server's Socket.io
        connection — no paid video service required. Works well for small class sizes.
      </p>

      <div className="grid gap-6">
        <form onSubmit={handleSchedule} className="bg-white border rounded-xl p-4 grid sm:grid-cols-2 gap-3">
          <h2 className="sm:col-span-2 font-semibold">Schedule a Live Class</h2>
          <input required placeholder="Class Title" value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="border rounded-lg px-3 py-2" />
          <select value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })}
            className="border rounded-lg px-3 py-2">
            {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
          </select>
          <input required type="datetime-local" value={form.scheduledFor}
            onChange={(e) => setForm({ ...form, scheduledFor: e.target.value })}
            className="border rounded-lg px-3 py-2 sm:col-span-2" />
          <button type="submit" className="sm:col-span-2 bg-primary text-white rounded-lg py-2 font-medium">
            Schedule
          </button>
        </form>

        <div className="grid gap-3">
          {classes.map((c) => (
            <div key={c._id} className="bg-white border rounded-xl p-4 flex justify-between items-center">
              <div>
                <p className="font-medium">{c.title}</p>
                <p className="text-sm text-gray-500">{c.course?.title} • {new Date(c.scheduledFor).toLocaleString()}</p>
                <p className={`text-xs font-medium ${statusColor[c.status]}`}>{c.status.toUpperCase()}</p>
              </div>
              <div className="flex gap-2">
                {c.status === "scheduled" && (
                  <button onClick={() => handleStart(c._id)} className="text-xs bg-green-600 text-white px-3 py-1.5 rounded-lg">
                    Start
                  </button>
                )}
                {c.status === "live" && (
                  <>
                    <Link to={`/live-class/${c._id}`} className="text-xs bg-primary text-white px-3 py-1.5 rounded-lg">
                      Enter Room
                    </Link>
                    <button onClick={() => handleEnd(c._id)} className="text-xs bg-red-50 text-red-600 px-3 py-1.5 rounded-lg">
                      End
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default TeacherLiveClasses;
