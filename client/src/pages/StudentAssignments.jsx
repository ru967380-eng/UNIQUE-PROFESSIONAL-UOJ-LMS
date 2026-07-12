import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const StudentAssignments = () => {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [links, setLinks] = useState({});
  const [files, setFiles] = useState({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const load = async () => {
    try {
      const res = await api.get("/student/dashboard");
      setAssignments(res.data.assignments || []);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to load assignments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submitAssignment = async (assignmentId) => {
    setMessage("");
    setErrorMsg("");
    try {
      const formData = new FormData();
      if (files[assignmentId]) formData.append("submissionFile", files[assignmentId]);
      if (links[assignmentId]) formData.append("submissionLink", links[assignmentId]);
      await api.post(`/student/assignments/${assignmentId}/submit`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setMessage("Assignment submitted successfully.");
      setLinks({ ...links, [assignmentId]: "" });
      setFiles({ ...files, [assignmentId]: null });
      await load();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Submission failed");
    }
  };

  const mySubmission = (assignment) =>
    assignment.submissions?.find((submission) => {
      const studentId = submission.student?._id || submission.student;
      return studentId === user?._id;
    });

  return (
    <DashboardLayout title="Student Assignments">
      {loading && <p className="text-gray-500">Loading assignments...</p>}
      {errorMsg && <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600">{errorMsg}</p>}
      {message && <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">{message}</p>}

      {!loading && (
        <div className="grid gap-4">
          {assignments.length === 0 ? (
            <div className="rounded-xl border bg-white p-5 text-sm text-slate-500">No assignments are available for your enrolled courses.</div>
          ) : (
            assignments.map((assignment) => {
              const submitted = mySubmission(assignment);
              return (
                <div key={assignment._id} className="rounded-xl border bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-semibold">{assignment.title}</h2>
                      <p className="text-sm text-slate-500">{assignment.course?.title} - {assignment.maxMarks} marks</p>
                    </div>
                    <span className="text-sm text-slate-500">Due {new Date(assignment.deadline).toLocaleString()}</span>
                  </div>
                  {assignment.description && <p className="mt-3 text-sm text-slate-600">{assignment.description}</p>}
                  {submitted ? (
                    <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                      Submitted {submitted.submittedAt ? new Date(submitted.submittedAt).toLocaleString() : ""}
                      {submitted.marks != null && <span> - Marks: {submitted.marks}</span>}
                      <div className="mt-2 flex flex-wrap gap-2">
                        {submitted.fileUrl && (
                          <a href={`${api.defaults.baseURL.replace("/api", "")}${submitted.fileUrl}`} target="_blank" rel="noreferrer" className="rounded-lg bg-white px-3 py-1 font-semibold text-emerald-700">
                            View file {submitted.fileName ? `(${submitted.fileName})` : ""}
                          </a>
                        )}
                        {submitted.submissionLink && (
                          <a href={submitted.submissionLink} target="_blank" rel="noreferrer" className="rounded-lg bg-white px-3 py-1 font-semibold text-emerald-700">
                            Open link
                          </a>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="grid gap-2 lg:grid-cols-[1fr_1fr_auto]">
                        <label className="text-sm font-semibold text-slate-700">
                          PDF / PPT file
                          <input
                            type="file"
                            accept=".pdf,.ppt,.pptx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                            onChange={(e) => setFiles({ ...files, [assignment._id]: e.target.files?.[0] || null })}
                            className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm"
                          />
                        </label>
                        <label className="text-sm font-semibold text-slate-700">
                          Submission link
                          <input
                            placeholder="Google Drive, OneDrive, YouTube or website link"
                            value={links[assignment._id] || ""}
                            onChange={(e) => setLinks({ ...links, [assignment._id]: e.target.value })}
                            className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm"
                          />
                        </label>
                        <button onClick={() => submitAssignment(assignment._id)} className="self-end rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white">
                          Submit
                        </button>
                      </div>
                      <p className="mt-2 text-xs text-slate-500">Upload a PDF/PPT file, paste a link, or submit both together.</p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </DashboardLayout>
  );
};

export default StudentAssignments;
