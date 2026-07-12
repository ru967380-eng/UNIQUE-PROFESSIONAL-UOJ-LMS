import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Brand, { CAMPUS_SRC, LOGO_SRC } from "../components/Brand";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login, loading, error } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const user = await login(email, password);
      if (user.role === "student") navigate("/student/dashboard");
      else if (user.role === "teacher") navigate("/teacher/dashboard");
      else if (user.role === "library_incharge") navigate("/library/dashboard");
      else if (user.role === "fee_manager") navigate("/finance/dashboard");
      else if (user.role === "exam_branch") navigate("/exam/dashboard");
      else if (user.role === "admin" || user.role === "superadmin") navigate("/admin/dashboard");
      else navigate("/login");
    } catch {
      // error is already shown via context
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white lg:grid lg:grid-cols-[1.08fr_0.92fr]">
      <section className="relative flex h-56 shrink-0 flex-col justify-end overflow-hidden bg-campus-ink p-6 text-white sm:h-64 sm:p-8 lg:h-auto lg:justify-between lg:p-12">
        <img src={CAMPUS_SRC} alt="University of Jhang campus" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-campus-ink/95 via-campus-ink/55 to-campus-ink/10 lg:bg-gradient-to-r lg:from-campus-ink/90 lg:via-campus-ink/62 lg:to-campus-ink/20" />
        <div className="relative">
          <div className="mb-3 inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/90 px-3 py-1.5 text-xs font-semibold text-campus-ink shadow-glow backdrop-blur sm:gap-3 sm:px-4 sm:py-2 sm:text-sm lg:mb-10">
            <img src={LOGO_SRC} alt="" className="h-7 w-7 object-contain sm:h-10 sm:w-10" />
            University of Jhang Digital Campus
          </div>
          <h1 className="max-w-3xl text-2xl font-black leading-tight sm:text-3xl lg:text-5xl">
            A modern LMS for learning, teaching, finance, library and live classes.
          </h1>
          <p className="mt-6 hidden max-w-2xl text-lg text-white/80 lg:block">
            Manage students, teachers, courses, quizzes, attendance, challans, books, video rooms and AI study support from one professional interface.
          </p>
        </div>
        <div className="relative hidden grid-cols-3 gap-4 lg:grid">
          {["Smart Attendance", "Live Classes", "Fee Records"].map((item) => (
            <div key={item} className="rounded-lg border border-white/15 bg-white/10 p-4 text-sm font-semibold backdrop-blur">
              {item}
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-1 items-center justify-center p-6">
        <form onSubmit={handleSubmit} className="glass-panel w-full max-w-md rounded-3xl p-8">
          <div className="mb-7 flex flex-col items-center text-center">
            <Brand />
            <h1 className="text-3xl font-black text-campus-ink">University of Jhang LMS</h1>
            <p className="mt-2 text-sm text-slate-500">Sign in to your digital campus account</p>
          </div>

          {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}

          <label className="mb-1 block text-sm font-semibold text-slate-700">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="campus-input mb-4"
            placeholder="you@uoj.edu.pk"
          />

          <div className="mb-1 flex items-center justify-between">
            <label className="block text-sm font-semibold text-slate-700">Password</label>
            <Link to="/forgot-password" className="text-xs font-semibold text-primary">
              Forgot password?
            </Link>
          </div>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="campus-input mb-6"
            placeholder="Password"
          />

          <button type="submit" disabled={loading} className="campus-button w-full py-3">
            {loading ? "Signing in..." : "Sign In"}
          </button>

          <p className="mt-5 text-center text-sm text-slate-500">
            Don't have an account?{" "}
            <Link to="/register" className="font-semibold text-primary">
              Register
            </Link>
          </p>
          <p className="mt-2 text-center text-xs text-slate-400">
            Didn't get a verification email?{" "}
            <Link to="/resend-verification" className="font-semibold text-primary">
              Resend it
            </Link>
          </p>
        </form>
      </section>
    </div>
  );
};

export default Login;
