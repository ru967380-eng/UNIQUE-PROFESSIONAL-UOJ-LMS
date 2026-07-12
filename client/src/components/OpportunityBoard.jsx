import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const STATUS_COLORS = {
  applied: "bg-slate-100 text-slate-700 dark:bg-slate-700/60 dark:text-slate-300",
  shortlisted: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
  interview: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  selected: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  hired: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  rejected: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
};

/**
 * Shared UI for browsing/posting/applying-to opportunity listings.
 * Used by both the Internships and Placements pages, which only differ in
 * API endpoint, who can post, and a couple of field names.
 */
const OpportunityBoard = ({
  kind, // "internship" | "placement"
  endpoint, // "/internships" | "/placements"
  canPost,
  extraPostFields, // optional render prop for kind-specific fields
  postDefaults,
}) => {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [form, setForm] = useState(postDefaults);
  const [applyNotes, setApplyNotes] = useState({}); // { [listingId]: { resumeUrl, coverNote } }

  const load = async () => {
    try {
      const res = await api.get(endpoint);
      setListings(res.data.internships || res.data.listings || []);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to load listings");
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePost = async (e) => {
    e.preventDefault();
    setMessage("");
    setErrorMsg("");
    try {
      await api.post(endpoint, form);
      setMessage("Posted successfully.");
      setForm(postDefaults);
      load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to post");
    }
  };

  const handleApply = async (id) => {
    setMessage("");
    setErrorMsg("");
    try {
      await api.post(`${endpoint}/${id}/apply`, applyNotes[id] || {});
      setMessage("Application submitted.");
      load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to apply");
    }
  };

  const handleUpdateApplicant = async (listingId, studentId, status) => {
    try {
      await api.put(`${endpoint}/${listingId}/applicants/${studentId}`, { status });
      load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to update applicant");
    }
  };

  const hasApplied = (listing) => listing.applicants?.some((a) => a.student?._id === user?._id || a.student === user?._id);

  return (
    <div className="grid gap-6">
      {message && <p className="text-sm text-emerald-600">{message}</p>}
      {errorMsg && <p className="text-sm text-rose-500">{errorMsg}</p>}

      {canPost && (
        <div className="campus-card rounded-xl p-4">
          <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">
            Post {kind === "internship" ? "an Internship" : "a Job Listing"}
          </h2>
          <form onSubmit={handlePost} className="grid gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="campus-input"
            />
            <input
              required
              placeholder="Company"
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              className="campus-input"
            />
            {extraPostFields(form, setForm)}
            <input
              type="date"
              value={form.applicationDeadline}
              onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })}
              className="campus-input"
            />
            <textarea
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="campus-input sm:col-span-2"
              rows={2}
            />
            <button type="submit" className="campus-button sm:col-span-2 sm:w-fit">Post Listing</button>
          </form>
        </div>
      )}

      <div className="grid gap-4">
        {listings.map((listing) => (
          <div key={listing._id} className="campus-card rounded-xl p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-campus-ink dark:text-slate-100">{listing.title}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{listing.company}</p>
              </div>
              {listing.applicationDeadline && (
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  Apply by {new Date(listing.applicationDeadline).toLocaleDateString()}
                </p>
              )}
            </div>
            {listing.description && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{listing.description}</p>}

            {user?.role === "student" && (
              <div className="mt-3">
                {hasApplied(listing) ? (
                  <span className="text-xs font-semibold text-emerald-600">✔ Applied</span>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <input
                      placeholder="Resume URL (optional)"
                      className="campus-input max-w-xs text-xs"
                      value={applyNotes[listing._id]?.resumeUrl || ""}
                      onChange={(e) =>
                        setApplyNotes({ ...applyNotes, [listing._id]: { ...applyNotes[listing._id], resumeUrl: e.target.value } })
                      }
                    />
                    <button onClick={() => handleApply(listing._id)} className="campus-button-secondary text-xs">
                      Apply
                    </button>
                  </div>
                )}
              </div>
            )}

            {canPost && listing.applicants?.length > 0 && (
              <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-700">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  Applicants ({listing.applicants.length})
                </p>
                <div className="grid gap-2">
                  {listing.applicants.map((a) => (
                    <div key={a._id} className="flex items-center justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-300">{a.student?.name || a.student}</span>
                      <select
                        value={a.status}
                        onChange={(e) => handleUpdateApplicant(listing._id, a.student?._id || a.student, e.target.value)}
                        className={`rounded-full border-0 px-2 py-1 text-xs font-semibold ${STATUS_COLORS[a.status] || ""}`}
                      >
                        {Object.keys(STATUS_COLORS)
                          .filter((s) => (kind === "internship" ? s !== "hired" && s !== "interview" : s !== "selected"))
                          .map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
        {listings.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">No listings yet.</p>}
      </div>
    </div>
  );
};

export default OpportunityBoard;
