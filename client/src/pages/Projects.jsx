import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import UserPicker from "../components/UserPicker";
import api from "../services/api";

const STATUS_COLORS = {
  proposed: "bg-slate-100 text-slate-700 dark:bg-slate-700/60 dark:text-slate-300",
  approved: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
  ongoing: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  completed: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  rejected: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
};

const Projects = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [form, setForm] = useState({ title: "", description: "", supervisor: "", department: "", semester: "" });
  const [editing, setEditing] = useState({}); // { [projectId]: { repoUrl, demoUrl, status, grade } }

  const load = async () => {
    try {
      const res = await api.get("/projects");
      setProjects(res.data.projects);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to load projects");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMessage("");
    setErrorMsg("");
    if (!form.supervisor) {
      setErrorMsg("Please select a supervisor from the search results.");
      return;
    }
    try {
      await api.post("/projects", form);
      setMessage("Project submitted.");
      setForm({ title: "", description: "", supervisor: "", department: "", semester: "" });
      load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to create project");
    }
  };

  const handleUpdate = async (id) => {
    setMessage("");
    setErrorMsg("");
    try {
      await api.put(`/projects/${id}`, editing[id] || {});
      setMessage("Project updated.");
      load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to update project");
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/projects/${id}`);
      load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to delete project");
    }
  };

  const isSupervisorOrAdmin = (project) =>
    project.supervisor?._id === user?._id || ["admin", "superadmin"].includes(user?.role);

  return (
    <DashboardLayout title="Projects">
      <div className="grid gap-6">
        {message && <p className="text-sm text-emerald-600">{message}</p>}
        {errorMsg && <p className="text-sm text-rose-500">{errorMsg}</p>}

        {(user?.role === "student" || user?.role === "teacher" || ["admin", "superadmin"].includes(user?.role)) && (
          <div className="campus-card rounded-xl p-4">
            <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">
              {user?.role === "student" ? "Propose a Project" : "Create a Project"}
            </h2>
            <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="campus-input sm:col-span-2"
              />
              <UserPicker
                role="teacher"
                value={form.supervisor}
                placeholder="Search for a supervisor (teacher)..."
                onSelect={(u) => setForm({ ...form, supervisor: u ? u._id : "" })}
              />
              <input
                placeholder="Department"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="campus-input"
              />
              <input
                type="number"
                placeholder="Semester"
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
                className="campus-input"
              />
              <textarea
                placeholder="Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="campus-input sm:col-span-2"
                rows={2}
              />
              <button type="submit" className="campus-button sm:col-span-2 sm:w-fit">Submit</button>
            </form>
          </div>
        )}

        <div className="grid gap-4">
          {projects.map((p) => (
            <div key={p._id} className="campus-card rounded-xl p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-campus-ink dark:text-slate-100">{p.title}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Supervisor: {p.supervisor?.name} • Students: {p.students?.map((s) => s.name).join(", ")}
                  </p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_COLORS[p.status]}`}>
                  {p.status}
                </span>
              </div>
              {p.description && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{p.description}</p>}
              {p.grade && <p className="mt-1 text-sm font-semibold text-primary">Grade: {p.grade}</p>}

              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {p.repoUrl && (
                  <a href={p.repoUrl} target="_blank" rel="noreferrer" className="text-primary underline">
                    Repository
                  </a>
                )}
                {p.demoUrl && (
                  <a href={p.demoUrl} target="_blank" rel="noreferrer" className="text-primary underline">
                    Demo
                  </a>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-700">
                <input
                  placeholder="Repo URL"
                  defaultValue={p.repoUrl}
                  onChange={(e) => setEditing({ ...editing, [p._id]: { ...editing[p._id], repoUrl: e.target.value } })}
                  className="campus-input max-w-[10rem] text-xs"
                />
                <input
                  placeholder="Demo URL"
                  defaultValue={p.demoUrl}
                  onChange={(e) => setEditing({ ...editing, [p._id]: { ...editing[p._id], demoUrl: e.target.value } })}
                  className="campus-input max-w-[10rem] text-xs"
                />
                {isSupervisorOrAdmin(p) && (
                  <>
                    <select
                      defaultValue={p.status}
                      onChange={(e) => setEditing({ ...editing, [p._id]: { ...editing[p._id], status: e.target.value } })}
                      className="campus-input max-w-[9rem] text-xs"
                    >
                      {Object.keys(STATUS_COLORS).map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <input
                      placeholder="Grade"
                      defaultValue={p.grade}
                      onChange={(e) => setEditing({ ...editing, [p._id]: { ...editing[p._id], grade: e.target.value } })}
                      className="campus-input max-w-[6rem] text-xs"
                    />
                  </>
                )}
                <button onClick={() => handleUpdate(p._id)} className="campus-button-secondary text-xs">
                  Save
                </button>
                {isSupervisorOrAdmin(p) && (
                  <button onClick={() => handleDelete(p._id)} className="text-xs text-rose-500 hover:underline">
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
          {projects.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">No projects yet.</p>}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Projects;
