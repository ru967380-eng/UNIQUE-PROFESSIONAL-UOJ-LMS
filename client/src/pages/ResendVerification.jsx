import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { LOGO_SRC } from "../components/Brand";

const ResendVerification = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api.post("/auth/resend-verification", { email });
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="glass-panel w-full max-w-md rounded-3xl p-8">
        <div className="mb-7 text-center">
          <img src={LOGO_SRC} alt="University of Jhang" className="mx-auto mb-4 h-14 w-14 object-contain" />
          <h1 className="text-3xl font-black text-campus-ink">Resend Verification Email</h1>
          <p className="mt-2 text-sm text-slate-500">
            Enter your account email and, if it's unverified, we'll send a new verification link.
          </p>
        </div>

        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}

        {sent ? (
          <div className="rounded-lg bg-green-50 p-4 text-sm text-green-700">
            If an unverified account exists for <strong>{email}</strong>, a new verification email has been sent.
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="campus-input mb-6"
              placeholder="you@uoj.edu.pk"
            />

            <button type="submit" disabled={loading} className="campus-button w-full py-3">
              {loading ? "Sending..." : "Resend Verification Email"}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-slate-500">
          <Link to="/login" className="font-semibold text-primary">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ResendVerification;
