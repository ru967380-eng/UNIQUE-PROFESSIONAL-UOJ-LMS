import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { LOGO_SRC } from "../components/Brand";

const VerifyEmail = () => {
  const { token } = useParams();
  const [status, setStatus] = useState("verifying"); // verifying | success | error
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    const verify = async () => {
      try {
        const res = await api.get(`/auth/verify-email/${token}`);
        if (!cancelled) {
          setStatus("success");
          setMessage(res.data.message || "Email verified successfully.");
        }
      } catch (err) {
        if (!cancelled) {
          setStatus("error");
          setMessage(err.response?.data?.message || "Verification link is invalid or has expired.");
        }
      }
    };

    verify();
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="glass-panel w-full max-w-md rounded-3xl p-8 text-center">
        <img src={LOGO_SRC} alt="University of Jhang" className="mx-auto mb-4 h-14 w-14 object-contain" />
        <h1 className="text-3xl font-black text-campus-ink">Email Verification</h1>

        <div className="mt-6">
          {status === "verifying" && <p className="text-sm text-slate-500">Verifying your email address...</p>}

          {status === "success" && (
            <div className="rounded-lg bg-green-50 p-4 text-sm text-green-700">{message}</div>
          )}

          {status === "error" && (
            <div className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
              {message}{" "}
              <Link to="/resend-verification" className="font-semibold underline">
                Resend verification email
              </Link>
            </div>
          )}
        </div>

        <p className="mt-6 text-sm text-slate-500">
          <Link to="/login" className="font-semibold text-primary">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default VerifyEmail;
