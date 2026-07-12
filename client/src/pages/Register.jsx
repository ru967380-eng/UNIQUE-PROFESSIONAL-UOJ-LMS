import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LOGO_SRC } from "../components/Brand";

const Register = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "student",
    rollNumber: "",
    department: "",
    employeeId: "",
    staffCode: "",
  });
  const { register, loading, error } = useAuth();
  const navigate = useNavigate();

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const user = await register(form);
      if (user.role === "student") navigate("/student/dashboard");
      else if (user.role === "teacher") navigate("/teacher/dashboard");
      else if (user.role === "library_incharge") navigate("/library/dashboard");
      else if (user.role === "fee_manager") navigate("/finance/dashboard");
      else if (user.role === "exam_branch") navigate("/exam/dashboard");
      else navigate("/login");
    } catch {
      // error already shown
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={handleSubmit} className="glass-panel w-full max-w-lg rounded-3xl p-8">
        <div className="mb-7 text-center">
          <img
            src={LOGO_SRC}
            alt="University of Jhang"
            className="mx-auto mb-4 h-14 w-14 object-contain"
          />
          <h1 className="text-3xl font-black text-campus-ink">Join University of Jhang LMS</h1>
          <p className="mt-2 text-sm text-slate-500">Create a student or teacher account for the digital campus.</p>
        </div>

        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-slate-700">
            I am a
            <select value={form.role} onChange={update("role")} className="campus-input mt-1">
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
              <option value="library_incharge">Library Incharge</option>
              <option value="fee_manager">Fee Manager</option>
              <option value="exam_branch">Exam Branch</option>
            </select>
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Department
            <input value={form.department} onChange={update("department")} className="campus-input mt-1" />
          </label>

          <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">
            Full Name
            <input required value={form.name} onChange={update("name")} className="campus-input mt-1" />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Email
            <input type="email" required value={form.email} onChange={update("email")} className="campus-input mt-1" />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Password
            <input type="password" required minLength={6} value={form.password} onChange={update("password")} className="campus-input mt-1" />
          </label>

          {form.role === "student" ? (
            <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">
              Roll Number
              <input value={form.rollNumber} onChange={update("rollNumber")} className="campus-input mt-1" />
            </label>
          ) : form.role === "teacher" ? (
            <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">
              Employee ID
              <input value={form.employeeId} onChange={update("employeeId")} className="campus-input mt-1" />
            </label>
          ) : (
            <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">
              Staff Code
              <input value={form.staffCode} onChange={update("staffCode")} className="campus-input mt-1" />
            </label>
          )}
        </div>

        <button type="submit" disabled={loading} className="campus-button mt-6 w-full py-3">
          {loading ? "Creating account..." : "Create Account"}
        </button>

        <p className="mt-5 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-primary">
            Sign In
          </Link>
        </p>
      </form>
    </div>
  );
};

export default Register;
