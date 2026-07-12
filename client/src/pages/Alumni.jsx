import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const Alumni = () => {
  const { user } = useAuth();
  const isAdmin = ["admin", "superadmin"].includes(user?.role);

  const [profiles, setProfiles] = useState([]);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    graduationYear: "",
    department: "",
    degreeProgram: "",
    currentCompany: "",
    currentPosition: "",
    linkedIn: "",
    bio: "",
  });

  const load = async () => {
    try {
      const res = await api.get("/alumni");
      setProfiles(res.data.profiles);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to load alumni directory");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setErrorMsg("");
    try {
      await api.post("/alumni", form);
      setMessage(isAdmin ? "Profile added." : "Profile submitted — pending admin verification.");
      setForm({
        name: "",
        email: "",
        graduationYear: "",
        department: "",
        degreeProgram: "",
        currentCompany: "",
        currentPosition: "",
        linkedIn: "",
        bio: "",
      });
      load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to submit profile");
    }
  };

  const handleVerify = async (id) => {
    try {
      await api.put(`/alumni/${id}/verify`);
      load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to verify profile");
    }
  };

  return (
    <DashboardLayout title="Alumni Portal">
      <div className="grid gap-6">
        {message && <p className="text-sm text-emerald-600">{message}</p>}
        {errorMsg && <p className="text-sm text-rose-500">{errorMsg}</p>}

        <div className="campus-card rounded-xl p-4">
          <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">Add Your Alumni Profile</h2>
          <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
            <input required placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="campus-input" />
            <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="campus-input" />
            <input required type="number" placeholder="Graduation year" value={form.graduationYear} onChange={(e) => setForm({ ...form, graduationYear: e.target.value })} className="campus-input" />
            <input placeholder="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="campus-input" />
            <input placeholder="Degree program" value={form.degreeProgram} onChange={(e) => setForm({ ...form, degreeProgram: e.target.value })} className="campus-input" />
            <input placeholder="Current company" value={form.currentCompany} onChange={(e) => setForm({ ...form, currentCompany: e.target.value })} className="campus-input" />
            <input placeholder="Current position" value={form.currentPosition} onChange={(e) => setForm({ ...form, currentPosition: e.target.value })} className="campus-input" />
            <input placeholder="LinkedIn URL" value={form.linkedIn} onChange={(e) => setForm({ ...form, linkedIn: e.target.value })} className="campus-input" />
            <textarea placeholder="Short bio" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="campus-input sm:col-span-2" rows={2} />
            <button type="submit" className="campus-button sm:col-span-2 sm:w-fit">Submit Profile</button>
          </form>
        </div>

        <div>
          <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">Directory</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {profiles.map((p) => (
              <div key={p._id} className="campus-card rounded-xl p-4 text-sm">
                <p className="font-semibold text-campus-ink dark:text-slate-100">{p.name}</p>
                <p className="text-slate-500 dark:text-slate-400">
                  {p.degreeProgram} • Class of {p.graduationYear}
                </p>
                {p.currentPosition && (
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    {p.currentPosition} at {p.currentCompany}
                  </p>
                )}
                {p.linkedIn && (
                  <a href={p.linkedIn} target="_blank" rel="noreferrer" className="mt-1 block text-xs text-primary underline">
                    LinkedIn
                  </a>
                )}
                {!p.isVerified && (
                  <span className="mt-2 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                    Pending verification
                  </span>
                )}
                {isAdmin && !p.isVerified && (
                  <button onClick={() => handleVerify(p._id)} className="mt-2 block text-xs text-primary hover:underline">
                    Verify profile
                  </button>
                )}
              </div>
            ))}
            {profiles.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">No alumni profiles yet.</p>}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Alumni;
