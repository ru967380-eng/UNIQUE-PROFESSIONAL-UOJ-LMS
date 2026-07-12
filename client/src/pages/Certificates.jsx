import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import UserPicker from "../components/UserPicker";
import api from "../services/api";

const TYPE_LABELS = {
  completion: "Completion",
  achievement: "Achievement",
  participation: "Participation",
  internship: "Internship",
  merit: "Merit",
  other: "Other",
};

const Certificates = () => {
  const { user } = useAuth();
  const canIssue = ["teacher", "admin", "superadmin"].includes(user?.role);

  const [certificates, setCertificates] = useState([]);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Issue form (teacher/admin)
  const [form, setForm] = useState({ student: "", title: "", description: "", type: "completion", certificateUrl: "" });

  // Verify form (anyone)
  const [code, setCode] = useState("");
  const [verifyResult, setVerifyResult] = useState(null);

  const load = async () => {
    try {
      if (canIssue) {
        const res = await api.get("/certificates");
        setCertificates(res.data.certificates);
      } else {
        const res = await api.get("/certificates/mine");
        setCertificates(res.data.certificates);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to load certificates");
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleIssue = async (e) => {
    e.preventDefault();
    setMessage("");
    setErrorMsg("");
    if (!form.student) {
      setErrorMsg("Please select a student from the search results.");
      return;
    }
    try {
      await api.post("/certificates", form);
      setMessage("Certificate issued successfully.");
      setForm({ student: "", title: "", description: "", type: "completion", certificateUrl: "" });
      load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to issue certificate");
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setVerifyResult(null);
    try {
      const res = await api.get(`/certificates/verify/${code.trim()}`);
      setVerifyResult(res.data);
    } catch (err) {
      setVerifyResult({ valid: false, message: err.response?.data?.message || "Verification failed" });
    }
  };

  return (
    <DashboardLayout title="Certificates">
      <div className="grid gap-6">
        {message && <p className="text-sm text-emerald-600">{message}</p>}
        {errorMsg && <p className="text-sm text-rose-500">{errorMsg}</p>}

        {canIssue && (
          <div className="campus-card rounded-xl p-4">
            <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">Issue a Certificate</h2>
            <form onSubmit={handleIssue} className="grid gap-3 sm:grid-cols-2">
              <UserPicker
                role="student"
                value={form.student}
                placeholder="Search for a student..."
                onSelect={(u) => setForm({ ...form, student: u ? u._id : "" })}
              />
              <input
                required
                placeholder="Certificate title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="campus-input"
              />
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="campus-input"
              >
                {Object.entries(TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <input
                placeholder="Certificate file URL (optional)"
                value={form.certificateUrl}
                onChange={(e) => setForm({ ...form, certificateUrl: e.target.value })}
                className="campus-input"
              />
              <textarea
                placeholder="Description (optional)"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="campus-input sm:col-span-2"
                rows={2}
              />
              <button type="submit" className="campus-button sm:col-span-2 sm:w-fit">Issue Certificate</button>
            </form>
          </div>
        )}

        <div className="campus-card rounded-xl p-4">
          <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">Verify a Certificate</h2>
          <form onSubmit={handleVerify} className="flex flex-wrap gap-2">
            <input
              placeholder="Verification code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="campus-input max-w-xs"
            />
            <button type="submit" className="campus-button-secondary">Verify</button>
          </form>
          {verifyResult && (
            <div className="mt-3 text-sm">
              {verifyResult.valid ? (
                <p className="text-emerald-600">
                  ✔ Valid — "{verifyResult.certificate.title}" issued to {verifyResult.certificate.student?.name} by{" "}
                  {verifyResult.certificate.issuedBy?.name}.
                </p>
              ) : (
                <p className="text-rose-500">✘ {verifyResult.message}</p>
              )}
            </div>
          )}
        </div>

        <div>
          <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">
            {canIssue ? "All Issued Certificates" : "My Certificates"}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {certificates.map((c) => (
              <div key={c._id} className="campus-card rounded-xl p-4 text-sm">
                <p className="font-semibold text-campus-ink dark:text-slate-100">{c.title}</p>
                {c.student?.name && <p className="text-slate-500 dark:text-slate-400">{c.student.name}</p>}
                <p className="mt-1 text-xs uppercase tracking-wide text-primary">{TYPE_LABELS[c.type]}</p>
                <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                  Issued {new Date(c.issueDate).toLocaleDateString()} by {c.issuedBy?.name}
                </p>
                <p className="mt-1 font-mono text-xs text-slate-400 dark:text-slate-500">{c.verificationCode}</p>
              </div>
            ))}
            {certificates.length === 0 && (
              <p className="text-sm text-slate-500 dark:text-slate-400">No certificates yet.</p>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Certificates;
